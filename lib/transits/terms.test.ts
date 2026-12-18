import { describe, expect, it } from "vitest";
import type { AspectType, Planet, Transit, ZodiacSign } from "@/types";
import { transitTerms } from "./terms";

function transit(transitPlanet: Planet, type: AspectType, natalPlanet: Planet, sign: ZodiacSign): Transit {
  return {
    id: `${transitPlanet}-${type}-${natalPlanet}`,
    transitPlanet,
    natalPlanet,
    aspect: { type, orb: 1 },
    intensity: "moderate",
    label: "",
    description: "",
    transitPosition: { planet: transitPlanet, longitude: 0, sign, degreeInSign: 0 },
    natalPosition: { planet: natalPlanet, longitude: 0, sign: "Aries", degreeInSign: 0 },
  };
}

describe("transitTerms", () => {
  it("lists each word of the cards once, in order, after transit, natal and orb", () => {
    const terms = transitTerms(
      [
        transit("Mars", "square", "Mercury", "Virgo"),
        transit("Moon", "conjunction", "Mars", "Aries"),
        transit("Sun", "opposition", "Sun", "Sagittarius"),
        transit("Mars", "square", "Sun", "Virgo"),
      ],
      true
    );
    expect(terms).toEqual([
      "transit",
      "natal",
      "orb",
      "house",
      "conjunction",
      "square",
      "opposition",
      "Sun",
      "Moon",
      "Mercury",
      "Mars",
      "Aries",
      "Virgo",
      "Sagittarius",
    ]);
  });

  it("leaves out the house without a birth time, and has nothing to define without transits", () => {
    expect(transitTerms([transit("Venus", "trine", "Moon", "Libra")], false)).toEqual([
      "transit",
      "natal",
      "orb",
      "trine",
      "Moon",
      "Venus",
      "Libra",
    ]);
    expect(transitTerms([], true)).toEqual([]);
  });
});
