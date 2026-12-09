const mongoose = require('mongoose');
const Supply = require('../models/Supply');
const Warehouse = require('../models/Warehouse');
const { sendSuccess, sendError } = require('../utils/response');
const { generateShortId } = require('../utils/idGenerator');
const { recalculateWarehouseAvailableStock } = require('../services/inventoryService');
const { emitEvent } = require('../services/notificationService');

async function findSupplyByAnyId(id) {
  if (mongoose.Types.ObjectId.isValid(id)) {
    const byObj = await Supply.findById(id);
    if (byObj) return byObj;
  }
  return Supply.findOne({ supplyId: id });
}

async function getSupplies(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(200, Math.max(1, Number(req.query.limit) || 100));
    const filter = {};
    if (req.query.category) filter.category = req.query.category;
    if (req.query.warehouseId && mongoose.Types.ObjectId.isValid(req.query.warehouseId)) {
      filter.warehouseId = req.query.warehouseId;
    }
    if (req.query.search) {
      const regex = new RegExp(String(req.query.search).trim(), 'i');
      filter.$or = [{ supplyName: regex }, { category: regex }, { supplyId: regex }];
    }

    const items = await Supply.find(filter)
      .populate('warehouseId', 'warehouseId warehouseName status')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return sendSuccess(res, items);
  } catch (err) {
    return next(err);
  }
}

async function getSupplyAvailability(req, res, next) {
  try {
    const filter = {};
    if (req.query.category) filter.category = req.query.category;
    if (req.query.warehouseId && mongoose.Types.ObjectId.isValid(req.query.warehouseId)) {
      filter.warehouseId = req.query.warehouseId;
    }

    const items = await Supply.find(filter).populate('warehouseId', 'warehouseId warehouseName status');
    const summary = items.map((s) => ({
      _id: s._id,
      supplyId: s.supplyId,
      supplyName: s.supplyName,
      category: s.category,
      warehouseId: s.warehouseId,
      quantity: s.quantity,
      reservedQuantity: s.reservedQuantity,
      distributedQuantity: s.distributedQuantity,
      availableQuantity: s.availableQuantity,
      unit: s.unit,
    }));

    return sendSuccess(res, summary);
  } catch (err) {
    return next(err);
  }
}

async function createSupply(req, res, next) {
  try {
    const body = req.body;
    const wh = await Warehouse.findById(body.warehouseId);
    if (!wh) {
      return sendError(res, 'Referenced warehouse not found.', 404);
    }

    const reserved = Number(body.reservedQuantity) || 0;
    const distributed = Number(body.distributedQuantity) || 0;
    const qty = Number(body.quantity);
    if (reserved + distributed > qty) {
      return sendError(res, 'reservedQuantity + distributedQuantity cannot exceed quantity.', 422);
    }

    const supply = await Supply.create({
      supplyId: body.supplyId || generateShortId('SUP'),
      supplyName: body.supplyName,
      category: body.category,
      quantity: qty,
      reservedQuantity: reserved,
      distributedQuantity: distributed,
      unit: body.unit || 'units',
      warehouseId: body.warehouseId,
      minThreshold: body.minThreshold ?? 100,
      expiryDate: body.expiryDate || null,
      isDemo: Boolean(body.isDemo),
    });

    await recalculateWarehouseAvailableStock(supply.warehouseId);
    const plain = supply.toObject();
    emitEvent('inventoryUpdated', plain);

    return sendSuccess(res, plain, 'Supply created', 201);
  } catch (err) {
    return next(err);
  }
}

async function updateSupply(req, res, next) {
  try {
    const supply = await findSupplyByAnyId(req.params.id);
    if (!supply) {
      return sendError(res, 'Supply item not found.', 404);
    }

    const nextQty = req.body.quantity !== undefined ? Number(req.body.quantity) : supply.quantity;
    const nextRes =
      req.body.reservedQuantity !== undefined ? Number(req.body.reservedQuantity) : supply.reservedQuantity;
    const nextDist =
      req.body.distributedQuantity !== undefined
        ? Number(req.body.distributedQuantity)
        : supply.distributedQuantity;

    if (nextQty < 0 || nextRes < 0 || nextDist < 0) {
      return sendError(res, 'Supply quantities cannot be negative.', 422);
    }
    if (nextRes + nextDist > nextQty) {
      return sendError(res, 'reservedQuantity + distributedQuantity cannot exceed quantity.', 422);
    }

    Object.assign(supply, req.body, {
      quantity: nextQty,
      reservedQuantity: nextRes,
      distributedQuantity: nextDist,
    });
    await supply.save();
    await recalculateWarehouseAvailableStock(supply.warehouseId);

    const plain = supply.toObject();
    emitEvent('inventoryUpdated', plain);
    return sendSuccess(res, plain, 'Supply updated');
  } catch (err) {
    return next(err);
  }
}

async function deleteSupply(req, res, next) {
  try {
    const supply = await findSupplyByAnyId(req.params.id);
    if (!supply) {
      return sendError(res, 'Supply item not found.', 404);
    }
    if (supply.reservedQuantity > 0) {
      return sendError(res, 'Cannot delete supply with active reservations.', 409);
    }
    const whId = supply.warehouseId;
    await supply.deleteOne();
    await recalculateWarehouseAvailableStock(whId);
    emitEvent('inventoryUpdated', { _id: supply._id, deleted: true });
    return sendSuccess(res, supply.toObject(), 'Supply deleted');
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getSupplies,
  getSupplyAvailability,
  createSupply,
  updateSupply,
  deleteSupply,
};
