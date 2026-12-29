import { describe, expect, it } from "vitest";
import { chartView, DEFAULT_SETTINGS, computeSolarReturn } from "@josefinaestevez/astrology";
import { ANGULAR_ORB, angularPlanets, returnGlance } from "@/lib/solar-return-glance";
import type { BirthData, ChartView, Planet } from "@/types";

const birth: BirthData = {
  birthDate: "1990-06-15",
  birthTime: "08:15",
  birthPlace: "Buenos Aires",
  lat: -34.6037,
  lon: -58.3816,
  timezone: "America/Argentina/Buenos_Aires",
};
const home = { lat: -34.6037, lon: -58.3816 };
const view = (birthData: BirthData, place: { lat: number; lon: number } | null) =>
  chartView(computeSolarReturn(birthData, 2025, place).chart, DEFAULT_SETTINGS);

describe("returnGlance on a fixed return (2025, cast in Buenos Aires)", () => {
  const glance = returnGlance(view(birth, home));

  it("gives the return Ascendant and its ruler in the return house it sits in", () => {
    expect(glance.missing).toBeNull();
    expect(glance.ascendant).toBe("Capricorn");
    expect(glance.ruler).toEqual({ rising: "Capricorn", ruler: { planet: "Saturn", sign: "Aries", house: 4 } });
  });

  it("lists the planets on an angle first, tightest first, then the rest of the angular houses", () => {
    expect(glance.angular).toEqual([
      { planet: "Saturn", house: 4, near: { angle: "ic", orb: expect.closeTo(0.2, 1) } },
      { planet: "Neptune", house: 4, near: { angle: "ic", orb: expect.closeTo(1, 1) } },
      // In the 6th, but within a few degrees of the Descendant.
      { planet: "Mercury", house: 6, near: { angle: "descendant", orb: expect.closeTo(4.7, 1) } },
      { planet: "Moon", house: 1 },
      { planet: "Pluto", house: 1 },
    ]);
  });

  it("gives the Sun's and Moon's houses and a house holding three planets", () => {
    expect(glance.sunHouse).toBe(6);
    expect(glance.moonHouse).toBe(1);
    expect(glance.emphasised).toEqual([{ house: 6, planets: ["Sun", "Mercury", "Jupiter"] }]);
  });

  it("weighs the year's elements and modalities with the Ascendant", () => {
    expect(glance.balance.total).toBe(14);
    expect(glance.balance.elements).toEqual({ fire: 3, earth: 4, air: 5, water: 2 });
  });
});

describe("returnGlance without what the angles need", () => {
  it("keeps only the balance without a return place", () => {
    const glance = returnGlance(view(birth, null));
    expect(glance).toMatchObject({
      missing: "place",
      ascendant: null,
      ruler: null,
      angular: [],
      sunHouse: null,
      moonHouse: null,
      emphasised: [],
    });
    // No Ascendant to count.
    expect(glance.balance.total).toBe(12);
  });

  it("leaves out the angles and houses without a birth time, even with a place", () => {
    const glance = returnGlance(view({ ...birth, birthTime: undefined }, home));
    expect(glance).toMatchObject({ missing: "birthTime", ascendant: null, ruler: null, angular: [], sunHouse: null });
    expect(glance.balance.total).toBe(12);
  });

  it("does the same for a return saved when those charts still had angles and houses", () => {
    const saved = { ...view(birth, home), birthTimeKnown: false };
    expect(saved.houses).toBeDefined();
    expect(returnGlance(saved)).toMatchObject({ missing: "birthTime", ascendant: null, angular: [], sunHouse: null });
  });
});

describe("angularPlanets", () => {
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
  /** Ascendant at 0° Aries, Midheaven at 270°, so the Descendant is 180° and the IC 90°. */
  const chart = (placed: Partial<Record<Planet, [number, number]>>): ChartView =>
    ({
      planets: PLANETS.map((planet) => {
        const [longitude, house] = placed[planet] ?? [45, 2];
        return { planet, longitude, retrograde: false, house };
      }),
      angles: { ascendant: 0, midheaven: 270 },
      houses: { requested: "placidus", system: "placidus", fallback: false, cusps: [] },
      birthTimeKnown: true,
    }) as unknown as ChartView;

  it("counts a planet just above the Ascendant in the 12th, and not one beyond the orb", () => {
    const angular = angularPlanets(chart({ Mars: [358, 12], Venus: [360 - ANGULAR_ORB - 1, 12] }));
    expect(angular).toEqual([{ planet: "Mars", house: 12, near: { angle: "ascendant", orb: 2 } }]);
  });

  it("names the angle each planet is closest to", () => {
    const angular = angularPlanets(chart({ Sun: [181, 7], Moon: [268, 9], Saturn: [92, 4], Jupiter: [120, 10] }));
    expect(angular).toEqual([
      { planet: "Sun", house: 7, near: { angle: "descendant", orb: 1 } },
      { planet: "Moon", house: 9, near: { angle: "midheaven", orb: 2 } },
      { planet: "Saturn", house: 4, near: { angle: "ic", orb: 2 } },
      { planet: "Jupiter", house: 10 },
    ]);
  });

  it("is empty without houses", () => {
    expect(angularPlanets({ ...chart({}), houses: undefined })).toEqual([]);
  });
});
