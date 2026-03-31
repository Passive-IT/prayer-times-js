/**
 * Prayer time calculation engine.
 *
 * Computes Fajr, Sunrise, Dhuhr, Asr, Maghrib, Isha from solar position
 * data and method-specific parameters. Includes high-latitude adjustments.
 */

import type {
  Coordinates,
  PrayerTimes,
  Prayer,
  CalculationParams,
  Madhab,
  HighLatitudeRule,
} from "./types.js";
import { getSolarPosition } from "./solar.js";
import { getMethodParams, type MethodConfig } from "./methods.js";
import { degreesToRadians, radiansToDegrees } from "./utils.js";

const PRAYER_ORDER: Prayer[] = [
  "fajr",
  "sunrise",
  "dhuhr",
  "asr",
  "maghrib",
  "isha",
];

/**
 * Compute the cosine of the hour angle for a given sun angle.
 * Used internally to detect polar edge cases before taking arccos.
 */
function cosHourAngle(
  latitude: number,
  declination: number,
  angle: number,
): number {
  const latR = degreesToRadians(latitude);
  const decR = degreesToRadians(declination);
  return (
    (Math.sin(degreesToRadians(-angle)) - Math.sin(latR) * Math.sin(decR)) /
    (Math.cos(latR) * Math.cos(decR))
  );
}

/**
 * Compute the hour angle for a given sun angle below the horizon.
 * Returns NaN if the sun never reaches that angle (high latitudes).
 */
function hourAngle(
  latitude: number,
  declination: number,
  angle: number,
): number {
  const cosHA = cosHourAngle(latitude, declination, angle);
  if (cosHA > 1 || cosHA < -1) return NaN;
  return radiansToDegrees(Math.acos(cosHA));
}

/**
 * Compute sunrise/sunset hour angle with polar-safe clamping.
 *
 * - Polar day (cosHA < -1): sun never sets, clamp to 180° (24h daylight).
 * - Polar night (cosHA > 1): sun never rises, clamp to 0° (0h daylight).
 * - Normal: standard arccos computation.
 */
function safeSunriseHA(latitude: number, declination: number): number {
  const cosHA = cosHourAngle(latitude, declination, 0.833);
  if (cosHA < -1) return 180; // polar day
  if (cosHA > 1) return 0; // polar night
  return radiansToDegrees(Math.acos(cosHA));
}

/** Asr shadow factor: 1 for Shafi'i, 2 for Hanafi. */
function asrFactor(madhab: Madhab): number {
  return madhab === "hanafi" ? 2 : 1;
}

/**
 * Compute the hour angle when the shadow length equals
 * object height * factor + noon shadow length.
 */
function asrHourAngle(
  latitude: number,
  declination: number,
  factor: number,
): number {
  const latR = degreesToRadians(latitude);
  const decR = degreesToRadians(declination);
  const alt = Math.atan(1 / (factor + Math.tan(Math.abs(latR - decR))));
  const cosHA =
    (Math.sin(alt) - Math.sin(latR) * Math.sin(decR)) /
    (Math.cos(latR) * Math.cos(decR));
  if (cosHA > 1 || cosHA < -1) return NaN;
  return radiansToDegrees(Math.acos(cosHA));
}

/** Convert decimal hours (local time) to a Date object on the given base date. */
function timeToDate(baseDate: Date, hours: number): Date {
  const d = new Date(baseDate);
  d.setHours(0, 0, 0, 0);
  d.setMinutes(Math.round(hours * 60));
  return d;
}

/**
 * Apply high-latitude adjustment to Fajr/Isha when normal calculation
 * produces NaN (sun never reaches the required angle).
 *
 * @param rule - The high-latitude strategy to apply.
 * @param nightDuration - Duration of night in hours (sunset to sunrise).
 * @param angle - The sun angle that failed (fajr or isha angle).
 * @returns Portion of night (in hours) to use as offset from sunset/sunrise.
 */
function highLatPortion(
  rule: HighLatitudeRule,
  nightDuration: number,
  angle: number,
): number {
  switch (rule) {
    case "middleOfNight":
      return nightDuration / 2;
    case "oneSeventhOfNight":
      return nightDuration / 7;
    case "angleBased":
      return (nightDuration * angle) / 60;
  }
}

/**
 * Determine the effective high-latitude rule to use.
 *
 * For moonsighting method: auto-apply oneSeventhOfNight when latitude > 55°.
 * Otherwise use the user-specified rule or default to middleOfNight.
 */
