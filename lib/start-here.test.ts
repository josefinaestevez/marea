import { describe, expect, it } from "vitest";
import { computeNatalChart } from "@/lib/natal/chart";
import { chartView, DEFAULT_SETTINGS } from "@/lib/natal/view";
import { computeSolarReturn } from "@/lib/solar-return";
import { bigThreeText } from "@/lib/big-three";
import { MOON_NEED } from "@/lib/glossary";
import { startHereCopy } from "@/lib/start-here-copy";
import { chartOpening, returnStart, transitStart } from "@/lib/start-here";
import { pickReflectionPrompt } from "@/lib/reflection-prompt";
import { translations } from "@/lib/translations";
import { ZODIAC_SIGNS } from "@/lib/zodiac";
import type { AspectType, BirthData, Planet, Transit } from "@/types";

const LANGUAGES = ["en", "es"] as const;

/** Words that address the reader, which someone else's wording leaves out (Spanish: the standalone ones). */
const ADDRESSES_READER = {
  en: /\byou(r|rs|rself)?\b/i,
  es: /(^|[^\p{L}])(tú|tu|tus|te|ti|contigo|necesites|recibas|sentirte|te muestres)(?![\p{L}])/iu,
};

const birth: BirthData = {
  birthDate: "1990-06-15",
  birthTime: "08:15",
  birthPlace: "Buenos Aires",
  lat: -34.6037,
  lon: -58.3816,
  timezone: "America/Argentina/Buenos_Aires",
};
const noTime: BirthData = { ...birth, birthTime: undefined };
const natal = (data: BirthData) => chartView(computeNatalChart(data), DEFAULT_SETTINGS);
const year = (data: BirthData, place: { lat: number; lon: number } | null) =>
  chartView(computeSolarReturn(data, 2025, place).chart, DEFAULT_SETTINGS);

describe("sign phrases", () => {
  it("cover every sign in both languages, without addressing anyone", () => {
    for (const table of [MOON_NEED]) {
      for (const sign of ZODIAC_SIGNS) {
        for (const language of LANGUAGES) {
          const phrase = table[sign][language];
          expect(phrase.length).toBeGreaterThan(10);
          expect(phrase).not.toMatch(ADDRESSES_READER[language]);
        }
      }
    }
  });
});

describe("startHereCopy", () => {
  it("gives each element its article in Spanish", () => {
    expect(startHereCopy.es.leanLabel("earth")).toBe("Predomina la tierra");
    expect(startHereCopy.es.leanLabel("water")).toBe("Predomina el agua");
    expect(startHereCopy.en.leanLabel("earth")).toBe("Leaning toward earth");
  });
});

describe("chartOpening", () => {
  it("reads the Sun, Moon and Ascendant with their full texts, said once (#339)", () => {
    const { bigThree, prompt } = chartOpening(natal(birth), "en", true);
    expect(bigThree.map((b) => b.label)).toEqual(["Sun in Gemini", "Moon in Pisces", "Gemini rising"]);
    expect(bigThree.map((b) => b.text)).toEqual([
      bigThreeText("Sun", "Gemini", "en"),
      bigThreeText("Moon", "Pisces", "en"),
      bigThreeText("ascendant", "Gemini", "en"),
    ]);
    expect(bigThree.every((b) => b.moonMayDiffer === undefined)).toBe(true);
    expect(prompt).toMatch(/\?$/);
  });

  it("leaves out the Ascendant without a birth time", () => {
    const { bigThree } = chartOpening(natal(noTime), "es", true);
    expect(bigThree.map((b) => b.point)).toEqual(["Sun", "Moon"]);
  });

  it("leaves out the question and the reader's wording on someone else's chart", () => {
    for (const language of LANGUAGES) {
      const { bigThree, prompt } = chartOpening(natal(birth), language, false);
      expect(prompt).toBeNull();
      for (const { text } of bigThree) expect(text).not.toMatch(ADDRESSES_READER[language]);
    }
  });

  it("notes a Moon that may have been in another sign", () => {
    // 16 June 1990 without a time: the noon Moon is late in Pisces, so it may have been in Aries.
    const chart = natal({ ...noTime, birthDate: "1990-06-16", lat: 48.8566, lon: 2.3522, timezone: "Europe/Paris" });
    const { bigThree } = chartOpening(chart, "en", true);
    expect(bigThree[1].moonMayDiffer).toMatch(/Aries/);
    expect(bigThree[0].moonMayDiffer).toBeUndefined();
  });
});

