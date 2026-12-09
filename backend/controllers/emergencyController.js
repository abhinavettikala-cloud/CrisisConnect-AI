const mongoose = require('mongoose');
const Emergency = require('../models/Emergency');
const { sendSuccess, sendError } = require('../utils/response');
const { generateShortId } = require('../utils/idGenerator');
const { calculatePriorityBaseline } = require('../utils/priorityCalculator');
const { emitEvent, createAndEmitAlert } = require('../services/notificationService');

function buildQueryFilter(query) {
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.priority) filter.priority = query.priority;
  if (query.search) {
    const regex = new RegExp(String(query.search).trim(), 'i');
    filter.$or = [
      { emergencyId: regex },
      { title: regex },
      { description: regex },
      { 'location.name': regex },
      { disasterType: regex },
    ];
  }
  return filter;
}

async function findEmergencyByAnyId(id) {
  if (mongoose.Types.ObjectId.isValid(id)) {
    const byObj = await Emergency.findById(id);
    if (byObj) return byObj;
  }
  return Emergency.findOne({ emergencyId: id });
}

async function getEmergencies(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const filter = buildQueryFilter(req.query);

    const [items, total] = await Promise.all([
      Emergency.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      Emergency.countDocuments(filter),
    ]);

    return sendSuccess(res, items, `Fetched ${items.length} emergencies (total ${total})`);
  } catch (err) {
    return next(err);
  }
}

async function getEmergencyById(req, res, next) {
  try {
    const item = await findEmergencyByAnyId(req.params.id);
    if (!item) {
      return sendError(res, 'Emergency not found.', 404);
    }
    return sendSuccess(res, item);
  } catch (err) {
    return next(err);
  }
}

async function createEmergency(req, res, next) {
  try {
    const body = req.body;
    const baseline = calculatePriorityBaseline({
      disasterType: body.disasterType,
      affectedPeople: body.affectedPopulation,
      requiredSupplies: body.requiredSupplies,
    });

    const lng = Number(body.location?.coordinates?.[0] ?? body.location?.lng ?? body.lng);
    const lat = Number(body.location?.coordinates?.[1] ?? body.location?.lat ?? body.lat);

    const emergency = await Emergency.create({
      emergencyId: body.emergencyId || generateShortId('EMG'),
      title: body.title || `${body.location?.name || 'Sector'} ${body.disasterType}`,
      disasterType: body.disasterType,
      description: body.description,
      location: {
        name: body.location?.name || 'Unknown Sector',
        region: body.location?.region || '',
        type: 'Point',
        coordinates: [lng, lat],
      },
      affectedPopulation: body.affectedPopulation,
      requiredSupplies: body.requiredSupplies || [],
      priority: body.priority || baseline.priority,
      severityScore: baseline.severityScore,
      status: body.status || 'Pending',
      isDemo: Boolean(body.isDemo),
    });

    const plain = emergency.toObject();
    emitEvent('emergencyCreated', plain);
    await createAndEmitAlert({
      alertType: 'emergency_created',
      severity: plain.priority === 'Critical' ? 'critical' : plain.priority === 'High' ? 'warning' : 'info',
      message: `New ${plain.priority} ${plain.disasterType} emergency at ${plain.location.name} (${plain.affectedPopulation} affected).`,
      location: plain.location,
    });

    return sendSuccess(res, plain, 'Emergency created', 201);
  } catch (err) {
    return next(err);
  }
}

async function updateEmergency(req, res, next) {
  try {
    const existing = await findEmergencyByAnyId(req.params.id);
    if (!existing) {
      return sendError(res, 'Emergency not found.', 404);
    }

    const prevPriority = existing.priority;
    const updates = { ...req.body };
    if (updates.location && (updates.location.lat !== undefined || updates.location.lng !== undefined)) {
      const lng = Number(updates.location.lng ?? existing.location.coordinates[0]);
      const lat = Number(updates.location.lat ?? existing.location.coordinates[1]);
      updates.location = {
        name: updates.location.name || existing.location.name,
        region: updates.location.region ?? existing.location.region,
        type: 'Point',
        coordinates: [lng, lat],
      };
    }

    Object.assign(existing, updates);
    await existing.save();

    const plain = existing.toObject();
    if (updates.priority && updates.priority !== prevPriority) {
      emitEvent('emergencyPriorityUpdated', plain);
    }

    return sendSuccess(res, plain, 'Emergency updated');
  } catch (err) {
    return next(err);
  }
}

async function deleteEmergency(req, res, next) {
  try {
    const existing = await findEmergencyByAnyId(req.params.id);
    if (!existing) {
      return sendError(res, 'Emergency not found.', 404);
    }
    await existing.deleteOne();
    return sendSuccess(res, existing.toObject(), 'Emergency deleted');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getEmergencies,
  getEmergencyById,
  createEmergency,
  updateEmergency,
  deleteEmergency,
};