function resolveHighLatRule(
  params: CalculationParams,
  methodConfig: MethodConfig,
  latitude: number,
): HighLatitudeRule {
  if (params.highLatitudeRule) return params.highLatitudeRule;
  if (
    methodConfig.defaultHighLatRule &&
    methodConfig.highLatThreshold &&
    Math.abs(latitude) > methodConfig.highLatThreshold
  ) {
    return methodConfig.defaultHighLatRule;
  }
  return "middleOfNight";
}

/**
 * Calculate prayer times for a date and location.
 *
 * @param coords - Geographic coordinates (latitude, longitude).
 * @param date - The date for calculation (local timezone is used).
 * @param params - Calculation parameters (method, madhab, high-lat rule, adjustments).
 * @returns Prayer times as Date objects.
 */
export function getPrayerTimes(
  coords: Coordinates,
  date: Date,
  params: CalculationParams,
): PrayerTimes {
  const { latitude, longitude } = coords;
  const method = getMethodParams(params.method);
  const madhab = params.madhab ?? "shafii";
  const adj = params.adjustments ?? {};

  const { declination, equationOfTime } = getSolarPosition(date);

  // Solar transit (Dhuhr) in local hours
  const transit =
    12 + -longitude / 15 - equationOfTime / 60 - date.getTimezoneOffset() / 60;

  // Hour angles (sunrise uses polar-safe clamping)
  const sunriseHA = safeSunriseHA(latitude, declination);
  const asrHA_ = asrHourAngle(latitude, declination, asrFactor(madhab));

  // Base times in local decimal hours
  const sunrise = transit - sunriseHA / 15;
  const sunset = transit + sunriseHA / 15;
  const nightDuration = 24 - (sunset - sunrise);
  const dhuhr = transit;
  const asr = isNaN(asrHA_) ? transit : transit + asrHA_ / 15;

  // Maghrib: usually at sunset, Tehran uses 4.5° angle below horizon
  let maghrib: number;
  if (method.maghribAngle) {
    const maghribHA = hourAngle(latitude, declination, method.maghribAngle);
    maghrib = isNaN(maghribHA) ? sunset : transit + maghribHA / 15;
  } else {
    maghrib = sunset;
  }

  // Fajr
  const fajrHA = hourAngle(latitude, declination, method.fajrAngle);
  let fajr: number;
  if (isNaN(fajrHA)) {
    const rule = resolveHighLatRule(params, method, latitude);
    const portion = highLatPortion(rule, nightDuration, method.fajrAngle);
    fajr = sunrise - portion;
  } else {
    fajr = transit - fajrHA / 15;
  }

  // Isha
  let isha: number;
  if (method.ishaMins) {
    // Fixed offset after Maghrib (e.g., Umm Al-Qura: 90 min)
    isha = maghrib + method.ishaMins / 60;
  } else {
    const ishaHA = hourAngle(latitude, declination, method.ishaAngle);
    if (isNaN(ishaHA)) {
      const rule = resolveHighLatRule(params, method, latitude);
      const portion = highLatPortion(rule, nightDuration, method.ishaAngle);
      isha = sunset + portion;
    } else {
      isha = transit + ishaHA / 15;
    }
  }

  // Apply per-prayer minute adjustments
  return {
    fajr: timeToDate(date, fajr + (adj.fajr ?? 0) / 60),
    sunrise: timeToDate(date, sunrise + (adj.sunrise ?? 0) / 60),
    dhuhr: timeToDate(date, dhuhr + (adj.dhuhr ?? 0) / 60),
    asr: timeToDate(date, asr + (adj.asr ?? 0) / 60),
    maghrib: timeToDate(date, maghrib + (adj.maghrib ?? 0) / 60),
    isha: timeToDate(date, isha + (adj.isha ?? 0) / 60),
  };
}

/**
 * Get the current prayer based on prayer times and the current moment.
 * Returns the most recent prayer that has started.
 */
export function getCurrentPrayer(times: PrayerTimes, now?: Date): Prayer {
  const t = now ?? new Date();
  for (let i = PRAYER_ORDER.length - 1; i >= 0; i--) {
    if (t >= times[PRAYER_ORDER[i]]) return PRAYER_ORDER[i];
  }
  // Before fajr — still in isha from the previous day
  return "isha";
}

/**
 * Get the next upcoming prayer after the given time.
 * If all prayers have passed, returns fajr (next day's first prayer).
 */
export function getNextPrayer(
  times: PrayerTimes,
  now?: Date,
): { prayer: Prayer; time: Date } {
  const t = now ?? new Date();
  for (const p of PRAYER_ORDER) {
    if (times[p] > t) return { prayer: p, time: times[p] };
  }
  // All prayers passed — next is fajr (tomorrow)
  return { prayer: "fajr", time: times.fajr };
}
