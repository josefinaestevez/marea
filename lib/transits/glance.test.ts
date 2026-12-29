import { describe, expect, it } from "vitest";
import type { AspectType, Planet, Transit, TransitTiming } from "@/types";
import { dayGlance } from "./glance";
import { rankTransits } from "@josefinaestevez/astrology";

const NOW = new Date("2026-12-15T12:00:00Z");
const position = (planet: Planet) => ({ planet, longitude: 0, sign: "Aries" as const, degreeInSign: 0 });

function transit(
  transitPlanet: Planet,
  type: AspectType,
  natalPlanet: Planet,
  orb: number,
  timing?: Partial<TransitTiming>
): Transit {
  return {
    id: `${transitPlanet}-${type}-${natalPlanet}`,
    transitPlanet,
    natalPlanet,
    aspect: { type, orb },
    intensity: "moderate",
    label: `${transitPlanet} ${type} natal ${natalPlanet}`,
    description: "",
    transitPosition: position(transitPlanet),
    natalPosition: position(natalPlanet),
    ...(timing && { timing: { motion: "applying", retrograde: false, ...timing } }),
  };
}

describe("dayGlance", () => {
  it("leads with the moving planet whose transits weigh most together, and the most touched natal planet", () => {
    const ranked = rankTransits([
      transit("Moon", "conjunction", "Sun", 0.1),
      transit("Mercury", "trine", "Sun", 0.5),
      transit("Mercury", "sextile", "Mars", 1),
      transit("Saturn", "square", "Venus", 2.5),
    ]);
    const glance = dayGlance(ranked, true, NOW);
    expect(glance.lead).toEqual({ planet: "Mercury", count: 2 });
    expect(glance.focus).toEqual({ planet: "Sun", count: 2 });
  });

  it("names no natal focus when every natal planet is touched once", () => {
    const glance = dayGlance([transit("Saturn", "square", "Venus", 1), transit("Mars", "trine", "Sun", 1)], true, NOW);
    expect(glance.lead).toEqual({ planet: "Saturn", count: 1 });
    expect(glance.focus).toBeNull();
  });

  it("counts easy, tense and meeting angles, and slow and quick planets", () => {
    const glance = dayGlance(
      [
        transit("Jupiter", "trine", "Sun", 1),
        transit("Pluto", "sextile", "Moon", 1),
        transit("Mars", "square", "Venus", 1),
        transit("Venus", "conjunction", "Mars", 1),
      ],
      true,
      NOW
    );
    expect(glance.tones).toEqual({ easy: 2, tense: 1, meeting: 1 });
    expect(glance.pace).toEqual({ slow: 2, quick: 2 });
  });

  it("counts building and fading, and finds the next to peak after the reading's time", () => {
    const glance = dayGlance(
      [
        transit("Saturn", "square", "Sun", 1, { exact: "2027-01-20T00:00:00Z", retrograde: true }),
        transit("Mars", "trine", "Venus", 1, { exact: "2026-12-18T00:00:00Z" }),
        transit("Venus", "sextile", "Mars", 1, { motion: "separating", exact: "2026-12-10T00:00:00Z" }),
        transit("Mercury", "square", "Mercury", 1, { closest: "2026-12-16T00:00:00Z", retrograde: true }),
        transit("Mercury", "trine", "Saturn", 1, { retrograde: true }),
      ],
      true,
      NOW
    );
    expect(glance.motion).toMatchObject({ building: 4, fading: 1 });
    expect(glance.motion?.next?.id).toBe("Mercury-square-Mercury");
    expect(glance.retrograde).toEqual(["Saturn", "Mercury"]);
  });

  it("leaves transits to the natal Moon out of the next peak without a birth time", () => {
    const moon = transit("Mars", "trine", "Moon", 1, { exact: "2026-12-16T00:00:00Z" });
    const sun = transit("Venus", "trine", "Sun", 1, { exact: "2026-12-20T00:00:00Z" });
    expect(dayGlance([moon, sun], false, NOW).motion?.next?.id).toBe(sun.id);
    expect(dayGlance([moon, sun], true, NOW).motion?.next?.id).toBe(moon.id);
  });

  it("has no motion for readings saved before transits had timing", () => {
    const glance = dayGlance([transit("Mars", "trine", "Venus", 1)], true, NOW);
    expect(glance.motion).toBeNull();
    expect(glance.retrograde).toEqual([]);
  });
});
