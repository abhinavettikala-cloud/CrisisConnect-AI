const mongoose = require('mongoose');
const Warehouse = require('../models/Warehouse');
const { sendSuccess, sendError } = require('../utils/response');
const { generateShortId } = require('../utils/idGenerator');

async function findWarehouseByAnyId(id) {
  if (mongoose.Types.ObjectId.isValid(id)) {
    const byObj = await Warehouse.findById(id);
    if (byObj) return byObj;
  }
  return Warehouse.findOne({ warehouseId: id });
}

async function getWarehouses(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.search) {
      const regex = new RegExp(String(req.query.search).trim(), 'i');
      filter.$or = [{ warehouseName: regex }, { address: regex }, { warehouseId: regex }];
    }

    const items = await Warehouse.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return sendSuccess(res, items);
  } catch (err) {
    return next(err);
  }
}

async function getWarehouseById(req, res, next) {
  try {
    const item = await findWarehouseByAnyId(req.params.id);
    if (!item) {
      return sendError(res, 'Warehouse not found.', 404);
    }
    return sendSuccess(res, item);
  } catch (err) {
    return next(err);
  }
}

async function createWarehouse(req, res, next) {
  try {
    const body = req.body;
    const lng = Number(body.location?.coordinates?.[0] ?? body.location?.lng ?? body.lng);
    const lat = Number(body.location?.coordinates?.[1] ?? body.location?.lat ?? body.lat);

    const warehouse = await Warehouse.create({
      warehouseId: body.warehouseId || generateShortId('WH'),
      warehouseName: body.warehouseName,
      location: {
        type: 'Point',
        coordinates: [lng, lat],
      },
      address: body.address,
      region: body.region || '',
      capacity: body.capacity,
      availableStock: body.availableStock ?? 0,
      status: body.status || 'Active',
      manager: body.manager || 'Operations Lead',
      contact: body.contact || '',
      isDemo: Boolean(body.isDemo),
    });

    return sendSuccess(res, warehouse.toObject(), 'Warehouse created', 201);
  } catch (err) {
    return next(err);
  }
}

async function updateWarehouse(req, res, next) {
  try {
    const existing = await findWarehouseByAnyId(req.params.id);
    if (!existing) {
      return sendError(res, 'Warehouse not found.', 404);
    }

    const updates = { ...req.body };
    if (updates.location && (updates.location.lat !== undefined || updates.location.lng !== undefined)) {
      updates.location = {
        type: 'Point',
        coordinates: [
          Number(updates.location.lng ?? existing.location.coordinates[0]),
          Number(updates.location.lat ?? existing.location.coordinates[1]),
        ],
      };
    }

    Object.assign(existing, updates);
    await existing.save();
    return sendSuccess(res, existing.toObject(), 'Warehouse updated');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getWarehouses,
  getWarehouseById,
  createWarehouse,
  updateWarehouse,
};
