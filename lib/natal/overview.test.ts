import { describe, expect, it } from "vitest";
import { chartBalance } from "./balance";
import { bigThree, chartRuler, hemispheres, MODERN_RULERS, stelliums, TRADITIONAL_RULERS } from "./overview";
import { ZODIAC_SIGNS } from "@/lib/zodiac";
import type { ChartView, Planet } from "@/types";

const PLANETS: Planet[] = [
  "Sun",
  "Moon",
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
  "Pluto",
];

/** A chart view with the planets at these longitudes, and an Ascendant and houses when given. */
function chart(longitudes: number[], options: { ascendant?: number; houses?: number[] } = {}): ChartView {
  const { ascendant, houses } = options;
  return {
    planets: PLANETS.map((planet, i) => ({
      planet,
      longitude: longitudes[i],
      retrograde: false,
      ...(houses && { house: houses[i] }),
    })),
    birthTimeKnown: ascendant !== undefined,
    ...(ascendant !== undefined && { angles: { ascendant, midheaven: (ascendant + 270) % 360 } }),
    ...(houses && { houses: { requested: "placidus", system: "placidus", fallback: false, cusps: [] } }),
  } as unknown as ChartView;
}

// Sun in Aries, Moon in Cancer, Mercury to Mars in Taurus, the rest spread out.
const longitudes = [5, 95, 40, 41, 42, 130, 160, 250, 280, 310];

describe("bigThree", () => {
  it("gives the Sun, Moon and Ascendant signs", () => {
    expect(bigThree(chart(longitudes, { ascendant: 200 }))).toEqual({
      sun: "Aries",
      moon: "Cancer",
      ascendant: "Libra",
    });
  });

  it("leaves out the Ascendant without a birth time", () => {
    expect(bigThree(chart(longitudes))).toEqual({ sun: "Aries", moon: "Cancer" });
  });
});

describe("chartRuler", () => {
  it("is null without a birth time", () => {
    expect(chartRuler(chart(longitudes))).toBeNull();
  });

  it("finds the traditional ruler of the rising sign, with its sign and house", () => {
    const houses = [7, 10, 8, 8, 8, 11, 12, 3, 4, 5];
    expect(chartRuler(chart(longitudes, { ascendant: 200, houses }))).toEqual({
      rising: "Libra",
      ruler: { planet: "Venus", sign: "Taurus", house: 8 },
    });
  });

  it.each([
    ["Scorpio", 215, "Mars", "Pluto"],
    ["Aquarius", 305, "Saturn", "Uranus"],
    ["Pisces", 335, "Jupiter", "Neptune"],
  ] as const)("notes the modern co-ruler for %s rising", (rising, ascendant, ruler, coRuler) => {
    const result = chartRuler(chart(longitudes, { ascendant }));
    expect(result?.rising).toBe(rising);
    expect(result?.ruler.planet).toBe(ruler);
    expect(result?.coRuler?.planet).toBe(coRuler);
  });

  it("gives every sign a ruler and only three a modern co-ruler", () => {
    for (const sign of ZODIAC_SIGNS) expect(PLANETS).toContain(TRADITIONAL_RULERS[sign]);
    expect(Object.keys(MODERN_RULERS).sort()).toEqual(["Aquarius", "Pisces", "Scorpio"]);
    expect(chartRuler(chart(longitudes, { ascendant: 5 }))?.coRuler).toBeUndefined();
  });

  it("leaves out the house when the houses aren't known", () => {
    expect(chartRuler(chart(longitudes, { ascendant: 5 }))?.ruler).toEqual({ planet: "Mars", sign: "Taurus" });
  });
});

describe("stelliums", () => {
  it("finds three or more planets in one sign", () => {
    expect(stelliums(chart(longitudes))).toEqual([
      { by: "sign", sign: "Taurus", planets: ["Mercury", "Venus", "Mars"] },
    ]);
  });

  it("finds three or more planets in one house, after the signs, only with houses", () => {
    const spread = [5, 35, 65, 95, 125, 155, 185, 215, 245, 275];
    const houses = [1, 1, 2, 2, 2, 2, 5, 5, 5, 9];
    expect(stelliums(chart(spread))).toEqual([]);
    expect(stelliums(chart(spread, { ascendant: 0, houses }))).toEqual([
      { by: "house", house: 2, planets: ["Mercury", "Venus", "Mars", "Jupiter"] },
      { by: "house", house: 5, planets: ["Saturn", "Uranus", "Neptune"] },
    ]);
  });

  it("lists sign stelliums in zodiac order", () => {
    const two = [5, 6, 7, 40, 41, 42, 100, 200, 300, 350];
    expect(stelliums(chart(two)).map((s) => s.by === "sign" && s.sign)).toEqual(["Aries", "Taurus"]);
  });
});

describe("hemispheres", () => {
  it("is null without houses", () => {
    expect(hemispheres(chart(longitudes))).toBeNull();
  });

  it("counts the planets above and below the horizon and east and west", () => {
    // Houses 7 to 12 are above; 10 to 3 east.
    const houses = [7, 8, 9, 10, 11, 12, 12, 1, 4, 6];
    const result = hemispheres(chart(longitudes, { ascendant: 0, houses }));
    expect(result?.counts).toEqual({ above: 7, below: 3, east: 5, west: 5 });
    expect(result?.total).toBe(10);
    expect(result?.emphasis).toEqual(["above"]);
  });

  it("has no emphasis when the planets are spread out", () => {
    const houses = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    expect(hemispheres(chart(longitudes, { ascendant: 0, houses }))?.emphasis).toEqual([]);
  });
});

describe("balance for the overview", () => {
  it("weights the Sun, Moon and Ascendant 2 and the rest 1", () => {
    expect(chartBalance(chart(longitudes)).total).toBe(12);
    expect(chartBalance(chart(longitudes, { ascendant: 200 })).total).toBe(14);
  });
});
