const EARTH_RADIUS_KM = 6371;

function toRadians(deg) {
  return (deg * Math.PI) / 180;
}

function extractLatLng(point) {
  if (!point) return null;
  if (Array.isArray(point.coordinates) && point.coordinates.length >= 2) {
    return { lat: Number(point.coordinates[1]), lng: Number(point.coordinates[0]) };
  }
  if (typeof point.lat === 'number' && typeof point.lng === 'number') {
    return { lat: point.lat, lng: point.lng };
  }
  if (Array.isArray(point) && point.length >= 2) {
    return { lat: Number(point[1]), lng: Number(point[0]) };
  }
  return null;
}

function haversineDistanceKm(pointA, pointB) {
  const a = extractLatLng(pointA);
  const b = extractLatLng(pointB);
  if (!a || !b) return 0;

  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);

  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Math.round(EARTH_RADIUS_KM * c * 100) / 100;
}

function estimateDurationMinutes(distanceKm, avgSpeedKmh = 38) {
  if (!distanceKm || distanceKm <= 0) return 10;
  return Math.max(5, Math.round((distanceKm / avgSpeedKmh) * 60));
}

module.exports = {
  extractLatLng,
  haversineDistanceKm,
  estimateDurationMinutes,
};
