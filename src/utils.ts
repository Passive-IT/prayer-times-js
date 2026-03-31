/** Angle and date math helpers for prayer-times-js. */

const DEG_TO_RAD = Math.PI / 180;
const RAD_TO_DEG = 180 / Math.PI;

/** Convert degrees to radians. */
export function degreesToRadians(deg: number): number {
  return deg * DEG_TO_RAD;
}

/** Convert radians to degrees. */
export function radiansToDegrees(rad: number): number {
  return rad * RAD_TO_DEG;
}

/** Normalize an angle to the 0–360 range. */
export function normalizeAngle(deg: number): number {
  return ((deg % 360) + 360) % 360;
}

/**
 * Convert a Date to Julian Day Number.
 *
 * Uses the algorithm from Jean Meeus, "Astronomical Algorithms" 2nd ed., Ch. 7.
 * Valid for dates on the Gregorian calendar.
 */
export function dateToJulianDay(date: Date): number {
  let y = date.getUTCFullYear();
  let m = date.getUTCMonth() + 1;
  const d =
    date.getUTCDate() +
    date.getUTCHours() / 24 +
    date.getUTCMinutes() / 1440 +
    date.getUTCSeconds() / 86400;

  if (m <= 2) {
    y--;
    m += 12;
  }

  const A = Math.floor(y / 100);
  const B = 2 - A + Math.floor(A / 4);

  return (
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    d +
    B -
    1524.5
  );
}
