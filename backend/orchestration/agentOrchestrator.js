const WorkflowRun = require('../models/WorkflowRun');
const ReliefRequest = require('../models/ReliefRequest');
const Emergency = require('../models/Emergency');
const emergencyAgent = require('../agents/emergencyAgent');
const weatherAgent = require('../agents/weatherAgent');
const supplyAgent = require('../agents/supplyAgent');
const vehicleAgent = require('../agents/vehicleAgent');
const routeAgent = require('../agents/routeAgent');
const deliveryAgent = require('../agents/deliveryAgent');
const coordinatorAgent = require('../agents/coordinatorAgent');
const taskManager = require('./taskManager');
const { generateId } = require('../utils/idGenerator');
const { emitEvent } = require('../services/notificationService');

async function runEmergencyAnalysis(reliefRequest) {
  const workflowRunId = generateId('WFR-ANL');
  const [emergencyResult, weatherResult] = await Promise.all([
    emergencyAgent.run(
      {
        disasterType: reliefRequest.disasterType,
        affectedPeople: reliefRequest.affectedPeople,
        requiredSupplies: reliefRequest.requiredSupplies,
        description: reliefRequest.notes,
      },
      { workflowRunId, task: 'analyze-emergency' }
    ),
    weatherAgent.run(
      {
        lat: reliefRequest.location?.lat,
        lng: reliefRequest.location?.lng,
        locationName: reliefRequest.location?.name,
      },
      { workflowRunId, task: 'analyze-weather' }
    ),
  ]);

  if (emergencyResult.data?.priority) {
    await ReliefRequest.updateOne(
      { _id: reliefRequest._id },
      { $set: { priority: emergencyResult.data.priority } }
    );
    if (reliefRequest.emergencyId) {
      await Emergency.updateOne(
        { _id: reliefRequest.emergencyId },
        {
          $set: {
            priority: emergencyResult.data.priority,
            severityScore: emergencyResult.data.severityScore,
            weatherConditions: weatherResult.data || {},
          },
        }
      );
      emitEvent('emergencyPriorityUpdated', {
        emergencyId: reliefRequest.emergencyId,
        requestId: reliefRequest.requestId,
        priority: emergencyResult.data.priority,
      });
    }
  }

  if (weatherResult.data) {
    emitEvent('weatherRiskUpdated', {
      requestId: reliefRequest.requestId,
      location: reliefRequest.location?.name,
      ...weatherResult.data,
    });
  }

  return {
    workflowRunId,
    emergencyAssessment: emergencyResult,
    weatherAssessment: weatherResult,
  };
}

