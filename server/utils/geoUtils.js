// utils/geoUtils.js — Geographic utility functions for fraud GPS scoring

/**
 * haversineDistance - Calculates the distance between two GPS coordinates in km.
 * Used in GPS fraud signal scoring to detect anomalous location jumps.
 *
 * @param {Object} coord1 - { lat, lon }
 * @param {Object} coord2 - { lat, lon }
 * @returns {number} Distance in kilometers
 */
const haversineDistance = (coord1, coord2) => {
  const R = 6371; // Earth radius in km
  const dLat = toRad(coord2.lat - coord1.lat);
  const dLon = toRad(coord2.lon - coord1.lon);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(coord1.lat)) *
    Math.cos(toRad(coord2.lat)) *
    Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

/**
 * toRad - Converts degrees to radians.
 * @param {number} deg
 * @returns {number}
 */
const toRad = (deg) => (deg * Math.PI) / 180;

/**
 * isLocationSuspicious - Returns true if a GPS jump is physically impossible
 * given the time elapsed and realistic travel speed.
 *
 * @param {Object} coord1 - Previous GPS coordinate
 * @param {Object} coord2 - New GPS coordinate
 * @param {number} elapsedSeconds - Time between pings
 * @param {number} maxSpeedKmH - Max plausible speed (default 80 km/h for delivery)
 * @returns {boolean}
 */
const isLocationSuspicious = (coord1, coord2, elapsedSeconds, maxSpeedKmH = 80) => {
  const distanceKm = haversineDistance(coord1, coord2);
  const elapsedHours = elapsedSeconds / 3600;
  const impliedSpeedKmH = distanceKm / elapsedHours;
  return impliedSpeedKmH > maxSpeedKmH;
};

module.exports = { haversineDistance, isLocationSuspicious };
