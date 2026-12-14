import { describe, expect, it } from "vitest";
import type { ChartView, NatalAspect, Planet } from "@/types";
import { aspectPatterns, keyAspects, natalAspectScore, patternApproximate, patternPlanets } from "./aspect-patterns";
import { findNatalAspects } from "./aspects";

/** A chart view with these planets at these longitudes, and the birth chart aspects between them. */
function chart(positions: Partial<Record<Planet, number>>, birthTimeKnown = true): ChartView {
  const planets = (Object.entries(positions) as [Planet, number][]).map(([planet, longitude]) => ({
    planet,
    longitude,
  }));
  return {
    planets,
    aspects: findNatalAspects(planets),
    birthTimeKnown,
  } as unknown as ChartView;
}

const aspect = (planetA: Planet, type: NatalAspect["aspect"]["type"], planetB: Planet, orb: number): NatalAspect => ({
  id: `${planetA}-${type}-${planetB}`,
  planetA,
  planetB,
  aspect: { type, orb },
});

const ids = (aspects: NatalAspect[]) => aspects.map(({ id }) => id);

describe("keyAspects", () => {
  it("ranks by the planets, the aspect and how tight it is", () => {
    const aspects = [
      aspect("Jupiter", "sextile", "Saturn", 0.5),
      aspect("Venus", "trine", "Mars", 3),
      aspect("Sun", "square", "Moon", 1),
      aspect("Sun", "conjunction", "Mercury", 1),
    ];
    expect(ids(keyAspects({ aspects, birthTimeKnown: true }))).toEqual([
      "Sun-square-Moon",
      "Sun-conjunction-Mercury",
      "Venus-trine-Mars",
      "Jupiter-sextile-Saturn",
    ]);
  });

  it("keeps the strongest five", () => {
    const { aspects } = chart({ Sun: 0, Moon: 2, Mercury: 4, Venus: 6, Mars: 90, Jupiter: 120, Saturn: 180 });
    expect(aspects.length).toBeGreaterThan(5);
    const key = keyAspects({ aspects, birthTimeKnown: true });
    expect(key).toHaveLength(5);
    const scores = key.map((a) => natalAspectScore(a, { birthTimeKnown: true }));
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
  });

  it("keeps the chart's order on a tie, and ranks the tighter of two otherwise equal aspects first", () => {
    // Venus and Mars weigh the same, so these two score the same.
    const tie = [aspect("Sun", "trine", "Mars", 2), aspect("Sun", "trine", "Venus", 2)];
    expect(ids(keyAspects({ aspects: tie, birthTimeKnown: true }))).toEqual(["Sun-trine-Mars", "Sun-trine-Venus"]);
    expect(ids(keyAspects({ aspects: [...tie].reverse(), birthTimeKnown: true }))).toEqual([
      "Sun-trine-Venus",
      "Sun-trine-Mars",
    ]);
    // The same pair and aspect, tighter first.
    const tighter = [aspect("Venus", "trine", "Mars", 3), aspect("Venus", "trine", "Mars", 1)];
    expect(keyAspects({ aspects: tighter, birthTimeKnown: true }).map((a) => a.aspect.orb)).toEqual([1, 3]);
  });

  it("leaves out aspects between two outer planets", () => {
    const aspects = [aspect("Neptune", "conjunction", "Pluto", 0), aspect("Saturn", "sextile", "Uranus", 5)];
    expect(ids(keyAspects({ aspects, birthTimeKnown: true }))).toEqual(["Saturn-sextile-Uranus"]);
  });

  it("counts the Moon half without a birth time", () => {
    const aspects = [aspect("Sun", "conjunction", "Moon", 0), aspect("Venus", "conjunction", "Mars", 0)];
    expect(ids(keyAspects({ aspects, birthTimeKnown: true }))).toEqual([
      "Sun-conjunction-Moon",
      "Venus-conjunction-Mars",
    ]);
    expect(ids(keyAspects({ aspects, birthTimeKnown: false }))).toEqual([
      "Venus-conjunction-Mars",
      "Sun-conjunction-Moon",
    ]);
  });
});

