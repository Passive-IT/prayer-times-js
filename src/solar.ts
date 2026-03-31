/**
 * Solar position calculations using Jean Meeus algorithms.
 *
 * Reference: Jean Meeus, "Astronomical Algorithms", 2nd ed., Chapter 25.
 * Accuracy target: ~1 arcminute for dates within ±200 years of J2000.0.
 */

import {
  degreesToRadians,
  radiansToDegrees,
  normalizeAngle,
  dateToJulianDay,
} from "./utils.js";

/** Solar position result. */
export interface SolarPosition {
  /** Sun declination in degrees. */
  declination: number;
  /** Equation of time in minutes. */
  equationOfTime: number;
}

/**
 * Compute Julian centuries from J2000.0 epoch.
 * Meeus eq. 25.1 (T in Julian centuries from J2000.0).
 */
function julianCentury(jd: number): number {
  return (jd - 2451545.0) / 36525.0;
}

/**
 * Geometric mean longitude of the Sun (degrees).
 * Meeus eq. 25.2.
 */
function sunMeanLongitude(T: number): number {
  return normalizeAngle(280.46646 + T * (36000.76983 + T * 0.0003032));
}

/**
 * Mean anomaly of the Sun (degrees).
 * Meeus eq. 25.3.
 */
function sunMeanAnomaly(T: number): number {
  return normalizeAngle(357.52911 + T * (35999.05029 - T * 0.0001537));
}

/**
 * Eccentricity of Earth's orbit.
 * Meeus eq. 25.4.
 */
function earthOrbitEccentricity(T: number): number {
  return 0.016708634 - T * (0.000042037 + T * 0.0000001267);
}

/**
 * Sun equation of center (degrees).
 * Meeus, unnumbered equation after eq. 25.4.
 */
function sunEquationOfCenter(T: number, M: number): number {
  const Mrad = degreesToRadians(M);
  return (
    (1.9146 - T * (0.004817 + T * 0.000014)) * Math.sin(Mrad) +
    (0.019993 - T * 0.000101) * Math.sin(2 * Mrad) +
    0.00029 * Math.sin(3 * Mrad)
  );
}

/**
 * Sun true longitude (degrees).
 */
function sunTrueLongitude(L0: number, C: number): number {
  return normalizeAngle(L0 + C);
}

/**
 * Sun apparent longitude (degrees).
 * Applies nutation and aberration correction.
 */
function sunApparentLongitude(trueLon: number, T: number): number {
  const omega = 125.04 - 1934.136 * T;
  return trueLon - 0.00569 - 0.00478 * Math.sin(degreesToRadians(omega));
}

/**
 * Mean obliquity of the ecliptic (degrees).
 * Meeus eq. 22.2.
 */
function meanObliquityOfEcliptic(T: number): number {
  return (
    23.0 +
    (26.0 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60.0) /
      60.0
  );
}

/**
 * Corrected obliquity of the ecliptic (degrees).
 * Includes nutation correction.
 */
function correctedObliquity(epsilon0: number, T: number): number {
  const omega = 125.04 - 1934.136 * T;
  return epsilon0 + 0.00256 * Math.cos(degreesToRadians(omega));
}

/**
 * Compute solar position (declination and equation of time) for a given date.
 *
 * Uses the full Jean Meeus Chapter 25 algorithm for accuracy within ~1 arcminute.
 *
 * @param date - The date/time for which to compute solar position.
 * @returns Solar declination (degrees) and equation of time (minutes).
 */
export function getSolarPosition(date: Date): SolarPosition {
  const jd = dateToJulianDay(date);
  const T = julianCentury(jd);

  // Geometric mean longitude and mean anomaly
  const L0 = sunMeanLongitude(T);
  const M = sunMeanAnomaly(T);

  // Equation of center and true/apparent longitude
  const C = sunEquationOfCenter(T, M);
  const sunTrueLon = sunTrueLongitude(L0, C);
  const sunAppLon = sunApparentLongitude(sunTrueLon, T);

  // Obliquity of ecliptic
  const epsilon0 = meanObliquityOfEcliptic(T);
  const epsilon = correctedObliquity(epsilon0, T);
  const epsilonRad = degreesToRadians(epsilon);

  // Sun declination (Meeus eq. 25.7 using apparent longitude)
  const sunAppLonRad = degreesToRadians(sunAppLon);
  const declination = radiansToDegrees(
    Math.asin(Math.sin(epsilonRad) * Math.sin(sunAppLonRad)),
  );

  // Equation of time (Meeus, Chapter 28 / simplified from NOAA)
  const y = Math.tan(epsilonRad / 2) ** 2;
  const L0rad = degreesToRadians(L0);
  const Mrad = degreesToRadians(M);
  const e = earthOrbitEccentricity(T);

  const eqTime =
    y * Math.sin(2 * L0rad) -
    2 * e * Math.sin(Mrad) +
    4 * e * y * Math.sin(Mrad) * Math.cos(2 * L0rad) -
    0.5 * y * y * Math.sin(4 * L0rad) -
    1.25 * e * e * Math.sin(2 * Mrad);

  // Convert from radians to minutes (1 radian of hour angle = 229.18 minutes)
  const equationOfTime = radiansToDegrees(eqTime) * 4;

  return { declination, equationOfTime };
}
