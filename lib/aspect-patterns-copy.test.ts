import { describe, expect, it } from "vitest";
import { aspectPatternsCopy } from "./aspect-patterns-copy";
import type { AspectPattern } from "@josefinaestevez/astrology";

const PATTERNS: AspectPattern[] = [
  { type: "T-square", opposition: ["Sun", "Saturn"], apex: "Mars", shared: { kind: "modality", modality: "cardinal" } },
  { type: "grand trine", planets: ["Moon", "Venus", "Jupiter"], shared: { kind: "element", element: "water" } },
  {
    type: "grand cross",
    oppositions: [
      ["Sun", "Saturn"],
      ["Mars", "Pluto"],
    ],
  },
];

describe("aspectPatternsCopy", () => {
  it("names the planets and what they share", () => {
    const [tSquare, trine, cross] = PATTERNS;
    expect(aspectPatternsCopy.en.line(tSquare)).toMatch(
      /^The Sun opposite Saturn, both square Mars, all in cardinal signs\. Mars is the focal point\.$/
    );
    expect(aspectPatternsCopy.es.line(tSquare)).toMatch(
      /^El Sol en oposición a Saturno, ambos en cuadratura con Marte, todos en signos cardinales\. Marte es el punto focal\.$/
    );
    expect(aspectPatternsCopy.en.line(trine)).toMatch(
      /^The Moon, Venus and Jupiter trine one another in water signs\.$/
    );
    expect(aspectPatternsCopy.es.line(trine)).toMatch(
      /^La Luna, Venus y Júpiter forman trígonos entre sí en signos de agua\.$/
    );
    // Nothing shared: no "in … signs", and the shape is called out of sign.
    expect(aspectPatternsCopy.en.line(cross)).toMatch(
      /^The Sun opposite Saturn and Mars opposite Pluto, each squares the other pair, across signs of different modalities\.$/
    );
  });

  it("says when a grand trine spans signs of different elements", () => {
    const trine: AspectPattern = { type: "grand trine", planets: ["Sun", "Moon", "Saturn"] };
    expect(aspectPatternsCopy.en.line(trine)).toBe(
      "The Sun, the Moon and Saturn trine one another, across signs of different elements."
    );
    expect(aspectPatternsCopy.es.line(trine)).toBe(
      "El Sol, la Luna y Saturno forman trígonos entre sí, en signos de distintos elementos."
    );
  });

  it.each(["en", "es"] as const)("uses the glossary's names and never addresses the reader in %s", (language) => {
    const copy = aspectPatternsCopy[language];
    expect(copy.name(PATTERNS[0])).toBe(language === "en" ? "T-square" : "Cuadratura en T");
    for (const pattern of PATTERNS) {
      expect(copy.definition(pattern)).toBeTruthy();
      expect(copy.line(pattern)).not.toMatch(
        language === "en" ? /\byours?\b|\byou\b/i : /(?<!\p{L})(tú|tu|tus|te|ti)(?!\p{L})/iu
      );
    }
  });
});
