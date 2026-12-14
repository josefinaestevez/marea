import { describe, expect, it } from "vitest";
import { PAIR_PLANETS } from "./planet-pairs";
import { PAIR_CORE } from "./planet-pairs-core";
import { chartPairText, MEANING_TOGGLE, PAIR_FRAMING, returnContactText } from "./chart-pairs";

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
      /^With this year's Saturn on your Venus, [a-z]/
    );
    expect(returnContactText("Saturn", "Venus", "square", "en", false)).toMatch(
      /^With this year's Saturn on the birth Venus, /
    );
    expect(returnContactText("Moon", "Sun", "trine", "es", true)).toMatch(
      /^Con la Luna del año sobre tu Sol, [a-zá-ú]/
    );
    expect(returnContactText("Saturn", "Sun", "trine", "es", false)).toMatch(
      /^Con Saturno del año sobre el Sol natal, /
    );
    // The same planet twice, and two outer planets, still get a text.
    expect(returnContactText("Venus", "Venus", "conjunction", "en", true)).toBeTruthy();
    expect(returnContactText("Pluto", "Neptune", "sextile", "es", true)).toBeTruthy();
  });

  it("leaves out the year's Sun on the birth Sun, where every return begins", () => {
    expect(returnContactText("Sun", "Sun", "conjunction", "en", true)).toBeUndefined();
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
});
