/**
 * Calculation method presets for Islamic prayer times.
 *
 * Each method defines the angles/offsets used by a specific Islamic authority.
 */

import type { CalculationMethod, HighLatitudeRule } from "./types.js";

/** Configuration parameters for a calculation method. */
export interface MethodConfig {
  /** Fajr sun angle below horizon (degrees). */
  fajrAngle: number;
  /** Isha sun angle below horizon (degrees). 0 if using fixed minutes. */
  ishaAngle: number;
  /** Fixed minutes after Maghrib for Isha (e.g., Umm Al-Qura: 90). */
  ishaMins?: number;
  /** Maghrib sun angle below horizon (degrees). Undefined = sunset (0.833°). */
  maghribAngle?: number;
  /** Default high-latitude rule for this method. */
  defaultHighLatRule?: HighLatitudeRule;
  /** Latitude threshold above which defaultHighLatRule auto-applies. */
  highLatThreshold?: number;
}

const METHOD_CONFIGS: Record<CalculationMethod, MethodConfig> = {
  mwl: {
    fajrAngle: 18,
    ishaAngle: 17,
  },
  isna: {
    fajrAngle: 15,
    ishaAngle: 15,
  },
  ummAlQura: {
    fajrAngle: 18.5,
    ishaAngle: 0,
    ishaMins: 90,
  },
  egyptian: {
    fajrAngle: 19.5,
    ishaAngle: 17.5,
  },
  karachi: {
    fajrAngle: 18,
    ishaAngle: 18,
  },
  tehran: {
    fajrAngle: 17.7,
    ishaAngle: 14,
    maghribAngle: 4.5,
  },
  moonsighting: {
    fajrAngle: 18,
    ishaAngle: 18,
    defaultHighLatRule: "oneSeventhOfNight",
    highLatThreshold: 55,
  },
};

/** Get the calculation parameters for a given method. */
export function getMethodParams(method: CalculationMethod): MethodConfig {
  return METHOD_CONFIGS[method];
}

/** Human-readable display names for each method. */
export const METHOD_NAMES: Record<CalculationMethod, string> = {
  mwl: "Muslim World League",
  isna: "Islamic Society of North America",
  ummAlQura: "Umm Al-Qura, Makkah",
  egyptian: "Egyptian General Authority",
  karachi: "University of Islamic Sciences, Karachi",
  tehran: "Institute of Geophysics, Tehran",
  moonsighting: "Moonsighting Committee Worldwide",
};
