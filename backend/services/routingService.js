const axios = require('axios');
const env = require('../config/env');
const Alert = require('../models/Alert');
const { haversineDistanceKm, estimateDurationMinutes } = require('../utils/distanceCalculator');

async function checkStoredHazards(origin, destination) {
  try {
    const hazards = await Alert.find({
      alertType: { $in: ['road_closure', 'hazard', 'flood_corridor'] },
      acknowledged: false,
    })
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    return {
      hazardDataAvailable: hazards.length > 0,
      hazards: hazards.map((h) => ({
        alertId: h.alertId || h._id,
        severity: h.severity,
        message: h.message,
        location: h.location,
      })),
    };
  } catch {
    return { hazardDataAvailable: false, hazards: [] };
  }
}

async function computeRoute(origin, destination) {
  const origLat = Number(origin.lat);
  const origLng = Number(origin.lng);
  const destLat = Number(destination.lat);
  const destLng = Number(destination.lng);

  const hazardCheck = await checkStoredHazards(origin, destination);

  try {
    const url = `${env.osrmBaseUrl}/route/v1/driving/${origLng},${origLat};${destLng},${destLat}`;
    const response = await axios.get(url, {
      params: {
        overview: 'full',
        geometries: 'geojson',
        alternatives: 'true',
      },
      timeout: 6000,
    });

    const routes = response.data?.routes;
    if (!Array.isArray(routes) || routes.length === 0) {
      throw new Error('OSRM returned no routes');
    }

    const primary = routes[0];
    const distanceKm = Math.round((primary.distance / 1000) * 100) / 100;
    const durationMin = Math.max(1, Math.round(primary.duration / 60));
    const alternatives = routes.slice(1).map((r) => ({
      distanceKm: Math.round((r.distance / 1000) * 100) / 100,
      durationMin: Math.max(1, Math.round(r.duration / 60)),
      geometry: r.geometry || null,
    }));

    const warnings = [];
    if (!hazardCheck.hazardDataAvailable) {
      warnings.push('No live road-hazard feed connected; route is marked Unverified.');
    } else if (hazardCheck.hazards.length > 0) {
      warnings.push(`${hazardCheck.hazards.length} active hazard alert(s) found in operational database.`);
    }

    return {
      distanceKm,
      durationMin,
      geometry: primary.geometry || null,
      alternatives,
      verified: false,
      hazardDataAvailable: hazardCheck.hazardDataAvailable,
      hazards: hazardCheck.hazards,
      estimated: false,
      source: 'OSRM',
      notes: hazardCheck.hazardDataAvailable
        ? 'Route computed via OSRM with stored hazard advisories. Manual dispatch verification required.'
        : 'Route computed via OSRM. No live road-hazard source available; marked Unverified.',
      warnings,
    };
  } catch (err) {
    const straightKm = Math.max(1, haversineDistanceKm({ lat: origLat, lng: origLng }, { lat: destLat, lng: destLng }));
    const estMin = estimateDurationMinutes(straightKm);

    return {
      distanceKm: straightKm,
      durationMin: estMin,
      geometry: {
        type: 'LineString',
        coordinates: [
          [origLng, origLat],
          [destLng, destLat],
        ],
      },
      alternatives: [],
      verified: false,
      hazardDataAvailable: hazardCheck.hazardDataAvailable,
      hazards: hazardCheck.hazards,
      estimated: true,
      source: 'Haversine Fallback',
      notes: `OSRM unreachable (${err.message}); straight-line Haversine estimate used. Route is Unverified.`,
      warnings: [
        `OSRM routing service unreachable (${err.message}). Using straight-line estimate.`,
        'No live road-hazard source available; route is marked Unverified.',
      ],
    };
  }
}

module.exports = {
  computeRoute,
  checkStoredHazards,
};
