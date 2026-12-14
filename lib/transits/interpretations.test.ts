import { describe, expect, it } from "vitest";

import type { AspectType, Planet } from "@/types";
import { generateTransitDescription } from "./interpretations";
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

  it("keeps every line short and leaves the planet names to the label", () => {
    for (const [transit, aspect, natal] of ALL) {
      for (const line of [
        generateTransitDescription(transit, natal, aspect),
        spanishTransitDescription(transit, aspect, natal),
      ]) {
        expect(line.split(" ").length).toBeLessThanOrEqual(14);
        expect(line).not.toMatch(/natal|!|—/);
        expect(line).toMatch(/[.?]$/);
      }
    }
  });
});
