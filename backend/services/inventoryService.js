const mongoose = require('mongoose');
const Supply = require('../models/Supply');
const Warehouse = require('../models/Warehouse');
const { findNearestWarehouses } = require('./mapService');
const { supportsTransactions } = require('../config/db');
const { AppError } = require('../utils/response');

const CATEGORY_UNIT_WEIGHT_KG = {
  food: 1.2,
  water: 1.0,
  medicine: 0.5,
  'first-aid': 2.5,
  blankets: 1.8,
  equipment: 8.0,
};

function getAvailable(supply) {
  return Math.max(
    0,
    (Number(supply.quantity) || 0) -
      (Number(supply.reservedQuantity) || 0) -
      (Number(supply.distributedQuantity) || 0)
  );
}

function calculateTotalWeightKg(items = []) {
  return Math.round(
    items.reduce((sum, item) => {
      const unitWeight = CATEGORY_UNIT_WEIGHT_KG[item.category] || 1.5;
      return sum + (Number(item.quantity) || 0) * unitWeight;
    }, 0) * 100
  ) / 100;
}

/**
 * Deterministic allocation across active warehouses ranked by distance and fulfillment capacity.
 * Supports splitting a request across warehouses. Never allocates more than available.
 */
async function planSupplyAllocation(requiredSupplies, targetLocation) {
  const warehouses = await findNearestWarehouses(targetLocation.lat, targetLocation.lng, 50);
  const allSupplies = await Supply.find({
    warehouseId: { $in: warehouses.map((w) => w._id) },
  }).lean();

  const suppliesByWarehouse = new Map();
  for (const sup of allSupplies) {
    const key = sup.warehouseId.toString();
    if (!suppliesByWarehouse.has(key)) suppliesByWarehouse.set(key, []);
    suppliesByWarehouse.get(key).push(sup);
  }

  // Track remaining available per supply doc in memory during planning
  const remainingBySupplyId = new Map();
  for (const sup of allSupplies) {
    remainingBySupplyId.set(sup._id.toString(), getAvailable(sup));
  }

  const remainingNeeds = {};
  for (const reqItem of requiredSupplies) {
    const cat = String(reqItem.category).toLowerCase();
    remainingNeeds[cat] = (remainingNeeds[cat] || 0) + Math.max(0, Number(reqItem.quantity) || 0);
  }

  // Score warehouses: prefer warehouses that can fulfill more of the request, breaking ties by distance
  const rankedWarehouses = [...warehouses].sort((a, b) => {
    const aSups = suppliesByWarehouse.get(a._id.toString()) || [];
    const bSups = suppliesByWarehouse.get(b._id.toString()) || [];
    const aFulfill = Object.entries(remainingNeeds).reduce((acc, [cat, need]) => {
      const avail = aSups
        .filter((s) => s.category === cat)
        .reduce((sum, s) => sum + getAvailable(s), 0);
      return acc + Math.min(need, avail);
    }, 0);
    const bFulfill = Object.entries(remainingNeeds).reduce((acc, [cat, need]) => {
      const avail = bSups
        .filter((s) => s.category === cat)
        .reduce((sum, s) => sum + getAvailable(s), 0);
      return acc + Math.min(need, avail);
    }, 0);

    // If one warehouse can fulfill everything and is reasonably close, prefer it
    const totalNeed = Object.values(remainingNeeds).reduce((s, v) => s + v, 0);
    const aFull = aFulfill >= totalNeed;
    const bFull = bFulfill >= totalNeed;
    if (aFull && !bFull) return -1;
    if (!aFull && bFull) return 1;
    return a.distanceKm - b.distanceKm;
  });

  const allocations = [];
  for (const wh of rankedWarehouses) {
    const whSupplies = suppliesByWarehouse.get(wh._id.toString()) || [];
    for (const cat of Object.keys(remainingNeeds)) {
      if (remainingNeeds[cat] <= 0) continue;
      const matching = whSupplies.filter((s) => s.category === cat);
      for (const sup of matching) {
        if (remainingNeeds[cat] <= 0) break;
        const supId = sup._id.toString();
        const avail = remainingBySupplyId.get(supId) || 0;
        if (avail <= 0) continue;

        const take = Math.min(avail, remainingNeeds[cat]);
        remainingBySupplyId.set(supId, avail - take);
        remainingNeeds[cat] -= take;

        allocations.push({
          supplyId: sup._id,
          supplyCode: sup.supplyId || sup._id.toString(),
          supplyName: sup.supplyName,
          category: cat,
          quantity: take,
          unit: sup.unit,
          warehouseId: wh._id,
          warehouseCode: wh.warehouseId || wh._id.toString(),
          warehouseName: wh.warehouseName,
          warehouseLat: wh.lat,
          warehouseLng: wh.lng,
          distanceKm: wh.distanceKm,
        });
      }
    }
  }

  const shortages = Object.entries(remainingNeeds)
    .filter(([, qty]) => qty > 0)
    .map(([category, shortageQuantity]) => ({
      category,
      shortageQuantity,
    }));

  const primaryWarehouse = allocations.length > 0 ? allocations[0] : rankedWarehouses[0] || null;
  const totalWeightKg = calculateTotalWeightKg(allocations);

  return {
    allocations,
    shortages,
    fullyFulfilled: shortages.length === 0 && allocations.length > 0,
    totalWeightKg,
    primaryWarehouse: primaryWarehouse
      ? {
          warehouseId: primaryWarehouse.warehouseId || primaryWarehouse._id,
          warehouseCode: primaryWarehouse.warehouseCode || primaryWarehouse.warehouseId,
          warehouseName: primaryWarehouse.warehouseName,
          lat: primaryWarehouse.warehouseLat ?? primaryWarehouse.lat,
          lng: primaryWarehouse.warehouseLng ?? primaryWarehouse.lng,
          distanceKm: primaryWarehouse.distanceKm ?? 0,
        }
      : null,
  };
}

