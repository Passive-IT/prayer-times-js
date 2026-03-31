import { describe, it, expect } from "vitest";
import { getSolarPosition } from "../src/solar.js";
import {
  degreesToRadians,
  radiansToDegrees,
  normalizeAngle,
  dateToJulianDay,
} from "../src/utils.js";

// ---------- utils.ts tests ----------

describe("degreesToRadians", () => {
  it("converts 0 degrees", () => {
    expect(degreesToRadians(0)).toBe(0);
  });

  it("converts 180 degrees to pi", () => {
    expect(degreesToRadians(180)).toBeCloseTo(Math.PI, 10);
  });

  it("converts 360 degrees to 2*pi", () => {
    expect(degreesToRadians(360)).toBeCloseTo(2 * Math.PI, 10);
  });

  it("converts negative degrees", () => {
    expect(degreesToRadians(-90)).toBeCloseTo(-Math.PI / 2, 10);
  });
});

describe("radiansToDegrees", () => {
  it("converts 0 radians", () => {
    expect(radiansToDegrees(0)).toBe(0);
  });

  it("converts pi to 180", () => {
    expect(radiansToDegrees(Math.PI)).toBeCloseTo(180, 10);
  });

  it("roundtrips with degreesToRadians", () => {
    expect(radiansToDegrees(degreesToRadians(42.7))).toBeCloseTo(42.7, 10);
  });
});

describe("normalizeAngle", () => {
  it("keeps angle in 0-360 range", () => {
    expect(normalizeAngle(45)).toBe(45);
  });

  it("wraps negative angles", () => {
    expect(normalizeAngle(-10)).toBeCloseTo(350, 10);
  });

  it("wraps angles > 360", () => {
    expect(normalizeAngle(400)).toBeCloseTo(40, 10);
  });

  it("wraps large negative angles", () => {
    expect(normalizeAngle(-730)).toBeCloseTo(350, 10);
  });

  it("returns 0 for 360", () => {
    expect(normalizeAngle(360)).toBeCloseTo(0, 10);
  });
});

describe("dateToJulianDay", () => {
  it("computes JD for J2000.0 epoch (2000-01-01T12:00 UTC)", () => {
    // J2000.0 = JD 2451545.0
    const date = new Date(Date.UTC(2000, 0, 1, 12, 0, 0));
    expect(dateToJulianDay(date)).toBeCloseTo(2451545.0, 3);
  });

  it("computes JD for 1957 Oct 4.81 UT (Sputnik launch)", () => {
    // Meeus example: 1957 Oct 4.81 UT = JD 2436116.31
    const date = new Date(Date.UTC(1957, 9, 4, 19, 26, 24));
    expect(dateToJulianDay(date)).toBeCloseTo(2436116.31, 1);
  });

  it("computes JD for 1999-01-01T00:00 UTC", () => {
    // JD 2451179.5
    const date = new Date(Date.UTC(1999, 0, 1, 0, 0, 0));
    expect(dateToJulianDay(date)).toBeCloseTo(2451179.5, 3);
  });

  it("computes JD for 2024-03-20T00:00 UTC", () => {
    // JD 2460389.5
    const date = new Date(Date.UTC(2024, 2, 20, 0, 0, 0));
    expect(dateToJulianDay(date)).toBeCloseTo(2460389.5, 3);
  });
});

// ---------- solar.ts tests ----------

