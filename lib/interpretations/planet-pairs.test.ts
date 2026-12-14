import { describe, expect, it } from "vitest";
import {
  GENERATIONAL_TEXT,
  PAIR_KEYS,
  pairCoreText,
  pairKey,
  pairTone,
  orderedPair,
  type PairTone,
} from "./planet-pairs";
import { PAIR_CORE } from "./planet-pairs-core";

const LANGUAGES = ["en", "es"] as const;
const TONES: PairTone[] = ["flowing", "tense"];
/** No "you" in English, and no tú, usted or their forms in Spanish: the texts are context-neutral. */
const SECOND_PERSON = { en: /\byou(r|rs|rself)?\b/i, es: /(?<!\p{L})(tú|tu|tus|te|ti|usted|ustedes)(?!\p{L})/iu };

describe("planet pairs", () => {
  it("names a pair in a fixed order, whichever planet comes first", () => {
    expect(pairKey("Moon", "Sun")).toBe("Sun-Moon");
    expect(pairKey("Sun", "Moon")).toBe("Sun-Moon");
    expect(pairKey("Venus", "Venus")).toBe("Venus-Venus");
    expect(orderedPair("Pluto", "Mars")).toEqual(["Mars", "Pluto"]);
  });

  it("has 49 pairs: all 55 but the 6 among Uranus, Neptune and Pluto", () => {
    expect(PAIR_KEYS).toHaveLength(49);
    expect(PAIR_KEYS).not.toContain("Neptune-Pluto");
    expect(PAIR_KEYS).toContain("Saturn-Pluto");
  });

  it.each(LANGUAGES)("has a core text in both tones for every pair in %s, with no second person", (language) => {
    expect(Object.keys(PAIR_CORE).sort()).toEqual([...PAIR_KEYS].sort());
    for (const key of PAIR_KEYS) {
      for (const tone of TONES) {
        const text = PAIR_CORE[key]?.[language][tone];
        expect(text?.trim(), `${key} ${tone}`).toBeTruthy();
        expect(text, `${key} ${tone}`).not.toMatch(SECOND_PERSON[language]);
        expect(text!.split(/\s+/).length, `${key} ${tone}`).toBeLessThanOrEqual(40);
      }
    }
  });

  it("reads trines and sextiles as flowing, squares and oppositions as tense, and conjunctions by their planets", () => {
    expect(pairTone("trine", "Saturn", "Pluto")).toBe("flowing");
    expect(pairTone("opposition", "Venus", "Jupiter")).toBe("tense");
    expect(pairTone("conjunction", "Venus", "Jupiter")).toBe("flowing");
    expect(pairTone("conjunction", "Moon", "Saturn")).toBe("tense");
    expect(pairTone("conjunction", "Mercury", "Pluto")).toBe("tense");
    // Mars meeting Venus, the Sun or the Moon is attraction; a hard aspect between them is still tense.
    expect(pairTone("conjunction", "Mars", "Venus")).toBe("flowing");
    expect(pairTone("conjunction", "Moon", "Mars")).toBe("flowing");
    expect(pairTone("square", "Venus", "Mars")).toBe("tense");
  });

  it("gives outer planets with each other the one generational line", () => {
    expect(pairCoreText("Neptune", "Pluto", "flowing", "en")).toBe(GENERATIONAL_TEXT.en);
    expect(pairCoreText("Uranus", "Uranus", "tense", "es")).toBe(GENERATIONAL_TEXT.es);
    expect(pairCoreText("Moon", "Sun", "tense", "en")).toBe(PAIR_CORE["Sun-Moon"]!.en.tense);
  });
});
