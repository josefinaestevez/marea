import { describe, expect, it } from "vitest";
import { pairKey, type PairTone } from "./planet-pairs";
import { PAIR_CORE } from "./planet-pairs-core";
import { PERSONAL_PLANETS, SYNASTRY_PAIRS, synastryAngleText, synastryPairText } from "./synastry-pairs";
import type { AspectType, Planet } from "@/types";

const LANGUAGES = ["en", "es"] as const;
const TONES: PairTone[] = ["flowing", "tense"];
const SECOND_PERSON = { en: /\byou(r|rs|rself)?\b/i, es: /(?<!\p{L})(tú|tu|tus|te|ti|usted|ustedes)(?!\p{L})/iu };

const contact = (planetA: Planet, planetB: Planet, type: AspectType) => ({
  planetA,
  planetB,
  aspect: { type, orb: 1 },
});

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

  it("reads a heavy conjunction as tense, Mercury's too", () => {
    expect(synastryPairText(contact("Mercury", "Saturn", "conjunction"), "Ana", "Leo", "en")).toBe(
      PAIR_CORE["Mercury-Saturn"]!.en.tense
    );
  });

  it("falls back to the shared core, and to the generational line, where there is no personal text", () => {
    expect(synastryPairText(contact("Venus", "Saturn", "trine"), "Ana", "Leo", "es")).toBe(
      PAIR_CORE["Venus-Saturn"]!.es.flowing
    );
    expect(synastryPairText(contact("Saturn", "Moon", "conjunction"), "Ana", "Leo", "en")).toBe(
      PAIR_CORE["Moon-Saturn"]!.en.tense
    );
    expect(synastryPairText(contact("Neptune", "Pluto", "trine"), "Ana", "Leo", "en")).toMatch(/generation/);
  });
});

describe("planets on the other's angles (#312)", () => {
  it("name the planet's owner, what it brings and the area of the angle it stands on", () => {
    expect(
      synastryAngleText(
        { planet: "Neptune", angle: "midheaven", aspect: { type: "opposition", orb: 1 } },
        "Leo",
        "Ana",
        "en"
      )
    ).toBe(
      "Leo’s Neptune may bring dreams, empathy and idealism into the part of Ana’s chart about home, family and roots."
    );
    expect(
      synastryAngleText(
        { planet: "Venus", angle: "ascendant", aspect: { type: "conjunction", orb: 1 } },
        "Ana",
        "Leo",
        "es"
      )
    ).toBe(
      "Venus de Ana puede llevar afecto, placer y lo que se valora a lo que la carta de Leo dice sobre identidad, cuerpo y primera impresión."
    );
  });

  it.each(LANGUAGES)("never address the reader in %s", (language) => {
    for (const angle of ["ascendant", "midheaven"] as const) {
      for (const type of ["conjunction", "opposition"] as const) {
        const text = synastryAngleText({ planet: "Mars", angle, aspect: { type, orb: 1 } }, "Ana", "Leo", language);
        expect(text).not.toMatch(SECOND_PERSON[language]);
      }
    }
  });
});
