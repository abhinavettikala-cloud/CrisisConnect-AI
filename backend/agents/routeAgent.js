const BaseAgent = require('./baseAgent');
const routingService = require('../services/routingService');

class RouteOptimizationAgent extends BaseAgent {
  constructor() {
    super('RouteOptimizationAgent', { maxRetries: 1, timeoutMs: 12000 });
  }

  async executeTask(input) {
    const origin = input.origin || {
      lat: Number(input.warehouseLat ?? 26.15),
      lng: Number(input.warehouseLng ?? 91.74),
    };
    const destination = input.destination || {
      lat: Number(input.destLat ?? 26.1845),
      lng: Number(input.destLng ?? 91.7458),
    };

    const route = await routingService.computeRoute(origin, destination);
    const status = route.estimated ? 'partial' : 'success';

    return {
      status,
      data: {
        distanceKm: route.distanceKm,
        durationMin: route.durationMin,
        geometry: route.geometry,
        alternatives: route.alternatives,
        verified: Boolean(route.verified),
        hazardDataAvailable: Boolean(route.hazardDataAvailable),
        hazards: route.hazards || [],
        estimated: Boolean(route.estimated),
        source: route.source,
        notes: route.notes,
      },
      warnings: route.warnings || [],
      error: null,
    };
  }
}

module.exports = new RouteOptimizationAgent();
module.exports.RouteOptimizationAgent = RouteOptimizationAgent;