describe("aspectPatterns", () => {
  it("finds a T-square and names its apex and shared modality", () => {
    // Sun in Aries, Saturn in Libra, Mars in Capricorn: all cardinal.
    const patterns = aspectPatterns(chart({ Sun: 5, Saturn: 187, Mars: 274, Venus: 50 }));
    expect(patterns).toEqual([
      {
        type: "T-square",
        opposition: ["Sun", "Saturn"],
        apex: "Mars",
        shared: { kind: "modality", modality: "cardinal" },
      },
    ]);
  });

  it("finds a grand trine and its element", () => {
    // Moon in Cancer, Venus in Scorpio, Jupiter in Pisces: all water.
    const patterns = aspectPatterns(chart({ Moon: 100, Venus: 222, Jupiter: 343, Mars: 10 }));
    expect(patterns).toEqual([
      { type: "grand trine", planets: ["Moon", "Venus", "Jupiter"], shared: { kind: "element", element: "water" } },
    ]);
  });

  it("finds a grand cross, without listing its T-squares again", () => {
    // Taurus, Leo, Scorpio, Aquarius: all fixed.
    const patterns = aspectPatterns(chart({ Sun: 40, Mars: 132, Saturn: 222, Pluto: 310 }));
    expect(patterns).toEqual([
      {
        type: "grand cross",
        oppositions: [
          ["Sun", "Saturn"],
          ["Mars", "Pluto"],
        ],
        shared: { kind: "modality", modality: "fixed" },
      },
    ]);
  });

  it("reads three or more planets all conjunct as one stellium, with its sign", () => {
    // Mercury, Venus and Mars in Gemini, each within 8° of the others.
    const patterns = aspectPatterns(chart({ Sun: 300, Mercury: 64, Venus: 70, Mars: 71 }));
    expect(patterns).toEqual([
      { type: "stellium", planets: ["Mercury", "Venus", "Mars"], shared: { kind: "sign", sign: "Gemini" } },
    ]);
    // Across a sign's edge it names no sign.
    expect(aspectPatterns(chart({ Mercury: 87, Venus: 92, Mars: 94 }))[0].shared).toBeUndefined();
  });

  it("doesn't call a chain of conjunctions a stellium when its ends aren't conjunct", () => {
    // Moon–Sun 10° and Sun–Venus 8° are conjunctions, but Moon and Venus are 18° apart.
    expect(aspectPatterns(chart({ Moon: 0, Sun: 10, Venus: 18 }))).toEqual([]);
  });

  it("lists a shape once when one corner holds two conjunct planets, keeping the tighter", () => {
    // Venus and Mars are conjunct, and both trine the Moon and Jupiter: one triangle, not two.
    const trines = aspectPatterns(chart({ Moon: 100, Jupiter: 343, Venus: 220, Mars: 224 }));
    expect(trines).toEqual([
      { type: "grand trine", planets: ["Moon", "Jupiter", "Venus"], shared: { kind: "element", element: "water" } },
    ]);
    // Uranus and Neptune are conjunct, both opposite Jupiter and square Mars: one T-square.
    const tSquares = aspectPatterns(chart({ Mars: 5, Jupiter: 95, Uranus: 274, Neptune: 280 }));
    expect(tSquares).toEqual([
      {
        type: "T-square",
        opposition: ["Jupiter", "Uranus"],
        apex: "Mars",
        shared: { kind: "modality", modality: "cardinal" },
      },
    ]);
  });

  it("names nothing shared when the signs don't match", () => {
    // An out-of-sign T-square: Sun at 29° Pisces, Saturn at 1° Libra, Mars at 29° Sagittarius.
    const [pattern] = aspectPatterns(chart({ Sun: 359, Saturn: 181, Mars: 269 }));
    expect(pattern).toMatchObject({ type: "T-square", apex: "Mars" });
    expect(pattern.shared).toBeUndefined();
  });

  it("finds no pattern when one leg is out of orb", () => {
    // Mars is 9° from square Saturn, past the 8° orb, so there's no T-square.
    expect(aspectPatterns(chart({ Sun: 5, Saturn: 187, Mars: 286 }))).toEqual([]);
    // Venus is 9° from trine Jupiter, past the 8° orb, so there's no grand trine.
    expect(aspectPatterns(chart({ Moon: 100, Venus: 229, Jupiter: 340 }))).toEqual([]);
    // Two conjunctions don't make a stellium: Mars is too far from Venus and Mercury.
    expect(aspectPatterns(chart({ Mercury: 64, Venus: 70, Mars: 80 }))).toEqual([]);
    // A cross whose Venus is 9° from square Mars and Pluto is only the T-square of the other three.
    expect(aspectPatterns(chart({ Venus: 32, Mars: 131, Saturn: 220, Pluto: 311 }))).toEqual([
      {
        type: "T-square",
        opposition: ["Mars", "Pluto"],
        apex: "Saturn",
        shared: { kind: "modality", modality: "fixed" },
      },
    ]);
  });

  it("lists every planet in a pattern, and marks it approximate when the Moon is in it without a time", () => {
    const [trine] = aspectPatterns(chart({ Moon: 100, Venus: 222, Jupiter: 343 }));
    expect(patternPlanets(trine)).toEqual(["Moon", "Venus", "Jupiter"]);
    expect(patternApproximate(trine, { birthTimeKnown: false })).toBe(true);
    expect(patternApproximate(trine, { birthTimeKnown: true })).toBe(false);
  });
});
