import * as THREE from 'three';

/**
 * Convert geographic latitude / longitude (degrees) to a 3D point on a sphere of radius `radius`.
 */
export function latLngToVector3(lat, lng, radius = 2) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lng + 180) * (Math.PI / 180);
  const x = -(radius * Math.sin(phi) * Math.cos(theta));
  const z = radius * Math.sin(phi) * Math.sin(theta);
  const y = radius * Math.cos(phi);
  return new THREE.Vector3(x, y, z);
}

/**
 * Build a raised quadratic Bezier curve between two lat/lng points on a globe.
 */
export function buildGlobeArcCurve(fromLat, fromLng, toLat, toLng, radius = 2, altitudeBoost = 0.45) {
  const start = latLngToVector3(fromLat, fromLng, radius);
  const end = latLngToVector3(toLat, toLng, radius);
  const dist = start.distanceTo(end);
  const mid = start.clone().add(end).multiplyScalar(0.5);
  const midLength = radius + Math.min(altitudeBoost + dist * 0.22, 1.35);
  mid.normalize().multiplyScalar(midLength);
  return new THREE.QuadraticBezierCurve3(start, mid, end);
}

/**
 * Haversine distance in kilometers between two lat/lng coordinates.
 */
export function haversineKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}
