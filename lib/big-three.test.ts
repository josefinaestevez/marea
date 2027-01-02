import { describe, expect, it } from "vitest";
import { BIG_THREE_POINTS, bigThreeText, MOON_HALF_DAY_DEGREES, moonAlternativeSign } from "./big-three";
import { bigThreeCopy } from "./big-three-copy";
import { ZODIAC_SIGNS } from "@josefinaestevez/astrology";
import type { ChartView } from "@/types";

const LANGUAGES = ["en", "es"] as const;

/** Words that address the reader, which someone else's wording leaves out (Spanish: the standalone ones). */
const ADDRESSES_READER = {
  en: /\byou(r|rs|rself)?\b/i,
  es: /(^|[^\p{L}])(tú|tu|tus|te|ti|contigo)(?![\p{L}])/iu,
};

/** A chart view with only the Moon, at this longitude. */
function moonAt(longitude: number, birthTimeKnown = false): ChartView {
  return { planets: [{ planet: "Moon", longitude, retrograde: false }], birthTimeKnown } as unknown as ChartView;
}

describe("bigThreeText", () => {
  it("has a text for every point and sign, in both languages and both wordings", () => {
    const texts = BIG_THREE_POINTS.flatMap((point) =>
      ZODIAC_SIGNS.flatMap((sign) =>
        LANGUAGES.flatMap((language) => [true, false].map((forSelf) => bigThreeText(point, sign, language, forSelf)))
      )
    );
    expect(texts).toHaveLength(3 * 12 * 2 * 2);
    for (const text of texts) {
      expect(text.length).toBeGreaterThan(80);
      expect(text).not.toMatch(/undefined|\$\{|\s{2}/);
      expect(text).toMatch(/[.?]$/);
    }
    // Every text is its own.
    expect(new Set(texts).size).toBe(texts.length);
  });

  it("keeps each text to two or three sentences", () => {
    for (const point of BIG_THREE_POINTS)
      for (const sign of ZODIAC_SIGNS)
        for (const language of LANGUAGES) {
          const sentences = bigThreeText(point, sign, language).split(/(?<=[.?])\s+/);
          expect(sentences.length, `${point} in ${sign} (${language})`).toBeGreaterThanOrEqual(2);
          expect(sentences.length, `${point} in ${sign} (${language})`).toBeLessThanOrEqual(3);
        }
  });

  it("addresses the reader only in the reader's own wording", () => {
    for (const point of BIG_THREE_POINTS)
      for (const sign of ZODIAC_SIGNS)
        for (const language of LANGUAGES) {
          const label = `${point} in ${sign} (${language})`;
          const own = bigThreeText(point, sign, language, true);
          const other = bigThreeText(point, sign, language, false);
          expect(own, label).not.toBe(other);
          if (language === "en") expect(own, label).toMatch(ADDRESSES_READER.en);
          expect(other, label).not.toMatch(ADDRESSES_READER[language]);
        }
  });

  it("words a known placement for the reader and for someone else", () => {
    expect(bigThreeText("Sun", "Gemini", "en")).toMatch(/^Curiosity may be close to the center of who you are/);
    expect(bigThreeText("Sun", "Gemini", "en", false)).toMatch(/^Curiosity may be close to the center of who they are/);
    expect(bigThreeText("Moon", "Pisces", "es")).toMatch(/^Puede que absorbas/);
    expect(bigThreeText("Moon", "Pisces", "es", false)).toMatch(/^Puede que absorba con facilidad las emociones de su/);
  });
});

describe("moonAlternativeSign", () => {
  it("names the neighbouring sign when the Moon was near a boundary at noon, without a birth time", () => {
    expect(moonAlternativeSign(moonAt(332))).toBe("Aquarius"); // 2° Pisces
    expect(moonAlternativeSign(moonAt(358))).toBe("Aries"); // 28° Pisces
    expect(moonAlternativeSign(moonAt(3))).toBe("Pisces"); // 3° Aries, across 0°
    expect(moonAlternativeSign(moonAt(30 - MOON_HALF_DAY_DEGREES + 0.1))).toBe("Taurus");
  });

  it("is null mid-sign or with a birth time", () => {
    expect(moonAlternativeSign(moonAt(345))).toBeNull(); // 15° Pisces
    expect(moonAlternativeSign(moonAt(30 + MOON_HALF_DAY_DEGREES))).toBeNull();
    expect(moonAlternativeSign(moonAt(332, true))).toBeNull();
  });
});

describe("bigThreeCopy", () => {
  it("heads each text with the point and sign", () => {
    expect(bigThreeCopy.en.heading("Sun", "Gemini")).toBe("Sun in Gemini");
    expect(bigThreeCopy.en.heading("ascendant", "Libra")).toBe("Libra rising");
    expect(bigThreeCopy.es.heading("Moon", "Piscis")).toBe("Luna en Piscis");
    expect(bigThreeCopy.es.heading("ascendant", "Libra")).toBe("Ascendente en Libra");
  });
});
