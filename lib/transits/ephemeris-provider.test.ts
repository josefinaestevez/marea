import { Body } from "astronomy-engine";
import { describe, expect, it } from "vitest";
import { computeNatalChart } from "@/lib/natal/chart";
import {
  buildBirthDate,
  findAspect,
  getAngularDifference,
  getEclipticLongitude,
  getTransits,
} from "./ephemeris-provider";

describe("getAngularDifference", () => {
  it("returns the shortest arc between two longitudes", () => {
    expect(getAngularDifference(10, 70)).toBe(60);
    expect(getAngularDifference(350, 10)).toBe(20);
    expect(getAngularDifference(0, 180)).toBe(180);
  });

  it("is symmetric", () => {
    expect(getAngularDifference(300, 30)).toBe(getAngularDifference(30, 300));
  });
});

describe("findAspect", () => {
  it("detects a conjunction across the 0° Aries boundary", () => {
    expect(findAspect(359, 1)).toEqual({ type: "conjunction", orb: 2 });
  });

  it("detects aspects within orb and reports the orb", () => {
    expect(findAspect(0, 93)).toEqual({ type: "square", orb: 3 });
    expect(findAspect(10, 247)).toEqual({ type: "trine", orb: 3 });
    expect(findAspect(0, 182.5)).toEqual({ type: "opposition", orb: 2.5 });
  });

  it("leaves out aspects wider than 3°", () => {
    expect(findAspect(0, 94)).toBeNull();
    expect(findAspect(10, 245)).toBeNull();
  });

  it("uses the tighter sextile orb", () => {
    expect(findAspect(0, 62)).toEqual({ type: "sextile", orb: 2 });
    expect(findAspect(0, 63)).toBeNull();
  });

  it("gives Uranus, Neptune and Pluto 2° at most", () => {
    expect(findAspect(0, 92, "Neptune")).toEqual({ type: "square", orb: 2 });
    expect(findAspect(0, 92.5, "Neptune")).toBeNull();
    expect(findAspect(0, 92.5, "Saturn")).toEqual({ type: "square", orb: 2.5 });
  });

  it("returns null when no aspect is in orb", () => {
    expect(findAspect(0, 40)).toBeNull();
  });
});

describe("buildBirthDate", () => {
  const base = { birthDate: "1990-06-15", birthPlace: "Somewhere" };

  it("defaults to local noon at the birthplace without a birth time", () => {
    const date = buildBirthDate({ ...base, timezone: "America/New_York" });
    expect(date.toISOString()).toBe("1990-06-15T16:00:00.000Z");
  });

  it("defaults to noon UTC without a birth time or timezone", () => {
    expect(buildBirthDate(base).toISOString()).toBe("1990-06-15T12:00:00.000Z");
  });

  it("converts the birth time using the birthplace timezone", () => {
    const date = buildBirthDate({ ...base, birthTime: "14:30", timezone: "Asia/Kolkata" });
    expect(date.toISOString()).toBe("1990-06-15T09:00:00.000Z");
  });

  it("applies the daylight saving offset in effect at birth", () => {
    const date = buildBirthDate({ ...base, birthTime: "08:00", timezone: "America/St_Johns" });
    expect(date.toISOString()).toBe("1990-06-15T10:30:00.000Z");
  });
});

describe("getEclipticLongitude", () => {
  it("places the Sun at 0° at the March 2024 equinox", () => {
    const longitude = getEclipticLongitude(Body.Sun, new Date("2024-03-20T03:06:00Z"));
    const distanceFromZero = Math.min(longitude, 360 - longitude);
    expect(distanceFromZero).toBeLessThan(0.1);
  });

  it("places the Sun at 90° at the June 2024 solstice", () => {
    const longitude = getEclipticLongitude(Body.Sun, new Date("2024-06-20T20:51:00Z"));
    expect(longitude).toBeCloseTo(90, 1);
  });
});

describe("getTransits: the birth houses (#290)", () => {
  const today = new Date("2026-12-14T12:00:00Z");
  const timed = {
    birthDate: "1990-06-15",
    birthTime: "14:30",
    birthPlace: "Buenos Aires, Argentina",
    lat: -34.6,
    lon: -58.38,
    timezone: "America/Argentina/Buenos_Aires",
  };

  it("sends the birth chart's houses in every system with a birth time and place", async () => {
    const result = await getTransits(timed, today);
    const chart = computeNatalChart(timed);
    expect(result.natalHouses).toEqual(chart.houses);
    expect(Object.keys(result.natalHouses ?? {})).toHaveLength(6);
  });

  it("sends none without a birth time or without a place", async () => {
    expect((await getTransits({ ...timed, birthTime: undefined }, today)).natalHouses).toBeUndefined();
    expect(
      (await getTransits({ ...timed, lat: undefined, lon: undefined, timezone: undefined }, today)).natalHouses
    ).toBeUndefined();
  });

  it("sends the birth angles with the houses, for the transit wheel", async () => {
    const result = await getTransits(timed, today);
    expect(result.natalAngles).toEqual(computeNatalChart(timed).angles);
    expect((await getTransits({ ...timed, birthTime: undefined }, today)).natalAngles).toBeUndefined();
  });
});

describe("getTransits: retrograde planets, for the transit wheel (#290)", () => {
  it("marks each natal and current planet retrograde as the birth chart does", async () => {
    const birth = { birthDate: "1990-06-15", birthTime: "14:30", birthPlace: "Buenos Aires", timezone: "UTC" };
    // Mercury was retrograde on 2024-04-10 and direct on 2024-05-10 (chart.test.ts).
    const during = await getTransits(birth, new Date("2024-04-10T00:00:00Z"));
    const after = await getTransits(birth, new Date("2024-05-10T00:00:00Z"));
    const mercury = (positions: typeof during.currentPositions) => positions.find((p) => p.planet === "Mercury");
    expect(mercury(during.currentPositions)?.retrograde).toBe(true);
    expect(mercury(after.currentPositions)?.retrograde).toBe(false);
    expect(during.currentPositions.find((p) => p.planet === "Sun")?.retrograde).toBe(false);

    const chart = computeNatalChart(birth);
    for (const natal of during.natalPositions) {
      expect(natal.retrograde).toBe(chart.planets.find((p) => p.planet === natal.planet)?.retrograde);
    }
  });
});
