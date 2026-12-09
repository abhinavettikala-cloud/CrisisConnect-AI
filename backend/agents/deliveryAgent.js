const BaseAgent = require('./baseAgent');
const Delivery = require('../models/Delivery');
const ReliefRequest = require('../models/ReliefRequest');
const Emergency = require('../models/Emergency');
const AgentLog = require('../models/AgentLog');
const { generateShortId } = require('../utils/idGenerator');
const {
  reserveSupplies,
  runWithOptionalTransaction,
} = require('../services/inventoryService');
const {
  assignVehiclesAtomically,
  markVehiclesOnTheWay,
} = require('../services/fleetService');
const { emitEvent, createAndEmitAlert } = require('../services/notificationService');

class DeliveryAgent extends BaseAgent {
  constructor() {
    super('DeliveryAgent', { maxRetries: 0, timeoutMs: 15000 });
  }

  async executeTask(input) {
    const {
      reliefRequestId,
      requestId,
      warehouse,
      allocations = [],
      vehicles = [],
      route = {},
      destination,
    } = input;

    if (!warehouse || allocations.length === 0 || vehicles.length === 0) {
      return {
        status: 'failed',
        data: {},
        warnings: ['Missing warehouse, supply allocations, or vehicles for delivery plan.'],
        error: 'Cannot build delivery plan without warehouse, supplies, and vehicles.',
      };
    }

    const durationMin = Number(route.durationMin) || 30;
    const estimatedArrival = new Date(Date.now() + durationMin * 60 * 1000).toISOString();

    const deliveryPlan = {
      reliefRequestId,
      requestId,
      warehouseId: warehouse.warehouseId,
      warehouseCode: warehouse.warehouseCode,
      warehouseName: warehouse.warehouseName,
      vehicles: vehicles.map((v) => ({
        _id: v._id,
        vehicleId: v.vehicleId,
        vehicleName: v.vehicleName,
        vehicleType: v.vehicleType,
        assignedLoad: v.assignedLoad,
      })),
      supplies: allocations.map((a) => ({
        supplyId: a.supplyId,
        category: a.category,
        quantity: a.quantity,
        warehouseId: a.warehouseId,
      })),
      destination,
      route: {
        distanceKm: route.distanceKm || 0,
        durationMin,
        geometry: route.geometry || null,
        verified: Boolean(route.verified),
        hazardDataAvailable: Boolean(route.hazardDataAvailable),
        estimated: Boolean(route.estimated),
        notes: route.notes || '',
      },
      estimatedArrival,
      requiresAdminApproval: true,
    };

    return {
      status: 'success',
      data: deliveryPlan,
      warnings: route.verified ? [] : ['Route is Unverified; awaiting admin approval before dispatch.'],
      error: null,
    };
  }

