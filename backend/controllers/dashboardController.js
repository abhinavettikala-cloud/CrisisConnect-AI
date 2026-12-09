const Emergency = require('../models/Emergency');
const Alert = require('../models/Alert');
const Vehicle = require('../models/Vehicle');
const Supply = require('../models/Supply');
const ReliefRequest = require('../models/ReliefRequest');
const Delivery = require('../models/Delivery');
const { sendSuccess } = require('../utils/response');
const { getAvailable } = require('../services/inventoryService');

async function getStats(req, res, next) {
  try {
    const [emergencies, alerts, vehicles, supplies, requests, deliveries] = await Promise.all([
      Emergency.find().lean(),
      Alert.find().sort({ createdAt: -1 }).limit(50).lean(),
      Vehicle.find().lean(),
      Supply.find().lean(),
      ReliefRequest.find().lean(),
      Delivery.find().lean(),
    ]);

    const activeEmergencies = emergencies.filter((e) => !['Completed', 'Cancelled'].includes(e.status)).length;
    const criticalAlerts = alerts.filter((a) => a.severity === 'critical' && !a.acknowledged).length;
    const availableVehicles = vehicles.filter((v) => v.availability === 'Available').length;
    const totalReliefSupplies = supplies.reduce((sum, s) => sum + getAvailable(s), 0);
    const pendingRequests = requests.filter((r) => r.status === 'Pending').length;
    const activeDeliveries = deliveries.filter((d) =>
      ['Approved', 'Dispatched', 'In Transit'].includes(d.deliveryStatus)
    ).length;

    const distMap = {};
    for (const e of emergencies) {
      distMap[e.disasterType] = (distMap[e.disasterType] || 0) + 1;
    }
    const emergencyDistribution = Object.entries(distMap).map(([type, count]) => ({ type, count }));

    const supMap = {};
    for (const s of supplies) {
      if (!supMap[s.category]) {
        supMap[s.category] = { category: s.category, available: 0, reserved: 0, distributed: 0 };
      }
      supMap[s.category].available += getAvailable(s);
      supMap[s.category].reserved += s.reservedQuantity || 0;
      supMap[s.category].distributed += s.distributedQuantity || 0;
    }
    const supplyInventory = Object.values(supMap);

    return sendSuccess(res, {
      kpis: {
        activeEmergencies,
        criticalAlerts,
        availableVehicles,
        totalReliefSupplies,
        pendingRequests,
        activeDeliveries,
      },
      emergencyDistribution,
      supplyInventory,
    });
  } catch (err) {
    return next(err);
  }
}

async function getActivities(req, res, next) {
  try {
    const [recentRequests, recentDeliveries] = await Promise.all([
      ReliefRequest.find().sort({ createdAt: -1 }).limit(10).lean(),
      Delivery.find()
        .populate('vehicleId', 'vehicleId vehicleName')
        .populate('warehouseId', 'warehouseId warehouseName')
        .sort({ createdAt: -1 })
        .limit(10)
        .lean(),
    ]);

    return sendSuccess(res, { recentRequests, recentDeliveries });
  } catch (err) {
    return next(err);
  }
}

async function getAlerts(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 50));
    const filter = {};
    if (req.query.severity) filter.severity = req.query.severity;

    const alerts = await Alert.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();

    return sendSuccess(res, alerts);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getStats,
  getActivities,
  getAlerts,
};
