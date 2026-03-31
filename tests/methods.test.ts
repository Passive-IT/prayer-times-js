import { describe, it, expect } from "vitest";
import { getMethodParams, METHOD_NAMES } from "../src/methods.js";
import type { CalculationMethod } from "../src/types.js";

const ALL_METHODS: CalculationMethod[] = [
  "mwl",
  "isna",
  "ummAlQura",
  "egyptian",
  "karachi",
  "tehran",
  "moonsighting",
];

describe("getMethodParams", () => {
  it("returns config for all 7 methods", () => {
    for (const m of ALL_METHODS) {
      const config = getMethodParams(m);
      expect(config).toBeDefined();
      expect(config.fajrAngle).toBeGreaterThan(0);
    }
  });

  it("MWL has fajr 18° and isha 17°", () => {
    const c = getMethodParams("mwl");
    expect(c.fajrAngle).toBe(18);
    expect(c.ishaAngle).toBe(17);
    expect(c.ishaMins).toBeUndefined();
  });

  it("ISNA has fajr 15° and isha 15°", () => {
    const c = getMethodParams("isna");
    expect(c.fajrAngle).toBe(15);
    expect(c.ishaAngle).toBe(15);
  });

  it("Umm Al-Qura has fajr 18.5° and isha 90 min offset", () => {
    const c = getMethodParams("ummAlQura");
    expect(c.fajrAngle).toBe(18.5);
    expect(c.ishaMins).toBe(90);
    expect(c.ishaAngle).toBe(0);
  });

  it("Egyptian has fajr 19.5° and isha 17.5°", () => {
    const c = getMethodParams("egyptian");
    expect(c.fajrAngle).toBe(19.5);
    expect(c.ishaAngle).toBe(17.5);
  });

  it("Karachi has fajr 18° and isha 18°", () => {
    const c = getMethodParams("karachi");
    expect(c.fajrAngle).toBe(18);
    expect(c.ishaAngle).toBe(18);
  });

  it("Tehran has fajr 17.7°, isha 14°, and maghrib angle 4.5°", () => {
    const c = getMethodParams("tehran");
    expect(c.fajrAngle).toBe(17.7);
    expect(c.ishaAngle).toBe(14);
    expect(c.maghribAngle).toBe(4.5);
  });

  it("Moonsighting has fajr 18°, isha 18°, and auto high-lat rule", () => {
    const c = getMethodParams("moonsighting");
    expect(c.fajrAngle).toBe(18);
    expect(c.ishaAngle).toBe(18);
    expect(c.defaultHighLatRule).toBe("oneSeventhOfNight");
    expect(c.highLatThreshold).toBe(55);
  });
});

describe("METHOD_NAMES", () => {
  it("has display names for all 7 methods", () => {
    for (const m of ALL_METHODS) {
      expect(METHOD_NAMES[m]).toBeDefined();
      expect(typeof METHOD_NAMES[m]).toBe("string");
      expect(METHOD_NAMES[m].length).toBeGreaterThan(0);
    }
  });
});
