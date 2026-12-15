import { describe, expect, it } from "vitest";
import { PAIR_PLANETS } from "./planet-pairs";
import { PAIR_CORE } from "./planet-pairs-core";
import { MEANING_TOGGLE, PAIR_FRAMING } from "@/lib/aspect-meaning-copy";
import { chartPairText, returnContactText, transitContactText } from "./chart-pairs";

const LANGUAGES = ["en", "es"] as const;
const WORDINGS = [true, false];

describe("chart pair texts", () => {
  it.each(LANGUAGES)("has every framing in %s, for the reader and for someone else", (language) => {
    const framing = PAIR_FRAMING[language];
    for (const forSelf of WORDINGS) {
      expect(framing.birth(forSelf).trim()).toBeTruthy();
      expect(framing.year().trim()).toBeTruthy();
      expect(framing.contact("Saturn", "Venus", forSelf).trim()).toBeTruthy();
    }
    expect(framing.birth(true)).not.toBe(framing.birth(false));
    expect(framing.contact("Saturn", "Venus", true)).not.toBe(framing.contact("Saturn", "Venus", false));
    expect(MEANING_TOGGLE[language].trim()).toBeTruthy();
  });

  it("frames the core text for the birth chart and the year's chart", () => {
    const core = PAIR_CORE["Venus-Saturn"]!;
    expect(chartPairText("Saturn", "Venus", "square", "birth", "en", true)).toBe(
      `In your chart, ${core.en.tense.charAt(0).toLowerCase()}${core.en.tense.slice(1)}`
    );
    expect(chartPairText("Venus", "Saturn", "trine", "birth", "es", false)).toMatch(/^En esta carta, [a-zá-ú]/);
    expect(chartPairText("Venus", "Saturn", "trine", "year", "en", true)).toMatch(/^This year, [a-z]/);
    expect(chartPairText("Venus", "Saturn", "trine", "year", "es", false)).toMatch(/^Este año, [a-zá-ú]/);
  });

  it("names the year's planet first in a contact to the birth chart", () => {
    expect(returnContactText("Saturn", "Venus", "square", "en", true)).toMatch(
      /^Between this year's Saturn and your Venus, [a-z]/
    );
    expect(returnContactText("Saturn", "Venus", "square", "en", false)).toMatch(
      /^Between this year's Saturn and the birth Venus, /
    );
    expect(returnContactText("Moon", "Sun", "trine", "es", true)).toMatch(/^Entre la Luna del año y tu Sol, [a-zá-ú]/);
    expect(returnContactText("Saturn", "Sun", "trine", "es", false)).toMatch(/^Entre Saturno del año y el Sol natal, /);
    // The same planet twice, and two outer planets, still get a text.
    expect(returnContactText("Venus", "Venus", "conjunction", "en", true)).toBeTruthy();
    expect(returnContactText("Pluto", "Neptune", "sextile", "es", true)).toBeTruthy();
  });

  it("leaves out the year's Sun on the birth Sun, where every return begins", () => {
    expect(returnContactText("Sun", "Sun", "conjunction", "en", true)).toBeUndefined();
  });

  it("gives two outer planets the generational line in the birth chart, but not in the year's", () => {
    expect(chartPairText("Uranus", "Neptune", "sextile", "birth", "en", true)).toMatch(/^In your chart, both planets/);
    expect(chartPairText("Uranus", "Neptune", "sextile", "year", "en", true)).toBeUndefined();
  });

  it("has a text for every pair of planets in every context", () => {
    for (const a of PAIR_PLANETS) {
      for (const b of PAIR_PLANETS) {
        for (const language of LANGUAGES) {
          if (a !== b) expect(chartPairText(a, b, "square", "birth", language, true), `${a}-${b}`).toBeTruthy();
          if (a !== "Sun" || b !== "Sun")
            expect(returnContactText(a, b, "trine", language, true), `${a}-${b}`).toBeTruthy();
        }
      }
    }
  });

  it("frames a transit's meaning with the moving planet first (#290)", () => {
    expect(transitContactText("Saturn", "Sun", "square", "en", true)).toMatch(
      /^Between transiting Saturn and your natal Sun, purpose meets limits/
    );
    expect(transitContactText("Moon", "Venus", "trine", "en", false)).toMatch(
      /^Between the transiting Moon and the natal Venus, [a-z]/
    );
    expect(transitContactText("Moon", "Sun", "trine", "es", true)).toMatch(
      /^Entre la Luna en tránsito y tu Sol natal, [a-zá-ú]/
    );
    expect(transitContactText("Mars", "Moon", "square", "es", false)).toMatch(
      /^Entre Marte en tránsito y la Luna natal, /
    );
    // A planet on its own natal place: the same-planet texts are about two people.
    expect(transitContactText("Sun", "Sun", "conjunction", "en", true)).toBeUndefined();
    expect(transitContactText("Saturn", "Saturn", "conjunction", "es", true)).toBeUndefined();
    for (const a of PAIR_PLANETS) {
      for (const b of ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"] as const) {
        if (a !== b) expect(transitContactText(a, b, "conjunction", "es", true), `${a}-${b}`).toBeTruthy();
      }
    }
  });
});