async function runDeliveryCoordination(reliefRequest) {
  const lockKey = reliefRequest._id.toString();
  if (!taskManager.acquireLock(lockKey)) {
    const err = new Error(`A coordination workflow is already running for request ${reliefRequest.requestId}.`);
    err.statusCode = 409;
    err.isOperational = true;
    throw err;
  }

  const workflowRunId = generateId('WFR');
  const workflowRun = await WorkflowRun.create({
    workflowRunId,
    reliefRequestId: reliefRequest._id,
    status: 'running',
    steps: [],
  });

  const recordStep = async (agentName, res, summary = '') => {
    workflowRun.steps.push({
      agentName,
      status: res.status,
      durationMs: res.durationMs || 0,
      summary,
      warnings: res.warnings || [],
      error: res.error || null,
    });
    await workflowRun.save();
  };

  try {
    // 2. Emergency Assessment Agent
    const emergencyResult = await emergencyAgent.run(
      {
        disasterType: reliefRequest.disasterType,
        affectedPeople: reliefRequest.affectedPeople,
        requiredSupplies: reliefRequest.requiredSupplies,
        description: reliefRequest.notes,
      },
      { workflowRunId, task: 'Emergency Assessment' }
    );
    await recordStep('EmergencyAssessmentAgent', emergencyResult, `Priority: ${emergencyResult.data?.priority}`);

    // 3. Weather Agent (non-critical: continues with warnings if unavailable)
    const weatherResult = await weatherAgent.run(
      {
        lat: reliefRequest.location?.lat,
        lng: reliefRequest.location?.lng,
        locationName: reliefRequest.location?.name,
      },
      { workflowRunId, task: 'Weather Check' }
    );
    await recordStep('WeatherAgent', weatherResult, `Risk: ${weatherResult.data?.riskLevel || 'Unknown'}`);
    if (weatherResult.data) {
      emitEvent('weatherRiskUpdated', {
        requestId: reliefRequest.requestId,
        location: reliefRequest.location?.name,
        ...weatherResult.data,
      });
    }

    // 4. Supply Agent (CRITICAL)
    const supplyResult = await supplyAgent.run(
      {
        requiredSupplies: reliefRequest.requiredSupplies,
        location: reliefRequest.location,
      },
      { workflowRunId, task: 'Supply Allocation' }
    );
    await recordStep(
      'SupplyAgent',
      supplyResult,
      supplyResult.status === 'success'
        ? `Allocated from ${supplyResult.data?.primaryWarehouse?.warehouseName}`
        : supplyResult.error
    );

    if (supplyResult.status === 'failed') {
      const coordResult = await coordinatorAgent.run(
        {
          reliefRequest,
          emergencyResult,
          weatherResult,
          supplyResult,
          vehicleResult: null,
          routeResult: null,
          deliveryPlanResult: null,
        },
        { workflowRunId, task: 'Coordinator Blocked Plan' }
      );
      await recordStep('CoordinatorAgent', coordResult, 'Plan blocked due to supply shortage');

      workflowRun.status = 'failed';
      workflowRun.failureReason = supplyResult.error;
      workflowRun.plan = coordResult.data;
      await workflowRun.save();

      await ReliefRequest.updateOne(
        { _id: reliefRequest._id },
        { $set: { aiPlan: coordResult.data } }
      );

      return { workflowRun: workflowRun.toObject(), plan: coordResult.data };
    }

    // 5. Vehicle Agent (CRITICAL)
    const vehicleResult = await vehicleAgent.run(
      {
        totalLoadKg: supplyResult.data.totalWeightKg,
        warehouseLocation: supplyResult.data.primaryWarehouse,
        disasterType: reliefRequest.disasterType,
      },
      { workflowRunId, task: 'Vehicle Selection' }
    );
    await recordStep(
      'VehicleAgent',
      vehicleResult,
      vehicleResult.status === 'success'
        ? `Selected ${vehicleResult.data.vehicles.map((v) => v.vehicleId).join(', ')}`
        : vehicleResult.error
    );

    if (vehicleResult.status === 'failed') {
      const coordResult = await coordinatorAgent.run(
        {
          reliefRequest,
          emergencyResult,
          weatherResult,
          supplyResult,
          vehicleResult,
          routeResult: null,
          deliveryPlanResult: null,
        },
        { workflowRunId, task: 'Coordinator Blocked Plan' }
      );
      await recordStep('CoordinatorAgent', coordResult, 'Plan blocked due to vehicle unavailability');

      workflowRun.status = 'failed';
      workflowRun.failureReason = vehicleResult.error;
      workflowRun.plan = coordResult.data;
      await workflowRun.save();

      await ReliefRequest.updateOne(
        { _id: reliefRequest._id },
        { $set: { aiPlan: coordResult.data } }
      );

      return { workflowRun: workflowRun.toObject(), plan: coordResult.data };
    }

    // 6. Route Optimization Agent
    const routeResult = await routeAgent.run(
      {
        origin: supplyResult.data.primaryWarehouse,
        destination: reliefRequest.location,
      },
      { workflowRunId, task: 'Route Optimization' }
    );
    await recordStep(
      'RouteOptimizationAgent',
      routeResult,
      `${routeResult.data?.distanceKm} km, ${routeResult.data?.durationMin} min`
    );

    // 6b. Delivery Agent builds draft plan
    const deliveryPlanResult = await deliveryAgent.run(
      {
        reliefRequestId: reliefRequest._id,
        requestId: reliefRequest.requestId,
        warehouse: supplyResult.data.primaryWarehouse,
        allocations: supplyResult.data.allocations,
        vehicles: vehicleResult.data.vehicles,
        route: routeResult.data,
        destination: reliefRequest.location,
      },
      { workflowRunId, task: 'Build Delivery Draft' }
    );
    await recordStep('DeliveryAgent', deliveryPlanResult, 'Draft delivery plan assembled');

    // 7. Coordinator Agent combines results
    const coordResult = await coordinatorAgent.run(
      {
        reliefRequest,
        emergencyResult,
        weatherResult,
        supplyResult,
        vehicleResult,
        routeResult,
        deliveryPlanResult,
      },
      { workflowRunId, task: 'Coordinator Final Plan' }
    );
    await recordStep('CoordinatorAgent', coordResult, `Readiness: ${coordResult.data.readiness}`);

    // 8. Set run status to awaiting_approval and emit deliveryPlanGenerated
    workflowRun.status = coordResult.data.readiness === 'blocked' ? 'failed' : 'awaiting_approval';
    workflowRun.plan = coordResult.data;
    await workflowRun.save();

    await ReliefRequest.updateOne(
      { _id: reliefRequest._id },
      {
        $set: {
          status: coordResult.data.readiness === 'blocked' ? 'Failed' : 'Planned',
          priority: coordResult.data.priority,
          aiPlan: { ...coordResult.data, workflowRunId },
        },
      }
    );

    emitEvent('deliveryPlanGenerated', {
      workflowRunId,
      requestId: reliefRequest.requestId,
      plan: coordResult.data,
    });

    return { workflowRun: workflowRun.toObject(), plan: coordResult.data };
  } finally {
    taskManager.releaseLock(lockKey);
  }
}

module.exports = {
  runEmergencyAnalysis,
  runDeliveryCoordination,
};
