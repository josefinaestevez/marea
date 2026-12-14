import { describe, expect, it } from "vitest";
import { aspectPatternsCopy } from "./aspect-patterns-copy";
import type { AspectPattern } from "./natal/aspect-patterns";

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
  { type: "stellium", planets: ["Mercury", "Venus", "Mars"], shared: { kind: "sign", sign: "Gemini" } },
];

describe("aspectPatternsCopy", () => {
  it("names the planets and what they share", () => {
    const [tSquare, trine, cross, stellium] = PATTERNS;
    expect(aspectPatternsCopy.en.line(tSquare)).toMatch(
      /^The Sun and Saturn oppose each other and both square Mars, all in cardinal signs, with Mars as the focal point\.$/
    );
    expect(aspectPatternsCopy.es.line(tSquare)).toMatch(
      /^El Sol y Saturno están en oposición y ambos en cuadratura con Marte, todos en signos cardinales, con Marte como punto focal\.$/
    );
    expect(aspectPatternsCopy.en.line(trine)).toMatch(
      /^The Moon, Venus and Jupiter trine one another in water signs\.$/
    );
    expect(aspectPatternsCopy.es.line(trine)).toMatch(
      /^La Luna, Venus y Júpiter forman trígonos entre sí en signos de agua\.$/
    );
    // Nothing shared: no "in … signs".
    expect(aspectPatternsCopy.en.line(cross)).toMatch(
      /^The Sun opposes Saturn and Mars opposes Pluto, and each squares the other pair\.$/
    );
    expect(aspectPatternsCopy.es.line(stellium)).toMatch(/^Mercurio, Venus y Marte se reúnen en Géminis\.$/);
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
