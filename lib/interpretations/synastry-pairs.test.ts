import { describe, expect, it } from "vitest";
import { pairKey, type PairTone } from "./planet-pairs";
import { PAIR_CORE } from "./planet-pairs-core";
import { PERSONAL_PLANETS, SYNASTRY_PAIRS, synastryPairText, synastryTone } from "./synastry-pairs";
import type { AspectType, Planet, SynastryAspect, SynastryTheme } from "@/types";

const LANGUAGES = ["en", "es"] as const;
const TONES: PairTone[] = ["flowing", "tense"];
const SECOND_PERSON = { en: /\byou(r|rs|rself)?\b/i, es: /(?<!\p{L})(tú|tu|tus|te|ti|usted|ustedes)(?!\p{L})/iu };

const contact = (planetA: Planet, planetB: Planet, type: AspectType, theme: SynastryTheme = "support") =>
  ({ planetA, planetB, aspect: { type, orb: 1 }, theme }) satisfies Omit<SynastryAspect, "id">;

describe("personal synastry texts", () => {
  it.each(LANGUAGES)("cover the 15 pairs among the personal planets in %s, naming both people", (language) => {
    const keys = PERSONAL_PLANETS.flatMap((a, i) => PERSONAL_PLANETS.slice(i).map((b) => pairKey(a, b)));
    expect(keys).toHaveLength(15);
    expect(Object.keys(SYNASTRY_PAIRS).sort()).toEqual([...keys].sort());
    for (const key of keys) {
      for (const tone of TONES) {
        const text = SYNASTRY_PAIRS[key]![language][tone]("Ana", "Leo");
        expect(text, `${key} ${tone}`).toContain("Ana");
        expect(text, `${key} ${tone}`).toContain("Leo");
        expect(text, `${key} ${tone}`).not.toMatch(SECOND_PERSON[language]);
      }
    }
  });

  it("puts each name with its own planet, whichever chart the planet is in", () => {
    // Ana's Sun and Leo's Moon: Ana has the Sun's role.
    expect(synastryPairText(contact("Sun", "Moon", "trine"), "Ana", "Leo", "en")).toMatch(
      /^Ana’s sense of purpose and Leo’s/
    );
    // Ana's Moon and Leo's Sun: now Leo has it.
    expect(synastryPairText(contact("Moon", "Sun", "trine"), "Ana", "Leo", "en")).toMatch(
      /^Leo’s sense of purpose and Ana’s/
    );
  });

  it("reads a conjunction by its theme: an attraction is flowing, a friction tense", () => {
    expect(synastryTone(contact("Venus", "Mars", "conjunction", "attraction"))).toBe("flowing");
    expect(synastryTone(contact("Moon", "Saturn", "conjunction", "friction"))).toBe("tense");
    expect(synastryTone(contact("Venus", "Mars", "square", "attraction"))).toBe("tense");
  });

  it("falls back to the shared core, and to the generational line, where there is no personal text", () => {
    expect(synastryPairText(contact("Venus", "Saturn", "trine"), "Ana", "Leo", "es")).toBe(
      PAIR_CORE["Venus-Saturn"]!.es.flowing
    );
    expect(synastryPairText(contact("Saturn", "Moon", "conjunction", "friction"), "Ana", "Leo", "en")).toBe(
      PAIR_CORE["Moon-Saturn"]!.en.tense
    );
    expect(synastryPairText(contact("Neptune", "Pluto", "trine"), "Ana", "Leo", "en")).toMatch(/generation/);
  });
});
