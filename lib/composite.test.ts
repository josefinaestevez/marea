import { describe, expect, it } from "vitest";
import { compositeAspects, compositeChart, nearMidpoint } from "./composite";
import { computeNatalChart } from "./natal/chart";
import { forwardArc, houseOf } from "./natal/angles";
import { chartView, HOUSE_SYSTEM_IDS } from "./natal/view";
import type { BirthData, ChartSettings, ChartView, NatalPlanet, Planet } from "@/types";

const settings: ChartSettings = { houseSystem: "placidus", nodeType: "true" };

const timedA: BirthData = {
  birthDate: "1985-07-09",
  birthPlace: "Buenos Aires",
  birthTime: "15:20",
  lat: -34.6037,
  lon: -58.3816,
  timezone: "America/Argentina/Buenos_Aires",
};
const timedB: BirthData = {
  birthDate: "1990-03-25",
  birthTime: "03:30",
  birthPlace: "Berlin",
  lat: 52.52,
  lon: 13.405,
  timezone: "Europe/Berlin",
};
const untimed: BirthData = {
  birthDate: "1990-06-15",
  birthPlace: "Paris",
  lat: 48.8566,
  lon: 2.3522,
  timezone: "Europe/Paris",
};

const view = (data: BirthData, chartSettings = settings) => chartView(computeNatalChart(data), chartSettings);

/** The angle between two longitudes, 0–180. */
const separation = (x: number, y: number) => Math.min(forwardArc(x, y), forwardArc(y, x));

/** A planet at a longitude, for hand-built charts. */
const at = (planet: Planet, longitude: number): NatalPlanet => ({
  planet,
  longitude,
  sign: "Aries",
  degreeInSign: longitude % 30,
  retrograde: false,
});

describe("nearMidpoint", () => {
  it("takes the midpoint on the shorter arc", () => {
    expect(nearMidpoint(10, 50)).toBe(30);
    expect(nearMidpoint(50, 10)).toBe(30);
    expect(nearMidpoint(100, 260)).toBe(180);
  });

  it("wraps across 0° Aries", () => {
    expect(nearMidpoint(350, 10)).toBe(0);
    expect(nearMidpoint(10, 350)).toBe(0);
    expect(nearMidpoint(340, 20)).toBe(0);
    expect(nearMidpoint(355, 15)).toBe(5);
    expect(nearMidpoint(345, 5)).toBe(355);
    expect(nearMidpoint(5, 345)).toBe(355);
  });

  it("picks the midpoint with the lower longitude at exactly 180° apart, whichever comes first", () => {
    expect(nearMidpoint(10, 190)).toBe(100);
    expect(nearMidpoint(190, 10)).toBe(100);
    expect(nearMidpoint(100, 280)).toBe(10);
    expect(nearMidpoint(280, 100)).toBe(10);
    expect(nearMidpoint(0, 180)).toBe(90);
    expect(nearMidpoint(180, 0)).toBe(90);
    // Within float noise of opposite, across 0° Aries, both orders still agree.
    expect(nearMidpoint(270 - 1e-11, 90)).toBe(nearMidpoint(90, 270 - 1e-11));
    expect(nearMidpoint(90, 270 - 1e-11)).toBe(0);
  });

  it("is the same with the two charts swapped", () => {
    for (let x = 0; x < 360; x += 17.3) {
      for (let y = 0; y < 360; y += 23.9) expect(nearMidpoint(x, y)).toBeCloseTo(nearMidpoint(y, x), 9);
    }
  });
});

describe("compositeAspects", () => {
  it("finds aspects with the birth chart orbs, tightest first", () => {
    const aspects = compositeAspects([at("Sun", 0), at("Moon", 99), at("Mars", 200), at("Venus", 292)]);
    expect(aspects.map(({ id, aspect }) => [id, aspect.orb])).toEqual([
      ["Mars-square-Venus", 2],
      ["Sun-square-Moon", 9],
    ]);
  });

  it("leaves out pairs beyond the orb: 9° is within a Sun square, not a square between other planets", () => {
    expect(compositeAspects([at("Mars", 0), at("Venus", 99)])).toEqual([]);
  });
});