/**
 * Atomically reserve supplies. Uses a transaction if supported, and always uses
 * conditional findOneAndUpdate with rollback on partial failure to prevent double allocation.
 */
async function reserveSupplies(allocations, externalSession = null) {
  const reserved = [];
  try {
    for (const item of allocations) {
      const qty = Number(item.quantity);
      if (qty <= 0) continue;

      const updated = await Supply.findOneAndUpdate(
        {
          _id: item.supplyId,
          $expr: {
            $gte: [
              { $subtract: ['$quantity', { $add: ['$reservedQuantity', '$distributedQuantity'] }] },
              qty,
            ],
          },
        },
        { $inc: { reservedQuantity: qty } },
        { new: true, session: externalSession || undefined }
      );

      if (!updated) {
        throw new AppError(
          `Insufficient available stock for ${item.supplyName || item.category} (requested ${qty}).`,
          409
        );
      }
      reserved.push({ supplyId: item.supplyId, quantity: qty, warehouseId: updated.warehouseId });
    }

    // Update warehouse availableStock summaries
    const warehouseIds = [...new Set(reserved.map((r) => r.warehouseId.toString()))];
    for (const whId of warehouseIds) {
      await recalculateWarehouseAvailableStock(whId, externalSession);
    }

    return reserved;
  } catch (err) {
    // If not inside an active transaction, roll back any reservations made so far
    if (!externalSession && reserved.length > 0) {
      for (const r of reserved) {
        await Supply.updateOne(
          { _id: r.supplyId, reservedQuantity: { $gte: r.quantity } },
          { $inc: { reservedQuantity: -r.quantity } }
        );
      }
    }
    throw err;
  }
}

async function commitReservedToDistributed(supplies, externalSession = null) {
  const committed = [];
  try {
    for (const item of supplies) {
      const qty = Number(item.quantity);
      if (qty <= 0) continue;
      const updated = await Supply.findOneAndUpdate(
        {
          _id: item.supplyId,
          reservedQuantity: { $gte: qty },
        },
        {
          $inc: {
            reservedQuantity: -qty,
            distributedQuantity: qty,
          },
        },
        { new: true, session: externalSession || undefined }
      );
      if (!updated) {
        throw new Error(`Cannot commit reserved stock for supply ${item.supplyId}: insufficient reserved quantity.`);
      }
      committed.push({ supplyId: item.supplyId, quantity: qty, warehouseId: updated.warehouseId });
    }

    const warehouseIds = [...new Set(committed.map((c) => c.warehouseId.toString()))];
    for (const whId of warehouseIds) {
      await recalculateWarehouseAvailableStock(whId, externalSession);
    }

    return committed;
  } catch (err) {
    if (!externalSession && committed.length > 0) {
      for (const c of committed) {
        await Supply.updateOne(
          { _id: c.supplyId, distributedQuantity: { $gte: c.quantity } },
          { $inc: { reservedQuantity: c.quantity, distributedQuantity: -c.quantity } }
        );
      }
    }
    throw err;
  }
}

async function releaseReserved(supplies, externalSession = null) {
  const warehouseIds = new Set();
  for (const item of supplies) {
    const qty = Number(item.quantity);
    if (qty <= 0) continue;
    const updated = await Supply.findOneAndUpdate(
      { _id: item.supplyId, reservedQuantity: { $gte: qty } },
      { $inc: { reservedQuantity: -qty } },
      { new: true, session: externalSession || undefined }
    );
    if (updated) {
      warehouseIds.add(updated.warehouseId.toString());
    }
  }
  for (const whId of warehouseIds) {
    await recalculateWarehouseAvailableStock(whId, externalSession);
  }
}

async function recalculateWarehouseAvailableStock(warehouseId, externalSession = null) {
  const supplies = await Supply.find({ warehouseId })
    .session(externalSession || null)
    .lean();
  const totalAvailable = supplies.reduce((sum, s) => sum + getAvailable(s), 0);
  await Warehouse.updateOne(
    { _id: warehouseId },
    { $set: { availableStock: totalAvailable } },
    { session: externalSession || undefined }
  );
  return totalAvailable;
}

async function runWithOptionalTransaction(workFn) {
  if (!supportsTransactions()) {
    return workFn(null);
  }
  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await workFn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

module.exports = {
  getAvailable,
  calculateTotalWeightKg,
  planSupplyAllocation,
  reserveSupplies,
  commitReservedToDistributed,
  releaseReserved,
  recalculateWarehouseAvailableStock,
  runWithOptionalTransaction,
};
