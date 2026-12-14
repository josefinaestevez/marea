import { describe, expect, it } from "vitest";
import { dignityLabel, placementLine } from "./placement-copy";
import { PLANET_ROLES, SIGN_STYLES } from "./glossary";
import { NATAL_PLANETS } from "./transits/ephemeris-provider";
import { ZODIAC_SIGNS } from "./zodiac";

const LANGUAGES = ["en", "es"] as const;
const SECOND_PERSON = {
  en: /\byou(r|rs)?\b/i,
  es: /(?<!\p{L})(tú|tu|tus|te|ti|valoras|muestras)(?!\p{L})/iu,
};

describe("placementLine", () => {
  it("composes the planet's role, the sign's style and the house's area of life in English", () => {
    expect(placementLine({ planet: "Venus", sign: "Aries", house: 5 }, "en")).toBe(
      "Venus in Aries in the 5th house: affection, pleasure and what is valued, expressed directly and boldly, in the area of creativity, play and romance."
    );
  });

  it("composes it in Spanish", () => {
    expect(placementLine({ planet: "Venus", sign: "Aries", house: 5 }, "es")).toBe(
      "Venus en Aries en la casa 5.ª: afecto, placer y lo que se valora, con un estilo directo y audaz, en el área de creatividad, juego y romance."
    );
  });

  it("leaves out the house without a birth time", () => {
    expect(placementLine({ planet: "Moon", sign: "Pisces" }, "en")).toBe(
      "Moon in Pisces: feelings, needs and comfort, expressed gently and imaginatively."
    );
    expect(placementLine({ planet: "Moon", sign: "Pisces" }, "es")).toBe(
      "Luna en Piscis: emociones, necesidades y bienestar, con un estilo delicado e imaginativo."
    );
  });

  it("frames the line as the year's in a solar return", () => {
    expect(placementLine({ planet: "Saturn", sign: "Aries", house: 4 }, "en", true, true)).toMatch(
      /^This year's Saturn in Aries in the 4th house: structure, commitment and responsibility, /
    );
    expect(placementLine({ planet: "Moon", sign: "Pisces" }, "es", true, true)).toBe(
      "Luna del año en Piscis: emociones, necesidades y bienestar, con un estilo delicado e imaginativo."
    );
  });

  it.each(LANGUAGES)("words the house for the reader or for someone else in %s", (language) => {
    const self = placementLine({ planet: "Sun", sign: "Leo", house: 2 }, language, true);
    const other = placementLine({ planet: "Sun", sign: "Leo", house: 2 }, language, false);
    expect(self).toMatch(SECOND_PERSON[language]);
    expect(other).not.toMatch(SECOND_PERSON[language]);
    expect(other).toContain(language === "en" ? "personal values" : "valores personales");
  });

  it.each(LANGUAGES)("has a line for every planet in every sign and house in %s", (language) => {
    for (const planet of NATAL_PLANETS) {
      for (const sign of ZODIAC_SIGNS) {
        for (let house = 1; house <= 12; house++) {
          const line = placementLine({ planet, sign, house }, language, false);
          expect(line).toContain(PLANET_ROLES[planet][language]);
          expect(line).toContain(SIGN_STYLES[sign][language]);
          expect(line, `${planet} ${sign} ${house}`).not.toMatch(SECOND_PERSON[language]);
          expect(line).not.toMatch(/undefined|\s{2}/);
        }
      }
    }
  });
});

describe("dignityLabel", () => {
  it("names each dignity in both languages, and marks the modern ones", () => {
    expect(dignityLabel({ kind: "domicile" }, "en")).toBe("Domicile");
    expect(dignityLabel({ kind: "fall" }, "es")).toBe("Caída");
    expect(dignityLabel({ kind: "detriment" }, "es")).toBe("Exilio");
    expect(dignityLabel({ kind: "domicile", modern: true }, "en")).toBe("Modern domicile");
    expect(dignityLabel({ kind: "detriment", modern: true }, "es")).toBe("Exilio moderno");
  });
});