describe("returnStart", () => {
  it("reads the year's Sun and Moon houses and its Ascendant", () => {
    const { takeaways, prompt } = returnStart(year(birth, { lat: -34.6037, lon: -58.3816 }), "en", true);
    expect(takeaways.map((t) => t.label)).toEqual([
      "Sun in the 6th house",
      "Capricorn rising this year",
      "Moon in the 1st house",
    ]);
    expect(takeaways[0].text).toBe(startHereCopy.en.yearFocus("daily work, routines and health"));
    expect(prompt).toContain("daily work, routines and health");
  });

  it("falls back to the year's Moon and lean without a birth time", () => {
    const { takeaways, prompt } = returnStart(year(noTime, null), "es", true);
    expect(takeaways[0].label).toMatch(/^Luna en .+ este año$/);
    expect(prompt).toBe(startHereCopy.es.yearPromptNoHouses);
  });

  it("leaves out the question and the reader's wording on someone else's year", () => {
    for (const language of LANGUAGES) {
      for (const chart of [year(birth, { lat: -34.6037, lon: -58.3816 }), year(noTime, null)]) {
        const { takeaways, prompt } = returnStart(chart, language, false);
        expect(prompt).toBeNull();
        for (const { text } of takeaways) expect(text).not.toMatch(ADDRESSES_READER[language]);
      }
    }
  });
});

describe("transitStart", () => {
  const position = { longitude: 0, sign: "Aries", degreeInSign: 0 } as const;
  const transit = (transitPlanet: Planet, type: AspectType, natalPlanet: Planet): Transit => ({
    id: `${transitPlanet}-${type}-${natalPlanet}`,
    transitPlanet,
    natalPlanet,
    aspect: { type, orb: 1 },
    intensity: "moderate",
    label: `${transitPlanet} ${type} natal ${natalPlanet}`,
    description: "",
    transitPosition: { ...position, planet: transitPlanet },
    natalPosition: { ...position, planet: natalPlanet },
  });
  const ranked = [
    transit("Saturn", "square", "Sun"),
    transit("Moon", "conjunction", "Moon"),
    transit("Jupiter", "trine", "Venus"),
    transit("Mars", "sextile", "Mercury"),
  ];

  it("reads the three main transits under their cards' labels, with the day's question", () => {
    for (const language of LANGUAGES) {
      const { takeaways, prompt } = transitStart(ranked, true, language, true);
      expect(takeaways).toHaveLength(3);
      expect(takeaways[0].label).toBe(translations[language].transitCard.label(ranked[0]));
      expect(prompt).toBe(pickReflectionPrompt(ranked, language));
    }
    expect(transitStart(ranked, true, "en", true).takeaways.map(({ text }) => text)).toEqual([
      "Limits, tests and a call to commit may rub against your sense of who you are and where you’re heading. It’s a theme for weeks or months.",
      "A passing mood lands right on your feelings and what makes you feel safe. It passes within hours.",
      "Growth, openings and optimism can support the way you love and what you value. It’s a theme for weeks or months.",
    ]);
    expect(transitStart(ranked, true, "es", true).takeaways[1].text).toBe(
      "Un estado de ánimo pasajero llega de lleno a lo que sientes y lo que te da seguridad. Pasa en unas horas."
    );
  });

  it("marks transits to the natal Moon approximate without a birth time", () => {
    const { takeaways } = transitStart(ranked, false, "en", true);
    expect(takeaways.map(({ approximate }) => Boolean(approximate))).toEqual([false, true, false]);
  });

  it("speaks about someone else's reading without addressing the reader, and asks no question", () => {
    for (const language of LANGUAGES) {
      const { takeaways, prompt } = transitStart(ranked, true, language, false);
      expect(prompt).toBeNull();
      for (const { text } of takeaways) expect(text).not.toMatch(ADDRESSES_READER[language]);
    }
  });

  it("still asks the day's question when there are no transits", () => {
    expect(transitStart([], true, "en", true)).toEqual({ takeaways: [], prompt: pickReflectionPrompt([], "en") });
  });
});
