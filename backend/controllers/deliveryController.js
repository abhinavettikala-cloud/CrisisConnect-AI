const mongoose = require('mongoose');
const Delivery = require('../models/Delivery');
const ReliefRequest = require('../models/ReliefRequest');
const Emergency = require('../models/Emergency');
const { sendSuccess, sendError } = require('../utils/response');
const { generateShortId } = require('../utils/idGenerator');
const {
  commitReservedToDistributed,
  releaseReserved,
  runWithOptionalTransaction,
} = require('../services/inventoryService');
const { markVehiclesOnTheWay, releaseVehicles } = require('../services/fleetService');
const { emitEvent, createAndEmitAlert } = require('../services/notificationService');

async function findDeliveryByAnyId(id) {
  if (mongoose.Types.ObjectId.isValid(id)) {
    const byObj = await Delivery.findById(id);
    if (byObj) return byObj;
  }
  return Delivery.findOne({ deliveryId: id });
}

async function getDeliveries(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const filter = {};
    if (req.query.status) filter.deliveryStatus = req.query.status;
    if (req.query.search) {
      const regex = new RegExp(String(req.query.search).trim(), 'i');
      filter.$or = [{ deliveryId: regex }, { 'destination.name': regex }];
    }

    const items = await Delivery.find(filter)
      .populate('reliefRequestId', 'requestId priority status')
      .populate('vehicleId', 'vehicleId vehicleName vehicleType currentLocation availability')
      .populate('warehouseId', 'warehouseId warehouseName location')
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return sendSuccess(res, items);
  } catch (err) {
    return next(err);
  }
}

async function getDeliveryById(req, res, next) {
  try {
    const item = await findDeliveryByAnyId(req.params.id);
    if (!item) {
      return sendError(res, 'Delivery not found.', 404);
    }
    return sendSuccess(res, item);
  } catch (err) {
    return next(err);
  }
}

async function createDelivery(req, res, next) {
  try {
    const body = req.body;
    const delivery = await Delivery.create({
      deliveryId: body.deliveryId || generateShortId('DEL'),
      reliefRequestId: body.reliefRequestId,
      vehicleId: body.vehicleId,
      warehouseId: body.warehouseId,
      destination: body.destination,
      supplies: body.supplies,
      route: body.route || { verified: false, hazardDataAvailable: false },
      estimatedArrival: body.estimatedArrival || null,
      deliveryStatus: 'Planned',
      statusHistory: [
        {
          status: 'Planned',
          at: new Date(),
          by: req.user?.email || 'system',
          note: 'Delivery record created.',
        },
      ],
      isDemo: Boolean(body.isDemo),
    });

    return sendSuccess(res, delivery.toObject(), 'Delivery created', 201);
  } catch (err) {
    return next(err);
  }
}

async function updateDeliveryStatus(req, res, next) {
  try {
    const delivery = await findDeliveryByAnyId(req.params.id);
    if (!delivery) {
      return sendError(res, 'Delivery not found.', 404);
    }

    const nextStatus = req.body.deliveryStatus;
    const note = req.body.note || `Status updated to ${nextStatus}`;

    if (['Dispatched', 'In Transit'].includes(nextStatus) && !delivery.approvedBy) {
      return sendError(res, 'Delivery cannot be dispatched without admin approval.', 422);
    }

    if (delivery.deliveryStatus === 'Delivered') {
      return sendError(res, 'Delivery is already Delivered and finalized.', 409);
    }

    await runWithOptionalTransaction(async (session) => {
      delivery.deliveryStatus = nextStatus;
      delivery.statusHistory.push({
        status: nextStatus,
        at: new Date(),
        by: req.user?.email || 'system',
        note,
      });

      if (nextStatus === 'Dispatched' || nextStatus === 'In Transit') {
        if (!delivery.startedAt) delivery.startedAt = new Date();
        delivery.progressPercent = Math.max(delivery.progressPercent || 0, nextStatus === 'In Transit' ? 35 : 15);
        await markVehiclesOnTheWay([delivery.vehicleId], session);
      } else if (nextStatus === 'Delivered') {
        delivery.completedAt = new Date();
        delivery.progressPercent = 100;
        await commitReservedToDistributed(delivery.supplies, session);
        await releaseVehicles([delivery.vehicleId], session);

        const reqDoc = await ReliefRequest.findByIdAndUpdate(
          delivery.reliefRequestId,
          { $set: { status: 'Completed' } },
          { new: true, session: session || undefined }
        );
        if (reqDoc?.emergencyId) {
          await Emergency.updateOne(
            { _id: reqDoc.emergencyId },
            { $set: { status: 'Completed' } },
            { session: session || undefined }
          );
        }
      } else if (nextStatus === 'Cancelled' || nextStatus === 'Failed') {
        await releaseReserved(delivery.supplies, session);
        await releaseVehicles([delivery.vehicleId], session);
        await ReliefRequest.updateOne(
          { _id: delivery.reliefRequestId },
          { $set: { status: nextStatus === 'Cancelled' ? 'Rejected' : 'Failed' } },
          { session: session || undefined }
        );
      }

      await delivery.save({ session: session || undefined });
    });

    const plain = delivery.toObject();
    if (nextStatus === 'In Transit' || nextStatus === 'Dispatched') {
      emitEvent('deliveryStarted', plain);
    } else if (nextStatus === 'Delivered') {
      emitEvent('deliveryCompleted', plain);
      emitEvent('inventoryUpdated', { deliveryId: plain.deliveryId, status: 'Delivered' });
      await createAndEmitAlert({
        alertType: 'delivery_completed',
        severity: 'info',
        message: `Delivery ${plain.deliveryId} completed at ${plain.destination?.name}.`,
        location: plain.destination,
      });
    }

    return sendSuccess(res, plain, `Delivery status updated to ${nextStatus}`);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getDeliveries,
  getDeliveryById,
  createDelivery,
  updateDeliveryStatus,
};
