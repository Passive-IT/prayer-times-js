import { describe, it, expect } from "vitest";
import {
  getPrayerTimes,
  getCurrentPrayer,
  getNextPrayer,
} from "../src/prayers.js";
import { getQiblaDirection } from "../src/qibla.js";
import type {
  Coordinates,
  CalculationMethod,
  CalculationParams,
} from "../src/types.js";

// Helper: extract HH:MM from a Date in a fixed timezone offset.
// Since the library uses local timezone via getTimezoneOffset(),
// we work with the local time representation.
function toHHMM(d: Date): string {
  const h = d.getHours().toString().padStart(2, "0");
  const m = d.getMinutes().toString().padStart(2, "0");
  return `${h}:${m}`;
}

function minutesDiff(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 60000);
}

// ---- Reference cities ----
const MECCA: Coordinates = { latitude: 21.4225, longitude: 39.8262 };
const LONDON: Coordinates = { latitude: 51.5074, longitude: -0.1278 };
const NYC: Coordinates = { latitude: 40.7128, longitude: -74.006 };

// ---- Reference dates (using UTC noon to ensure same calendar day) ----
// We create dates at local midnight for testing
const EQUINOX = new Date(2024, 2, 20); // March 20, 2024
const SUMMER_SOLSTICE = new Date(2024, 5, 21); // June 21, 2024
const WINTER = new Date(2024, 0, 15); // January 15, 2024

const ALL_METHODS: CalculationMethod[] = [
  "mwl",
  "isna",
  "ummAlQura",
  "egyptian",
  "karachi",
  "tehran",
  "moonsighting",
];

describe("getPrayerTimes", () => {
  describe("basic ordering", () => {
    it("prayers are in chronological order for all methods in Mecca", () => {
      for (const method of ALL_METHODS) {
        const times = getPrayerTimes(MECCA, EQUINOX, { method });
        expect(times.fajr < times.sunrise).toBe(true);
        expect(times.sunrise < times.dhuhr).toBe(true);
        expect(times.dhuhr < times.asr).toBe(true);
        expect(times.asr < times.maghrib).toBe(true);
        expect(times.maghrib < times.isha).toBe(true);
      }
    });

    it("prayers are in chronological order for all methods in London", () => {
      for (const method of ALL_METHODS) {
        const times = getPrayerTimes(LONDON, EQUINOX, { method });
        expect(times.fajr < times.sunrise).toBe(true);
        expect(times.sunrise < times.dhuhr).toBe(true);
        expect(times.dhuhr < times.asr).toBe(true);
        expect(times.asr < times.maghrib).toBe(true);
        expect(times.maghrib < times.isha).toBe(true);
      }
    });

    it("prayers are in chronological order for all methods in NYC", () => {
      for (const method of ALL_METHODS) {
        const times = getPrayerTimes(NYC, WINTER, { method });
        expect(times.fajr < times.sunrise).toBe(true);
        expect(times.sunrise < times.dhuhr).toBe(true);
        expect(times.dhuhr < times.asr).toBe(true);
        expect(times.asr < times.maghrib).toBe(true);
        expect(times.maghrib < times.isha).toBe(true);
      }
    });
  });

  describe("Hanafi vs Shafii Asr", () => {
    it("Hanafi Asr is later than Shafii Asr for all cities", () => {
      const cities = [
        { coords: MECCA, date: EQUINOX },
        { coords: LONDON, date: EQUINOX },
        { coords: NYC, date: WINTER },
      ];

      for (const { coords, date } of cities) {
        const shafii = getPrayerTimes(coords, date, {
          method: "mwl",
          madhab: "shafii",
        });
        const hanafi = getPrayerTimes(coords, date, {
          method: "mwl",
          madhab: "hanafi",
        });
        expect(hanafi.asr.getTime()).toBeGreaterThan(shafii.asr.getTime());
      }
    });

    it("Hanafi Asr is 30-90 minutes after Shafii Asr", () => {
      const shafii = getPrayerTimes(MECCA, EQUINOX, {
        method: "mwl",
        madhab: "shafii",
      });
      const hanafi = getPrayerTimes(MECCA, EQUINOX, {
        method: "mwl",
        madhab: "hanafi",
      });
      const diff = minutesDiff(shafii.asr, hanafi.asr);
      expect(diff).toBeGreaterThan(20);
      expect(diff).toBeLessThan(120);
    });
  });

  describe("Tehran method Maghrib", () => {
    it("Tehran Maghrib is after sunset (later than MWL Maghrib)", () => {
      const tehran = getPrayerTimes(MECCA, EQUINOX, { method: "tehran" });
      const mwl = getPrayerTimes(MECCA, EQUINOX, { method: "mwl" });
      // Tehran Maghrib uses 4.5° angle, so it should be slightly after sunset
      expect(tehran.maghrib.getTime()).toBeGreaterThan(
        mwl.maghrib.getTime(),
      );
    });
  });

  describe("Umm Al-Qura Isha", () => {
    it("Isha is exactly 90 minutes after Maghrib", () => {
      const times = getPrayerTimes(MECCA, EQUINOX, { method: "ummAlQura" });
      const diff = minutesDiff(times.maghrib, times.isha);
      expect(diff).toBe(90);
    });
  });

  describe("per-prayer adjustments", () => {
    it("applies minute adjustments correctly", () => {
      const base = getPrayerTimes(MECCA, EQUINOX, { method: "mwl" });
      const adjusted = getPrayerTimes(MECCA, EQUINOX, {
        method: "mwl",
        adjustments: { fajr: 2, dhuhr: -3 },
      });
      expect(minutesDiff(base.fajr, adjusted.fajr)).toBe(2);
      expect(minutesDiff(adjusted.dhuhr, base.dhuhr)).toBe(3);
    });
  });

  describe("consistency across methods", () => {
    it("Dhuhr is the same across all methods (same solar transit)", () => {
      const times = ALL_METHODS.map((method) =>
        getPrayerTimes(MECCA, EQUINOX, { method }),
      );
      const baseDhuhr = times[0].dhuhr.getTime();
      for (const t of times) {
        expect(Math.abs(t.dhuhr.getTime() - baseDhuhr)).toBeLessThan(
          2 * 60000,
        );
      }
    });

    it("Sunrise is the same across all methods", () => {
      const times = ALL_METHODS.map((method) =>
        getPrayerTimes(MECCA, EQUINOX, { method }),
      );
      const baseSunrise = times[0].sunrise.getTime();
      for (const t of times) {
        expect(Math.abs(t.sunrise.getTime() - baseSunrise)).toBeLessThan(
          2 * 60000,
        );
      }
    });
  });

  describe("ISNA Fajr is later than MWL Fajr (smaller angle)", () => {
    it("for Mecca on equinox", () => {
      const isna = getPrayerTimes(MECCA, EQUINOX, { method: "isna" });
      const mwl = getPrayerTimes(MECCA, EQUINOX, { method: "mwl" });
      // ISNA fajr angle 15° < MWL 18°, so ISNA Fajr is later (closer to sunrise)
      expect(isna.fajr.getTime()).toBeGreaterThan(mwl.fajr.getTime());
    });
  });

  describe("Egyptian Fajr is earliest (largest angle 19.5°)", () => {
    it("for NYC in winter", () => {
      const egyptian = getPrayerTimes(NYC, WINTER, { method: "egyptian" });
      const mwl = getPrayerTimes(NYC, WINTER, { method: "mwl" });
      const isna = getPrayerTimes(NYC, WINTER, { method: "isna" });
      expect(egyptian.fajr.getTime()).toBeLessThan(mwl.fajr.getTime());
      expect(egyptian.fajr.getTime()).toBeLessThan(isna.fajr.getTime());
    });
  });
});

