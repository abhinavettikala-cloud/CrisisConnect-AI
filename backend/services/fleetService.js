const Vehicle = require('../models/Vehicle');
const { AppError } = require('../utils/response');
const { haversineDistanceKm, extractLatLng } = require('../utils/distanceCalculator');

function getRemainingCapacity(vehicle) {
  return Math.max(0, (Number(vehicle.capacity) || 0) - (Number(vehicle.currentLoad) || 0));
}

/**
 * Deterministically selects available vehicles (never Maintenance or already assigned)
 * ranked by proximity to warehouse and suitability/capacity. Supports multi-vehicle split.
 */
async function selectVehiclesForLoad({ totalLoadKg, warehouseLocation, disasterType = 'other' }) {
  const candidates = await Vehicle.find({
    availability: 'Available',
    assignedDelivery: null,
  }).lean();

  const target = extractLatLng(warehouseLocation) || { lat: 26.15, lng: 91.74 };
  const isFlood = String(disasterType).toLowerCase() === 'flood';

  const scored = candidates
    .map((v) => {
      const remainingCapacity = getRemainingCapacity(v);
      const coords = extractLatLng(v.currentLocation);
      const distanceKm = coords ? haversineDistanceKm(coords, target) : 9999;
      const isAmphibious = String(v.vehicleType || '').toLowerCase().includes('amphib');
      return {
        ...v,
        remainingCapacity,
        distanceKm,
        isAmphibious,
      };
    })
    .filter((v) => v.remainingCapacity > 0)
    .sort((a, b) => {
      // If flood, prefer amphibious vehicles that are reasonably close
      if (isFlood && a.isAmphibious !== b.isAmphibious) {
        return a.isAmphibious ? -1 : 1;
      }
      // Prefer single vehicle that can carry the whole load
      const aFits = a.remainingCapacity >= totalLoadKg;
      const bFits = b.remainingCapacity >= totalLoadKg;
      if (aFits !== bFits) return aFits ? -1 : 1;
      // Otherwise closest first, then largest remaining capacity
      if (Math.abs(a.distanceKm - b.distanceKm) > 10) {
        return a.distanceKm - b.distanceKm;
      }
      return b.remainingCapacity - a.remainingCapacity;
    });

  const selected = [];
  let remainingLoad = Math.max(0, Number(totalLoadKg) || 0);

  // If zero load (edge case), still pick 1 best available vehicle
  if (remainingLoad === 0 && scored.length > 0) {
    const v = scored[0];
    return {
      vehicles: [
        {
          _id: v._id,
          vehicleId: v.vehicleId,
          vehicleName: v.vehicleName || v.vehicleType,
          vehicleType: v.vehicleType,
          driverName: v.driverName,
          capacity: v.capacity,
          currentLoad: v.currentLoad,
          remainingCapacity: v.remainingCapacity,
          assignedLoad: 0,
          distanceKm: v.distanceKm,
          fuelStatus: v.fuelStatus,
        },
      ],
      totalAssignedCapacity: v.remainingCapacity,
      unassignedLoadKg: 0,
      sufficient: true,
    };
  }

  for (const v of scored) {
    if (remainingLoad <= 0) break;
    const assignedLoad = Math.min(remainingLoad, v.remainingCapacity);
    remainingLoad = Math.round((remainingLoad - assignedLoad) * 100) / 100;
    selected.push({
      _id: v._id,
      vehicleId: v.vehicleId,
      vehicleName: v.vehicleName || v.vehicleType,
      vehicleType: v.vehicleType,
      driverName: v.driverName,
      capacity: v.capacity,
      currentLoad: v.currentLoad,
      remainingCapacity: v.remainingCapacity,
      assignedLoad,
      distanceKm: v.distanceKm,
      fuelStatus: v.fuelStatus,
    });
  }

  return {
    vehicles: selected,
    totalAssignedCapacity: selected.reduce((s, v) => s + v.remainingCapacity, 0),
    unassignedLoadKg: remainingLoad,
    sufficient: remainingLoad <= 0 && selected.length > 0,
  };
}

/**
 * Atomically assign vehicles to a delivery. Prevents double allocation and capacity overflow.
 */
async function assignVehiclesAtomically(vehicleAssignments, deliveryObjectId, externalSession = null) {
  const assigned = [];
  try {
    for (const item of vehicleAssignments) {
      const load = Math.max(0, Number(item.assignedLoad) || 0);
      const updated = await Vehicle.findOneAndUpdate(
        {
          _id: item._id,
          availability: 'Available',
          assignedDelivery: null,
          $expr: {
            $gte: [{ $subtract: ['$capacity', '$currentLoad'] }, load],
          },
        },
        {
          $set: {
            availability: 'Assigned',
            assignedDelivery: deliveryObjectId,
          },
          $inc: { currentLoad: load },
        },
        { new: true, session: externalSession || undefined }
      );

      if (!updated) {
        throw new AppError(
          `Vehicle ${item.vehicleId || item._id} is no longer available or lacks capacity for ${load} kg.`,
          409
        );
      }
      assigned.push({ _id: updated._id, load });
    }
    return assigned;
  } catch (err) {
    if (!externalSession && assigned.length > 0) {
      for (const a of assigned) {
        await Vehicle.updateOne(
          { _id: a._id },
          {
            $set: { availability: 'Available', assignedDelivery: null },
            $inc: { currentLoad: -a.load },
          }
        );
      }
    }
    throw err;
  }
}

async function markVehiclesOnTheWay(vehicleIds, externalSession = null) {
  await Vehicle.updateMany(
    { _id: { $in: vehicleIds } },
    { $set: { availability: 'On the Way' } },
    { session: externalSession || undefined }
  );
}

async function releaseVehicles(vehicleIds, externalSession = null) {
  await Vehicle.updateMany(
    { _id: { $in: vehicleIds } },
    {
      $set: {
        availability: 'Available',
        assignedDelivery: null,
        currentLoad: 0,
      },
    },
    { session: externalSession || undefined }
  );
}

module.exports = {
  getRemainingCapacity,
  selectVehiclesForLoad,
  assignVehiclesAtomically,
  markVehiclesOnTheWay,
  releaseVehicles,
};