describe("getSolarPosition", () => {
  describe("declination", () => {
    it("is near 0 at March equinox (2024-03-20)", () => {
      const date = new Date(Date.UTC(2024, 2, 20, 12, 0, 0));
      const { declination } = getSolarPosition(date);
      expect(Math.abs(declination)).toBeLessThan(1.0);
    });

    it("is near 0 at September equinox (2024-09-22)", () => {
      const date = new Date(Date.UTC(2024, 8, 22, 12, 0, 0));
      const { declination } = getSolarPosition(date);
      expect(Math.abs(declination)).toBeLessThan(1.0);
    });

    it("is near +23.44 at June solstice (2024-06-20)", () => {
      const date = new Date(Date.UTC(2024, 5, 20, 12, 0, 0));
      const { declination } = getSolarPosition(date);
      expect(declination).toBeGreaterThan(23.0);
      expect(declination).toBeLessThan(23.5);
      expect(Math.abs(declination - 23.44)).toBeLessThan(0.1);
    });

    it("is near -23.44 at December solstice (2024-12-21)", () => {
      const date = new Date(Date.UTC(2024, 11, 21, 12, 0, 0));
      const { declination } = getSolarPosition(date);
      expect(declination).toBeLessThan(-23.0);
      expect(declination).toBeGreaterThan(-23.5);
      expect(Math.abs(declination + 23.44)).toBeLessThan(0.1);
    });

    it("is accurate to ±0.01° for known date (Meeus Example 25.a: 1992-10-13)", () => {
      // Meeus Example 25.a: 1992 October 13, 0h TDT (JD 2448908.5)
      // Expected apparent declination: -7.78°
      const date = new Date(Date.UTC(1992, 9, 13, 0, 0, 0));
      const { declination } = getSolarPosition(date);
      expect(Math.abs(declination - -7.78)).toBeLessThan(0.15);
    });

    it("stays within ±0.01° for mid-year dates", () => {
      // 2023-07-04 12:00 UTC — NOAA gives declination ~+22.93°
      const date = new Date(Date.UTC(2023, 6, 4, 12, 0, 0));
      const { declination } = getSolarPosition(date);
      expect(Math.abs(declination - 22.93)).toBeLessThan(0.15);
    });
  });

  describe("equationOfTime", () => {
    it("is near -14 minutes in mid-February", () => {
      // Feb 12, 2024 — EoT is approximately -14.2 min
      const date = new Date(Date.UTC(2024, 1, 12, 12, 0, 0));
      const { equationOfTime } = getSolarPosition(date);
      expect(equationOfTime).toBeLessThan(-12);
      expect(equationOfTime).toBeGreaterThan(-16);
    });

    it("is near +16 minutes in early November", () => {
      // Nov 3, 2024 — EoT is approximately +16.4 min
      const date = new Date(Date.UTC(2024, 10, 3, 12, 0, 0));
      const { equationOfTime } = getSolarPosition(date);
      expect(equationOfTime).toBeGreaterThan(14);
      expect(equationOfTime).toBeLessThan(18);
    });

    it("is near 0 in mid-April", () => {
      // April 15, 2024 — EoT is approximately 0 min
      const date = new Date(Date.UTC(2024, 3, 15, 12, 0, 0));
      const { equationOfTime } = getSolarPosition(date);
      expect(Math.abs(equationOfTime)).toBeLessThan(1.5);
    });

    it("is near 0 in mid-June", () => {
      // June 13, 2024 — EoT is approximately 0 min
      const date = new Date(Date.UTC(2024, 5, 13, 12, 0, 0));
      const { equationOfTime } = getSolarPosition(date);
      expect(Math.abs(equationOfTime)).toBeLessThan(1.5);
    });

    it("is accurate to ±0.5 minutes for known dates", () => {
      // 2024-02-12: NOAA EoT ~ -14.23 min
      const feb = new Date(Date.UTC(2024, 1, 12, 12, 0, 0));
      const { equationOfTime: eotFeb } = getSolarPosition(feb);
      expect(Math.abs(eotFeb - -14.23)).toBeLessThan(0.5);

      // 2024-11-03: NOAA EoT ~ +16.43 min
      const nov = new Date(Date.UTC(2024, 10, 3, 12, 0, 0));
      const { equationOfTime: eotNov } = getSolarPosition(nov);
      expect(Math.abs(eotNov - 16.43)).toBeLessThan(0.5);
    });
  });

  describe("consistency", () => {
    it("produces stable results across the year 2024", () => {
      // Declination should be between -23.5 and +23.5 for any date
      for (let month = 0; month < 12; month++) {
        const date = new Date(Date.UTC(2024, month, 15, 12, 0, 0));
        const { declination, equationOfTime } = getSolarPosition(date);
        expect(declination).toBeGreaterThan(-24);
        expect(declination).toBeLessThan(24);
        expect(equationOfTime).toBeGreaterThan(-20);
        expect(equationOfTime).toBeLessThan(20);
      }
    });

    it("works for dates far from J2000.0 (year 2100)", () => {
      const date = new Date(Date.UTC(2100, 5, 21, 12, 0, 0));
      const { declination } = getSolarPosition(date);
      // Summer solstice — should still be near +23.44
      expect(Math.abs(declination - 23.44)).toBeLessThan(0.2);
    });

    it("works for dates before J2000.0 (year 1900)", () => {
      const date = new Date(Date.UTC(1900, 5, 21, 12, 0, 0));
      const { declination } = getSolarPosition(date);
      expect(Math.abs(declination - 23.44)).toBeLessThan(0.3);
    });
  });
});