describe("getCurrentPrayer", () => {
  it("returns isha before fajr", () => {
    const times = getPrayerTimes(MECCA, EQUINOX, { method: "mwl" });
    const beforeFajr = new Date(times.fajr.getTime() - 60000);
    expect(getCurrentPrayer(times, beforeFajr)).toBe("isha");
  });

  it("returns fajr after fajr and before sunrise", () => {
    const times = getPrayerTimes(MECCA, EQUINOX, { method: "mwl" });
    const afterFajr = new Date(times.fajr.getTime() + 60000);
    expect(getCurrentPrayer(times, afterFajr)).toBe("fajr");
  });

  it("returns dhuhr after dhuhr and before asr", () => {
    const times = getPrayerTimes(MECCA, EQUINOX, { method: "mwl" });
    const afterDhuhr = new Date(times.dhuhr.getTime() + 60000);
    expect(getCurrentPrayer(times, afterDhuhr)).toBe("dhuhr");
  });

  it("returns isha after isha", () => {
    const times = getPrayerTimes(MECCA, EQUINOX, { method: "mwl" });
    const afterIsha = new Date(times.isha.getTime() + 60000);
    expect(getCurrentPrayer(times, afterIsha)).toBe("isha");
  });
});

describe("getNextPrayer", () => {
  it("returns fajr when before fajr", () => {
    const times = getPrayerTimes(MECCA, EQUINOX, { method: "mwl" });
    const beforeFajr = new Date(times.fajr.getTime() - 60000);
    const next = getNextPrayer(times, beforeFajr);
    expect(next.prayer).toBe("fajr");
    expect(next.time).toEqual(times.fajr);
  });

  it("returns sunrise after fajr", () => {
    const times = getPrayerTimes(MECCA, EQUINOX, { method: "mwl" });
    const afterFajr = new Date(times.fajr.getTime() + 60000);
    const next = getNextPrayer(times, afterFajr);
    expect(next.prayer).toBe("sunrise");
  });

  it("returns fajr (wrap) after isha", () => {
    const times = getPrayerTimes(MECCA, EQUINOX, { method: "mwl" });
    const afterIsha = new Date(times.isha.getTime() + 60000);
    const next = getNextPrayer(times, afterIsha);
    expect(next.prayer).toBe("fajr");
  });
});

describe("getQiblaDirection", () => {
  it("London to Mecca is ~119°", () => {
    const bearing = getQiblaDirection(LONDON);
    expect(bearing).toBeGreaterThan(115);
    expect(bearing).toBeLessThan(125);
  });

  it("NYC to Mecca is ~58°", () => {
    const bearing = getQiblaDirection(NYC);
    expect(bearing).toBeGreaterThan(55);
    expect(bearing).toBeLessThan(65);
  });

  it("Mecca to Mecca is near 0 or 360 (degenerate)", () => {
    const bearing = getQiblaDirection(MECCA);
    // At the Kaaba itself, bearing is undefined/near-zero
    expect(bearing).toBeLessThan(1);
  });

  it("Tokyo to Mecca is ~293° (west-northwest)", () => {
    const bearing = getQiblaDirection({
      latitude: 35.6762,
      longitude: 139.6503,
    });
    expect(bearing).toBeGreaterThan(288);
    expect(bearing).toBeLessThan(298);
  });
});
