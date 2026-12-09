const BaseAgent = require('./baseAgent');
const fleetService = require('../services/fleetService');

class VehicleAgent extends BaseAgent {
  constructor() {
    super('VehicleAgent', { maxRetries: 1, timeoutMs: 10000 });
  }

  async executeTask(input) {
    const totalLoadKg = Number(input.totalLoadKg ?? input.totalWeightKg ?? 0);
    const warehouseLocation = input.warehouseLocation || {
      lat: Number(input.warehouseLat ?? 26.15),
      lng: Number(input.warehouseLng ?? 91.74),
    };
    const disasterType = input.disasterType || 'other';

    const selection = await fleetService.selectVehiclesForLoad({
      totalLoadKg,
      warehouseLocation,
      disasterType,
    });

    if (!selection.sufficient || selection.vehicles.length === 0) {
      return {
        status: 'failed',
        data: selection,
        warnings: ['No available vehicles with sufficient remaining capacity.'],
        error: `Insufficient vehicle capacity: ${selection.unassignedLoadKg} kg unassigned.`,
      };
    }

    const warnings = [];
    if (selection.vehicles.length > 1) {
      warnings.push(`Load split across ${selection.vehicles.length} vehicles to meet capacity.`);
    }

    return {
      status: 'success',
      data: selection,
      warnings,
      error: null,
    };
  }
}

module.exports = new VehicleAgent();
module.exports.VehicleAgent = VehicleAgent;