describe("compositeChart", () => {
  it("puts each planet at the midpoint of its two positions, with no retrograde", () => {
    const a = view(timedA);
    const b = view(timedB);
    const composite = compositeChart(a, b);
    expect(composite.planets.map(({ planet }) => planet)).toEqual(a.planets.map(({ planet }) => planet));
    for (const planet of composite.planets) {
      const inA = a.planets.find((p) => p.planet === planet.planet)!.longitude;
      const inB = b.planets.find((p) => p.planet === planet.planet)!.longitude;
      expect(planet.longitude).toBeCloseTo(nearMidpoint(inA, inB), 9);
      expect(separation(planet.longitude, inA)).toBeCloseTo(separation(planet.longitude, inB), 9);
      expect(planet.retrograde).toBe(false);
      expect(planet.degreeInSign).toBeGreaterThanOrEqual(0);
      expect(planet.degreeInSign).toBeLessThan(30);
    }
    expect(composite.aspects).toEqual(compositeAspects(composite.planets));
  });

  it("doesn't change when the two charts are swapped", () => {
    const ab = compositeChart(view(timedA), view(timedB));
    const ba = compositeChart(view(timedB), view(timedA));
    ba.planets.forEach((planet, i) => {
      expect(planet.longitude).toBeCloseTo(ab.planets[i].longitude, 9);
      expect(planet.house).toBe(ab.planets[i].house);
    });
    ba.houses!.cusps.forEach((cusp, i) => expect(cusp).toBeCloseTo(ab.houses!.cusps[i], 9));
    expect(ba.angles!.ascendant).toBeCloseTo(ab.angles!.ascendant, 9);
    expect(ba.aspects.map(({ id }) => id)).toEqual(ab.aspects.map(({ id }) => id));
  });

  it("has houses and angles only when both charts have a birth time", () => {
    const both = compositeChart(view(timedA), view(timedB));
    expect(both.houses?.cusps).toHaveLength(12);
    expect(both.angles).toBeDefined();
    expect(both.birthTimeKnown).toBe(true);
    for (const planet of both.planets) expect(planet.house).toBe(houseOf(planet.longitude, both.houses!.cusps));

    for (const composite of [
      compositeChart(view(timedA), view(untimed)),
      compositeChart(view(untimed), view(timedB)),
    ]) {
      expect(composite.houses).toBeUndefined();
      expect(composite.angles).toBeUndefined();
      expect(composite.birthTimeKnown).toBe(false);
      for (const planet of composite.planets) expect(planet.house).toBeUndefined();
      expect(composite.nodes.north.house).toBeUndefined();
    }
  });

  it("takes the angles and quadrant cusps from the midpoints of the two charts'", () => {
    const a = view(timedA);
    const b = view(timedB);
    const { angles, houses } = compositeChart(a, b);
    expect(houses?.system).toBe("placidus");
    expect(angles!.midheaven).toBeCloseTo(nearMidpoint(a.angles!.midheaven, b.angles!.midheaven), 9);
    expect(angles!.ascendant).toBeCloseTo(nearMidpoint(a.angles!.ascendant, b.angles!.ascendant), 9);
    houses!.cusps.forEach((cusp, i) => {
      expect(cusp).toBeCloseTo(nearMidpoint(a.houses!.cusps[i], b.houses!.cusps[i]), 9);
    });
    // In Placidus the 1st and 10th cusps are the Ascendant and Midheaven.
    expect(houses!.cusps[0]).toBeCloseTo(angles!.ascendant, 9);
    expect(houses!.cusps[9]).toBeCloseTo(angles!.midheaven, 9);
  });

  it.each(HOUSE_SYSTEM_IDS)("keeps the twelve %s cusps in zodiacal order", (houseSystem) => {
    const chartSettings = { ...settings, houseSystem };
    const { houses } = compositeChart(view(timedA, chartSettings), view(timedB, chartSettings));
    expect(houses?.requested).toBe(houseSystem);
    const arcs = houses!.cusps.map((cusp, i) => forwardArc(cusp, houses!.cusps[(i + 1) % 12]));
    expect(arcs.reduce((sum, arc) => sum + arc, 0)).toBeCloseTo(360, 6);
  });

  it("counts Whole Sign and Equal houses from the composite Ascendant", () => {
    const whole = compositeChart(
      view(timedA, { ...settings, houseSystem: "whole-sign" }),
      view(timedB, { ...settings, houseSystem: "whole-sign" })
    );
    expect(whole.houses!.cusps[0]).toBe(Math.floor(whole.angles!.ascendant / 30) * 30);
    const equal = compositeChart(
      view(timedA, { ...settings, houseSystem: "equal" }),
      view(timedB, { ...settings, houseSystem: "equal" })
    );
    expect(equal.houses!.cusps[0]).toBeCloseTo(equal.angles!.ascendant, 9);
    expect(forwardArc(equal.houses!.cusps[0], equal.houses!.cusps[1])).toBeCloseTo(30, 9);
  });

  it("keeps the cusps in order where the near midpoints of the matching cusps would not", () => {
    // Midheavens 0° and 170° (near midpoint 85°); the 11th cusps 30° and 220° are 170° apart forwards but
    // their near midpoint, 305°, would fall behind the Midheaven: the other midpoint, 125°, is used.
    const chart = (midheaven: number, offsets: number[]): ChartView => {
      // offsets: each cusp's arc from the Midheaven, from the 10th cusp round to the 9th.
      const cusps: number[] = [];
      offsets.forEach((offset, k) => (cusps[(9 + k) % 12] = (midheaven + offset) % 360));
      return {
        ...settings,
        planets: [at("Sun", midheaven)],
        aspects: [],
        nodes: {
          north: { node: "North Node", longitude: 0 },
          south: { node: "South Node", longitude: 180 },
          contacts: [],
        },
        angles: { midheaven, ascendant: cusps[0] },
        houses: { requested: "porphyry", system: "porphyry", fallback: false, cusps },
        birthTimeKnown: true,
      };
    };
    const even = Array.from({ length: 12 }, (_, k) => 30 * k);
    const uneven = [0, 50, 100, 120, 150, 170, 180, 230, 280, 300, 330, 350];
    const { houses, angles } = compositeChart(chart(0, even), chart(170, uneven));
    expect(nearMidpoint(30, 220)).toBe(305);
    expect(houses!.cusps[10]).toBeCloseTo(125, 9);
    expect(angles!.midheaven).toBeCloseTo(85, 9);
    const arcs = houses!.cusps.map((cusp, i) => forwardArc(cusp, houses!.cusps[(i + 1) % 12]));
    expect(arcs.reduce((sum, arc) => sum + arc, 0)).toBeCloseTo(360, 6);
  });

  it("uses Whole Sign when the two charts ended up in different systems", () => {
    const a = view(timedA);
    const b = view(timedB);
    const fallback: ChartView = { ...b, houses: { ...b.houses!, system: "whole-sign", fallback: true } };
    const { houses } = compositeChart(a, fallback);
    expect(houses).toMatchObject({ requested: "placidus", system: "whole-sign", fallback: true });
  });
});
