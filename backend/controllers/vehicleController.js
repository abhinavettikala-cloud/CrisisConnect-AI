const mongoose = require('mongoose');
const Vehicle = require('../models/Vehicle');
const { sendSuccess, sendError } = require('../utils/response');
const { generateShortId } = require('../utils/idGenerator');
const { emitEvent } = require('../services/notificationService');

async function findVehicleByAnyId(id) {
  if (mongoose.Types.ObjectId.isValid(id)) {
    const byObj = await Vehicle.findById(id);
    if (byObj) return byObj;
  }
  return Vehicle.findOne({ vehicleId: id });
}

async function getVehicles(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const filter = {};
    if (req.query.availability || req.query.status) {
      filter.availability = req.query.availability || req.query.status;
    }
    if (req.query.search) {
      const regex = new RegExp(String(req.query.search).trim(), 'i');
      filter.$or = [{ vehicleId: regex }, { vehicleType: regex }, { driverName: regex }, { vehicleName: regex }];
    }

    const items = await Vehicle.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return sendSuccess(res, items);
  } catch (err) {
    return next(err);
  }
}

async function getAvailableVehicles(req, res, next) {
  try {
    const items = await Vehicle.find({
      availability: 'Available',
      assignedDelivery: null,
    }).sort({ capacity: -1 });

    return sendSuccess(res, items);
  } catch (err) {
    return next(err);
  }
}

async function createVehicle(req, res, next) {
  try {
    const body = req.body;
    const lng = Number(body.currentLocation?.coordinates?.[0] ?? body.currentLocation?.lng ?? body.lng ?? 91.7458);
    const lat = Number(body.currentLocation?.coordinates?.[1] ?? body.currentLocation?.lat ?? body.lat ?? 26.1845);

    const vehicle = await Vehicle.create({
      vehicleId: body.vehicleId || generateShortId('VEH'),
      vehicleName: body.vehicleName || body.vehicleType,
      vehicleType: body.vehicleType,
      driverName: body.driverName,
      warehouseId: body.warehouseId || null,
      currentLocation: {
        type: 'Point',
        coordinates: [lng, lat],
      },
      locationSource: body.locationSource || 'gps',
      locationUpdatedAt: new Date(),
      capacity: body.capacity,
      currentLoad: body.currentLoad ?? 0,
      fuelStatus: body.fuelStatus ?? 100,
      availability: body.availability || 'Available',
      isDemo: Boolean(body.isDemo),
    });

    return sendSuccess(res, vehicle.toObject(), 'Vehicle created', 201);
  } catch (err) {
    return next(err);
  }
}

async function updateVehicle(req, res, next) {
  try {
    const vehicle = await findVehicleByAnyId(req.params.id);
    if (!vehicle) {
      return sendError(res, 'Vehicle not found.', 404);
    }

    const updates = { ...req.body };
    if (updates.currentLocation && (updates.currentLocation.lat !== undefined || updates.currentLocation.lng !== undefined)) {
      updates.currentLocation = {
        type: 'Point',
        coordinates: [
          Number(updates.currentLocation.lng ?? vehicle.currentLocation.coordinates[0]),
          Number(updates.currentLocation.lat ?? vehicle.currentLocation.coordinates[1]),
        ],
      };
      updates.locationUpdatedAt = new Date();
    }

    const nextCap = updates.capacity !== undefined ? Number(updates.capacity) : vehicle.capacity;
    const nextLoad = updates.currentLoad !== undefined ? Number(updates.currentLoad) : vehicle.currentLoad;
    if (nextLoad > nextCap) {
      return sendError(res, 'Vehicle currentLoad cannot exceed capacity.', 422);
    }

    Object.assign(vehicle, updates);
    await vehicle.save();

    const plain = vehicle.toObject();
    emitEvent('vehicleLocationUpdated', plain);
    return sendSuccess(res, plain, 'Vehicle updated');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getVehicles,
  getAvailableVehicles,
  createVehicle,
  updateVehicle,
};
