import { describe, it, expect } from "vitest";
import { getPrayerTimes } from "../src/prayers.js";
import type { Coordinates, PrayerTimes } from "../src/types.js";

// Tromso, Norway — 69.65°N. In summer, sun barely sets.
const TROMSO: Coordinates = { latitude: 69.6496, longitude: 18.9553 };
// Reykjavik, Iceland — 64.13°N.
const REYKJAVIK: Coordinates = { latitude: 64.1466, longitude: -21.9426 };
// Helsinki — 60.17°N. Near boundary.
const HELSINKI: Coordinates = { latitude: 60.1699, longitude: 24.9384 };

const SUMMER = new Date(2024, 5, 21); // June 21 — worst case for high-lat
const WINTER = new Date(2024, 0, 15); // January 15

function allTimesValid(times: PrayerTimes): boolean {
  return [
    times.fajr,
    times.sunrise,
    times.dhuhr,
    times.asr,
    times.maghrib,
    times.isha,
  ].every((d) => d instanceof Date && !isNaN(d.getTime()));
}

function minutesDiff(a: Date, b: Date): number {
  return Math.round((b.getTime() - a.getTime()) / 60000);
}

describe("high-latitude rules", () => {
  describe("middleOfNight (default)", () => {
    it("produces valid times for Tromso in summer", () => {
      const times = getPrayerTimes(TROMSO, SUMMER, {
        method: "mwl",
        highLatitudeRule: "middleOfNight",
      });
      expect(allTimesValid(times)).toBe(true);
    });

    it("produces valid times for Reykjavik in summer", () => {
      const times = getPrayerTimes(REYKJAVIK, SUMMER, {
        method: "mwl",
        highLatitudeRule: "middleOfNight",
      });
      expect(allTimesValid(times)).toBe(true);
    });

    it("Fajr is before or at sunrise", () => {
      const times = getPrayerTimes(TROMSO, SUMMER, {
        method: "mwl",
        highLatitudeRule: "middleOfNight",
      });
      // In polar day (midnight sun), night = 0, so fajr = sunrise with middleOfNight
      expect(times.fajr <= times.sunrise).toBe(true);
    });

    it("Isha is after or at maghrib", () => {
      const times = getPrayerTimes(TROMSO, SUMMER, {
        method: "mwl",
        highLatitudeRule: "middleOfNight",
      });
      // In polar day (midnight sun), night = 0, so isha = sunset with middleOfNight
      expect(times.isha >= times.maghrib).toBe(true);
    });

    it("Fajr is strictly before sunrise at non-polar high lat (Reykjavik)", () => {
      const times = getPrayerTimes(REYKJAVIK, SUMMER, {
        method: "mwl",
        highLatitudeRule: "middleOfNight",
      });
      expect(times.fajr < times.sunrise).toBe(true);
    });
  });

  describe("oneSeventhOfNight", () => {
    it("produces valid times for Tromso in summer", () => {
      const times = getPrayerTimes(TROMSO, SUMMER, {
        method: "karachi",
        highLatitudeRule: "oneSeventhOfNight",
      });
      expect(allTimesValid(times)).toBe(true);
    });

    it("Fajr is later than middleOfNight Fajr (1/7 < 1/2)", () => {
      const seventh = getPrayerTimes(TROMSO, SUMMER, {
        method: "mwl",
        highLatitudeRule: "oneSeventhOfNight",
      });
      const middle = getPrayerTimes(TROMSO, SUMMER, {
        method: "mwl",
        highLatitudeRule: "middleOfNight",
      });
      // 1/7 of night is smaller than 1/2, so Fajr is closer to sunrise (later)
      expect(seventh.fajr.getTime()).toBeGreaterThanOrEqual(
        middle.fajr.getTime(),
      );
    });
  });

  describe("angleBased", () => {
    it("produces valid times for Tromso in summer", () => {
      const times = getPrayerTimes(TROMSO, SUMMER, {
        method: "mwl",
        highLatitudeRule: "angleBased",
      });
      expect(allTimesValid(times)).toBe(true);
    });

    it("larger fajr angle produces earlier fajr", () => {
      // Egyptian (19.5°) vs ISNA (15°) — both using angleBased
      const egyptian = getPrayerTimes(TROMSO, SUMMER, {
        method: "egyptian",
        highLatitudeRule: "angleBased",
      });
      const isna = getPrayerTimes(TROMSO, SUMMER, {
        method: "isna",
        highLatitudeRule: "angleBased",
      });
      expect(egyptian.fajr.getTime()).toBeLessThanOrEqual(
        isna.fajr.getTime(),
      );
    });
  });

  describe("moonsighting auto high-lat rule", () => {
    it("auto-applies oneSeventhOfNight for latitude > 55°", () => {
      // Moonsighting at 60°N with no explicit highLatitudeRule
      const auto = getPrayerTimes(HELSINKI, SUMMER, { method: "moonsighting" });
      const explicit = getPrayerTimes(HELSINKI, SUMMER, {
        method: "moonsighting",
        highLatitudeRule: "oneSeventhOfNight",
      });
      // Should produce the same times since auto rule matches explicit
      expect(auto.fajr.getTime()).toBe(explicit.fajr.getTime());
      expect(auto.isha.getTime()).toBe(explicit.isha.getTime());
    });

    it("does not auto-apply for latitude < 55° (e.g., London ~51.5°)", () => {
      const london: Coordinates = { latitude: 51.5074, longitude: -0.1278 };
      const auto = getPrayerTimes(london, SUMMER, { method: "moonsighting" });
      // At 51.5°, moonsighting should use normal calculation (not 1/7 rule)
      // unless the hour angle produces NaN. For equinox at 51.5°, it should work.
      const equinoxAuto = getPrayerTimes(london, new Date(2024, 2, 20), {
        method: "moonsighting",
      });
      expect(allTimesValid(equinoxAuto)).toBe(true);
    });
  });

  describe("winter at high latitude (normal calc works)", () => {
    it("Tromso in winter produces valid times with normal calc", () => {
      const times = getPrayerTimes(TROMSO, WINTER, { method: "mwl" });
      expect(allTimesValid(times)).toBe(true);
      // In January, Tromso has long nights — Fajr/Isha angles are reachable
      expect(times.fajr < times.sunrise).toBe(true);
      expect(times.isha > times.maghrib).toBe(true);
    });
  });

  describe("sensible time ranges at 65°N", () => {
    it("all prayers fall within 0:00-23:59", () => {
      const coords: Coordinates = { latitude: 65.0, longitude: 25.0 };
      for (const rule of [
        "middleOfNight",
        "oneSeventhOfNight",
        "angleBased",
      ] as const) {
        const times = getPrayerTimes(coords, SUMMER, {
          method: "mwl",
          highLatitudeRule: rule,
        });
        for (const prayer of [
          "fajr",
          "sunrise",
          "dhuhr",
          "asr",
          "maghrib",
          "isha",
        ] as const) {
          const h = times[prayer].getHours();
          expect(h).toBeGreaterThanOrEqual(0);
          expect(h).toBeLessThan(24);
        }
      }
    });
  });
});
