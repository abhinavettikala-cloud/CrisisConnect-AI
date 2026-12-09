const Warehouse = require('../models/Warehouse');
const { haversineDistanceKm, extractLatLng } = require('../utils/distanceCalculator');

function toGeoJsonPoint(lat, lng) {
  return {
    type: 'Point',
    coordinates: [Number(lng), Number(lat)],
  };
}

async function findNearestWarehouses(targetLat, targetLng, limit = 10) {
  const warehouses = await Warehouse.find({ status: 'Active' }).lean();
  const target = { lat: Number(targetLat), lng: Number(targetLng) };

  return warehouses
    .map((wh) => {
      const coords = extractLatLng(wh.location);
      const distanceKm = coords ? haversineDistanceKm(coords, target) : Infinity;
      return {
        ...wh,
        lat: coords?.lat ?? null,
        lng: coords?.lng ?? null,
        distanceKm,
      };
    })
    .sort((a, b) => a.distanceKm - b.distanceKm)
    .slice(0, limit);
}

module.exports = {
  toGeoJsonPoint,
  findNearestWarehouses,
};
