/**
 * Qibla direction calculation using great-circle bearing.
 */

import type { Coordinates } from "./types.js";
import { degreesToRadians, radiansToDegrees } from "./utils.js";

/** Kaaba coordinates (Masjid al-Haram, Mecca). */
const KAABA_LAT = 21.4225;
const KAABA_LNG = 39.8262;

/**
 * Calculate the Qibla direction (bearing to Kaaba) from a given location.
 *
 * @param coords - Observer's geographic coordinates.
 * @returns Bearing in degrees from North, clockwise (0-360).
 */
export function getQiblaDirection(coords: Coordinates): number {
  const kaabaLat = degreesToRadians(KAABA_LAT);
  const kaabaLng = degreesToRadians(KAABA_LNG);
  const lat = degreesToRadians(coords.latitude);
  const lng = degreesToRadians(coords.longitude);
  const dLng = kaabaLng - lng;
  const x = Math.sin(dLng);
  const y =
    Math.cos(lat) * Math.tan(kaabaLat) - Math.sin(lat) * Math.cos(dLng);
  const bearing = radiansToDegrees(Math.atan2(x, y));
  return ((bearing % 360) + 360) % 360;
}
