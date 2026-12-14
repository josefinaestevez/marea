import { describe, expect, it } from "vitest";

import { names } from "@/lib/page-copy";
import type { AspectType, Planet } from "@/types";
import { generateTransitDescription, getIntensity } from "./interpretations";
import { spanishTransitDescription } from "./spanish";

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
const ASPECTS: AspectType[] = ["conjunction", "sextile", "square", "trine", "opposition"];
const ALL = PLANETS.flatMap((transit) =>
  ASPECTS.flatMap((aspect) => PLANETS.map((natal) => [transit, aspect, natal] as const))
);

describe("transit descriptions", () => {
  it("uses the specific line for a high-impact transit", () => {
    expect(generateTransitDescription("Saturn", "Sun", "square")).toBe(
      "Everything moves slower than you'd like. What will you commit to?"
    );
    expect(spanishTransitDescription("Saturn", "square", "Sun")).toBe(
      "Todo va más lento de lo que quieres. ¿A qué sí te comprometes?"
    );
  });

  it("builds a short line for the rest", () => {
    expect(generateTransitDescription("Jupiter", "Venus", "sextile")).toBe(
      "Growth opens a door to how you love. Notice it."
    );
    expect(spanishTransitDescription("Mars", "square", "Moon")).not.toContain("Marte");
    expect(spanishTransitDescription("Jupiter", "sextile", "Venus")).toBe(
      "El crecimiento abre una puerta a tu forma de querer. Fíjate en ella."
    );
  });

  it("doesn't repeat itself when a planet meets its own natal place", () => {
    expect(generateTransitDescription("Moon", "Moon", "conjunction")).toBe(
      "Mood meets its place in your chart. What is it asking of you?"
    );
    expect(spanishTransitDescription("Moon", "conjunction", "Moon")).toBe(
      "El ánimo se encuentra con su lugar en tu carta. ¿Qué te pide?"
    );
  });

  it("keeps every line short and leaves the planet names to the label", () => {
    for (const [transit, aspect, natal] of ALL) {
      for (const line of [
        generateTransitDescription(transit, natal, aspect),
        spanishTransitDescription(transit, aspect, natal),
      ]) {
        expect(line.split(" ").length).toBeLessThanOrEqual(14);
        expect(line).not.toMatch(/natal|!|—/);
        for (const planet of PLANETS) {
          expect(line).not.toContain(planet);
          expect(line).not.toContain(names.es(planet));
        }
        expect(line).toMatch(/[.?]$/);
      }
    }
  });
});

describe("getIntensity", () => {
  it("rates within 1° strong, within 2° moderate and wider mild", () => {
    expect(getIntensity(0)).toBe("strong");
    expect(getIntensity(1)).toBe("strong");
    expect(getIntensity(1.5)).toBe("moderate");
    expect(getIntensity(2)).toBe("moderate");
    expect(getIntensity(2.6)).toBe("mild");
  });
});