  async dispatchApprovedPlan({ reliefRequest, plan, adminUser, workflowRunId = null }) {
    if (!adminUser || adminUser.role !== 'admin') {
      const err = new Error('Admin approval is required before dispatch.');
      err.statusCode = 403;
      err.isOperational = true;
      throw err;
    }

    if (!plan || plan.readiness === 'blocked') {
      const err = new Error(
        `Cannot approve blocked delivery plan: ${(plan?.blockingReasons || []).join('; ') || 'Critical failure'}`
      );
      err.statusCode = 422;
      err.isOperational = true;
      throw err;
    }

    // Enforce business rule: one active delivery per relief request unless explicitly split
    const existingActive = await Delivery.findOne({
      reliefRequestId: reliefRequest._id,
      deliveryStatus: { $in: ['Planned', 'Approved', 'Dispatched', 'In Transit'] },
    });
    if (existingActive) {
      const err = new Error(`Relief request ${reliefRequest.requestId} already has active delivery ${existingActive.deliveryId}.`);
      err.statusCode = 409;
      err.isOperational = true;
      throw err;
    }

    const startTime = Date.now();
    const now = new Date();
    const primaryVehicle = plan.vehicles[0];
    const deliveryId = generateShortId('DEL');

    let createdDelivery = null;

    await runWithOptionalTransaction(async (session) => {
      // 1. Re-validate and atomically reserve stock
      await reserveSupplies(plan.allocations, session);

      // 2. Re-validate and atomically assign vehicles
      const deliveryDoc = new Delivery({
        deliveryId,
        reliefRequestId: reliefRequest._id,
        vehicleId: primaryVehicle._id,
        warehouseId: plan.warehouse.warehouseId,
        destination: {
          name: reliefRequest.location.name,
          lat: reliefRequest.location.lat,
          lng: reliefRequest.location.lng,
        },
        supplies: plan.allocations.map((a) => ({
          supplyId: a.supplyId,
          category: a.category,
          quantity: a.quantity,
        })),
        route: {
          distanceKm: plan.route.distanceKm,
          durationMin: plan.route.durationMin,
          geometry: plan.route.geometry,
          verified: Boolean(plan.route.verified),
          hazardDataAvailable: Boolean(plan.route.hazardDataAvailable),
          estimated: Boolean(plan.route.estimated),
          notes: plan.route.notes || '',
          alternatives: plan.route.alternatives || [],
        },
        estimatedArrival: new Date(now.getTime() + (plan.route.durationMin || 30) * 60 * 1000),
        deliveryStatus: 'Dispatched',
        statusHistory: [
          { status: 'Planned', at: plan.generatedAt ? new Date(plan.generatedAt) : now, by: 'DeliveryAgent', note: 'Delivery plan generated.' },
          { status: 'Approved', at: now, by: adminUser.email, note: `Approved by ${adminUser.name || adminUser.email}` },
          { status: 'Dispatched', at: now, by: 'DeliveryAgent', note: `Dispatched vehicle ${primaryVehicle.vehicleId}` },
        ],
        approvedBy: adminUser.id,
        approvedAt: now,
        startedAt: now,
        progressPercent: 10,
      });

      await assignVehiclesAtomically(plan.vehicles, deliveryDoc._id, session);
      await deliveryDoc.save({ session: session || undefined });
      await markVehiclesOnTheWay(
        plan.vehicles.map((v) => v._id),
        session
      );

      await ReliefRequest.updateOne(
        { _id: reliefRequest._id },
        {
          $set: {
            status: 'In Progress',
            assignedWarehouse: plan.warehouse.warehouseId,
            assignedVehicle: primaryVehicle._id,
            'aiPlan.awaitingApproval': false,
            'aiPlan.approvedBy': adminUser.email,
            'aiPlan.approvedAt': now.toISOString(),
            'aiPlan.deliveryId': deliveryId,
          },
        },
        { session: session || undefined }
      );

      if (reliefRequest.emergencyId) {
        await Emergency.updateOne(
          { _id: reliefRequest.emergencyId },
          { $set: { status: 'In Progress' } },
          { session: session || undefined }
        );
      }

      createdDelivery = deliveryDoc.toObject();
    });

    await AgentLog.create({
      agentName: this.agentName,
      workflowRunId,
      task: 'DeliveryAgent.dispatchApprovedPlan',
      input: { requestId: reliefRequest.requestId, approvedBy: adminUser.email },
      output: { deliveryId: createdDelivery.deliveryId, vehicleId: primaryVehicle.vehicleId },
      status: 'success',
      error: null,
      durationMs: Date.now() - startTime,
      timestamp: new Date(),
    });

    emitEvent('deliveryApproved', createdDelivery);
    emitEvent('deliveryStarted', createdDelivery);
    emitEvent('inventoryUpdated', { requestId: reliefRequest.requestId, deliveryId: createdDelivery.deliveryId });
    await createAndEmitAlert({
      alertType: 'delivery_dispatched',
      severity: 'info',
      message: `Dispatch approved by ${adminUser.email}: ${createdDelivery.deliveryId} (${primaryVehicle.vehicleId}) en route to ${reliefRequest.location.name}.`,
      location: reliefRequest.location,
    });

    return createdDelivery;
  }
}

module.exports = new DeliveryAgent();
module.exports.DeliveryAgent = DeliveryAgent;
