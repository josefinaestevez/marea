import { describe, expect, it } from "vitest";
import type { AspectType, Planet } from "@/types";
import { rankTransits, transitOrb } from "./rank";

const transit = (transitPlanet: Planet, type: AspectType, natalPlanet: Planet, orb: number) => ({
  id: `${transitPlanet}-${type}-${natalPlanet}`,
  transitPlanet,
  natalPlanet,
  aspect: { type, orb },
});

describe("rankTransits", () => {
  it("puts a slow planet on the Sun above tighter, faster transits", () => {
    const ranked = rankTransits([
      transit("Moon", "trine", "Mars", 0.2),
      transit("Mercury", "square", "Mercury", 0.3),
      transit("Neptune", "conjunction", "Sun", 1.2),
      transit("Jupiter", "trine", "Mars", 0.6),
    ]);
    expect(ranked.map(({ id }) => id)).toEqual([
      "Neptune-conjunction-Sun",
      "Jupiter-trine-Mars",
      "Mercury-square-Mercury",
      "Moon-trine-Mars",
    ]);
  });

  it("ranks the tighter of two otherwise equal transits first, and keeps the order on a full tie", () => {
    const loose = transit("Saturn", "square", "Venus", 2);
    const tight = transit("Saturn", "square", "Mars", 0.5);
    expect(rankTransits([loose, tight])).toEqual([tight, loose]);
    const twin = transit("Saturn", "square", "Mars", 2);
    expect(rankTransits([loose, twin])).toEqual([loose, twin]);
  });

  it("counts a transit to the natal Moon half without a birth time", () => {
    const moon = transit("Mars", "square", "Moon", 0.5);
    const venus = transit("Mars", "square", "Venus", 0.5);
    expect(rankTransits([venus, moon])).toEqual([moon, venus]);
    expect(rankTransits([moon, venus], false)).toEqual([venus, moon]);
  });
});

describe("transitOrb", () => {
  it("is 3°, 2° for sextiles, and 2° at most for the outer planets", () => {
    expect(transitOrb("Mars", "trine")).toBe(3);
    expect(transitOrb("Mars", "sextile")).toBe(2);
    expect(transitOrb("Pluto", "square")).toBe(2);
    expect(transitOrb("Pluto", "sextile")).toBe(2);
  });
});
