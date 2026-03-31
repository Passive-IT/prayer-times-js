/** Geographic coordinates (WGS84). */
export interface Coordinates {
  /** Latitude in degrees (-90 to 90). */
  latitude: number;
  /** Longitude in degrees (-180 to 180). */
  longitude: number;
}

/** Computed prayer times for a single day. */
export interface PrayerTimes {
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
}

/** Individual prayer names. */
export type Prayer = "fajr" | "sunrise" | "dhuhr" | "asr" | "maghrib" | "isha";

/** Supported calculation method identifiers. */
export type CalculationMethod =
  | "mwl"
  | "isna"
  | "ummAlQura"
  | "egyptian"
  | "karachi"
  | "tehran"
  | "moonsighting";

/** Juristic school for Asr calculation. */
export type Madhab = "shafii" | "hanafi";

/** High-latitude adjustment strategies. */
export type HighLatitudeRule =
  | "middleOfNight"
  | "oneSeventhOfNight"
  | "angleBased";

/** Parameters for prayer time calculation. */
export interface CalculationParams {
  method: CalculationMethod;
  madhab?: Madhab;
  highLatitudeRule?: HighLatitudeRule;
  /** Per-prayer minute adjustments. */
  adjustments?: Partial<Record<Prayer, number>>;
}
