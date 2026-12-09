const mongoose = require('mongoose');
const ReliefRequest = require('../models/ReliefRequest');
const Emergency = require('../models/Emergency');
const { sendSuccess, sendError } = require('../utils/response');
const { generateShortId } = require('../utils/idGenerator');
const { calculatePriorityBaseline } = require('../utils/priorityCalculator');
const { emitEvent, createAndEmitAlert } = require('../services/notificationService');

async function findRequestByAnyId(id) {
  if (mongoose.Types.ObjectId.isValid(id)) {
    const byObj = await ReliefRequest.findById(id);
    if (byObj) return byObj;
  }
  return ReliefRequest.findOne({ requestId: id });
}

async function getRequests(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;
    if (req.query.search) {
      const regex = new RegExp(String(req.query.search).trim(), 'i');
      filter.$or = [{ requestId: regex }, { 'location.name': regex }, { disasterType: regex }];
    }

    const items = await ReliefRequest.find(filter)
      .populate('emergencyId', 'emergencyId title status priority')
      .populate('assignedWarehouse', 'warehouseId warehouseName')
      .populate('assignedVehicle', 'vehicleId vehicleName vehicleType availability')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return sendSuccess(res, items);
  } catch (err) {
    return next(err);
  }
}

async function getRequestById(req, res, next) {
  try {
    const item = await findRequestByAnyId(req.params.id);
    if (!item) {
      return sendError(res, 'Relief request not found.', 404);
    }
    return sendSuccess(res, item);
  } catch (err) {
    return next(err);
  }
}

async function createRequest(req, res, next) {
  try {
    const body = req.body;

    // Normalize requiredSupplies if frontend sends object { foodPackets, waterBottles, firstAidKits }
    let requiredSupplies = body.requiredSupplies;
    if (!Array.isArray(requiredSupplies)) {
      requiredSupplies = [];
      if (Number(body.foodPackets) > 0) requiredSupplies.push({ category: 'food', quantity: Number(body.foodPackets) });
      if (Number(body.waterBottles) > 0) requiredSupplies.push({ category: 'water', quantity: Number(body.waterBottles) });
      if (Number(body.firstAidKits) > 0) requiredSupplies.push({ category: 'first-aid', quantity: Number(body.firstAidKits) });
    }

    const locName = typeof body.location === 'string' ? body.location : body.location?.name || 'Unknown Sector';
    const lat = Number(body.location?.lat ?? body.lat ?? 26.1845);
    const lng = Number(body.location?.lng ?? body.lng ?? 91.7458);
    const disasterType = String(body.disasterType || 'other').toLowerCase();

    const baseline = calculatePriorityBaseline({
      disasterType,
      affectedPeople: body.affectedPeople,
      requiredSupplies,
    });

    let emergencyObjectId = null;
    if (body.emergencyId) {
      if (mongoose.Types.ObjectId.isValid(body.emergencyId)) {
        emergencyObjectId = body.emergencyId;
      } else {
        const emg = await Emergency.findOne({ emergencyId: body.emergencyId });
        if (emg) emergencyObjectId = emg._id;
      }
    }

    if (!emergencyObjectId) {
      const createdEmg = await Emergency.create({
        emergencyId: generateShortId('EMG'),
        title: `${locName} ${disasterType}`,
        disasterType,
        description: body.notes || `Relief request for ${body.affectedPeople} affected residents at ${locName}.`,
        location: {
          name: locName,
          type: 'Point',
          coordinates: [lng, lat],
        },
        affectedPopulation: Number(body.affectedPeople),
        requiredSupplies,
        priority: body.priority || baseline.priority,
        severityScore: baseline.severityScore,
        status: 'Pending',
        isDemo: Boolean(body.isDemo),
      });
      emergencyObjectId = createdEmg._id;
    }

    const request = await ReliefRequest.create({
      requestId: body.requestId || generateShortId('REQ'),
      emergencyId: emergencyObjectId,
      location: { name: locName, lat, lng },
      disasterType,
      requiredSupplies,
      affectedPeople: Number(body.affectedPeople),
      priority: body.priority || baseline.priority,
      status: 'Pending',
      notes: body.notes || '',
      isDemo: Boolean(body.isDemo),
    });

    const plain = request.toObject();
    emitEvent('emergencyCreated', plain);
    await createAndEmitAlert({
      alertType: 'relief_request',
      severity: plain.priority === 'Critical' ? 'critical' : plain.priority === 'High' ? 'warning' : 'info',
      message: `New relief request ${plain.requestId} at ${locName} (${plain.affectedPeople} affected).`,
      location: plain.location,
    });

    return sendSuccess(res, plain, 'Relief request created', 201);
  } catch (err) {
    return next(err);
  }
}

async function updateRequest(req, res, next) {
  try {
    const existing = await findRequestByAnyId(req.params.id);
    if (!existing) {
      return sendError(res, 'Relief request not found.', 404);
    }
    Object.assign(existing, req.body);
    await existing.save();
    return sendSuccess(res, existing.toObject(), 'Relief request updated');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getRequests,
  getRequestById,
  createRequest,
  updateRequest,
};
