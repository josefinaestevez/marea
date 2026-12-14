import { describe, expect, it } from "vitest";
import { computeNatalChart } from "@/lib/natal/chart";
import { chartView, DEFAULT_SETTINGS } from "@/lib/natal/view";
import { computeSolarReturn } from "@/lib/solar-return";
import { MOON_NEED, SUN_GIST } from "@/lib/glossary";
import { startHereCopy } from "@/lib/start-here-copy";
import { chartStart, leaningElement, returnStart } from "@/lib/start-here";
import { ZODIAC_SIGNS } from "@/lib/zodiac";
import type { BirthData } from "@/types";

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
    for (const table of [SUN_GIST, MOON_NEED]) {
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

describe("chartStart", () => {
  it("reads the Sun, Moon and Ascendant with a birth time", () => {
    const { takeaways, prompt } = chartStart(natal(birth), "en", true);
    expect(takeaways.map((t) => t.label)).toEqual(["Sun in Gemini", "Moon in Pisces", "Gemini rising"]);
    expect(takeaways[0].text).toBe(`At heart, you may be drawn to ${SUN_GIST.Gemini.en}.`);
    expect(takeaways[2].text).toBe("At first, you may come across with curiosity and a light touch.");
    expect(prompt).toMatch(/\?$/);
  });

  it("uses the element the chart leans toward in place of the Ascendant without a birth time", () => {
    const chart = natal(noTime);
    const { takeaways } = chartStart(chart, "es", true);
    expect(takeaways).toHaveLength(leaningElement(chart) ? 3 : 2);
    expect(takeaways.some((t) => t.label.includes("Ascendente"))).toBe(false);
  });

  it("leaves out the question and the reader's wording on someone else's chart", () => {
    for (const language of LANGUAGES) {
      const { takeaways, prompt } = chartStart(natal(birth), language, false);
      expect(prompt).toBeNull();
      for (const { text } of takeaways) expect(text).not.toMatch(ADDRESSES_READER[language]);
    }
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
