import { describe, expect, it } from "vitest";
import { chartView, DEFAULT_SETTINGS } from "@/lib/natal/view";
import { computeSolarReturn } from "./solar-return";
import { compareWithBirthChart } from "./solar-return-comparison";
import { returnOverlay } from "./solar-return-overlay";
import {
  buildSolarReturnSummaryPrompt,
  comparisonFacts,
  returnGlanceFacts,
  solarReturnSummaryCacheKey,
} from "./solar-return-summary";
import type { BirthData, ChartSettings } from "@/types";

const birth: BirthData = {
  birthDate: "1985-07-09",
  birthPlace: "Buenos Aires",
  birthTime: "15:20",
  lat: -34.6037,
  lon: -58.3816,
  timezone: "America/Argentina/Buenos_Aires",
};
const home = { lat: -34.6037, lon: -58.3816 };

const view = (place: typeof home | null = home, settings: ChartSettings = DEFAULT_SETTINGS) =>
  chartView(computeSolarReturn(birth, 2025, place).chart, settings);
const key = (year = 2025, place: typeof home | null = home, settings: ChartSettings = DEFAULT_SETTINGS) =>
  solarReturnSummaryCacheKey(birth, year, place, view(place, settings));

describe("solarReturnSummaryCacheKey", () => {
  it("keys on the year, the place and the house system used", () => {
    expect(key(2026)).not.toBe(key());
    expect(key(2025, { lat: 48.8566, lon: 2.3522 })).not.toBe(key());
    expect(key(2025, home, { houseSystem: "koch", nodeType: "true" })).not.toBe(key());
  });

  it("ignores the place label and rounds coordinates", () => {
    expect(solarReturnSummaryCacheKey({ ...birth, birthPlace: "x" }, 2025, home, view())).toBe(key());
    expect(key(2025, { lat: -34.60371, lon: -58.38161 })).toBe(key());
  });

  it("keys on language and wording", () => {
    expect(solarReturnSummaryCacheKey(birth, 2025, home, view(), "es")).not.toBe(key());
    expect(solarReturnSummaryCacheKey(birth, 2025, home, view(), "en", false)).not.toBe(key());
  });

  it("shares an entry for returns without a place", () => {
    expect(key(2025, null)).toBe(key(2025, null, { houseSystem: "koch", nodeType: "true" }));
  });
});

describe("buildSolarReturnSummaryPrompt", () => {
  it("lists the year, placements and aspects, with angles only when there is a place", () => {
    const prompt = buildSolarReturnSummaryPrompt(view(), 2025);
    expect(prompt).toContain("2025");
    expect(prompt).toMatch(/- Sun in Cancer, house \d+/);
    expect(prompt).toContain("Ascendant in");
    expect(prompt).toMatch(/orb \d/);
    expect(buildSolarReturnSummaryPrompt(view(null), 2025)).not.toContain("Ascendant in");
  });

  it("words the prompt for whoever the details are for", () => {
    expect(buildSolarReturnSummaryPrompt(view(), 2025)).toContain("The reader's solar return");
    expect(buildSolarReturnSummaryPrompt(view(), 2025, false)).toContain("This person's solar return");
  });

  it("reads the year against the birth chart when given the comparison", () => {
    const solarReturn = computeSolarReturn(birth, 2025, home);
    const shown = view();
    const overlay = returnOverlay(shown, compareWithBirthChart(birth, solarReturn.chart), DEFAULT_SETTINGS);
    const prompt = buildSolarReturnSummaryPrompt(shown, 2025, true, overlay);
    expect(prompt).toContain("Against the birth chart:");
    expect(prompt).toMatch(/The year's focus: the Sun in house \d+ of the solar return chart/);
    expect(prompt).toMatch(/Ascendant falls in house \d+ of the birth chart, its Midheaven in house \d+/);
    expect(prompt).toMatch(/Moon in house \d+/);
    expect(prompt).toMatch(/- solar return \w+ \w+ birth \w+ \(orb \d/);
    expect(buildSolarReturnSummaryPrompt(shown, 2025)).not.toContain("Against the birth chart");

    const untimed = { ...birth, birthTime: undefined };
    const untimedReturn = computeSolarReturn(untimed, 2025, home);
    const untimedView = chartView(untimedReturn.chart, DEFAULT_SETTINGS);
    const noHouses = returnOverlay(untimedView, compareWithBirthChart(untimed, untimedReturn.chart), DEFAULT_SETTINGS);
    const untimedPrompt = buildSolarReturnSummaryPrompt(untimedView, 2025, true, noHouses);
    expect(untimedPrompt).toContain("The birth chart has no houses");
    // The return's own angles and houses are hidden too, as on the page.
    expect(untimedPrompt).toContain("Birth time unknown: no ascendant or houses");
    expect(untimedPrompt).not.toMatch(/- Sun in \w+, house/);
    expect(untimedPrompt).not.toContain("Ascendant in");
    expect(untimedPrompt).toMatch(/The year's focus: .+ \(uncertain: birth time unknown/);
    expect(prompt).not.toContain("uncertain");
  });

  it("says when the birth chart's houses fell back to whole sign, near the poles", () => {
    const tromso = { ...birth, lat: 69.6492, lon: 18.9553, timezone: "Europe/Oslo" };
    const arctic = { lat: tromso.lat, lon: tromso.lon };
    const solarReturn = computeSolarReturn(tromso, 2025, arctic);
    const shown = chartView(solarReturn.chart, DEFAULT_SETTINGS);
    const overlay = returnOverlay(shown, compareWithBirthChart(tromso, solarReturn.chart), DEFAULT_SETTINGS);
    expect(overlay.natal.houses?.fallback).toBe(true);
    expect(buildSolarReturnSummaryPrompt(shown, 2025, true, overlay)).toContain("Birth chart houses: whole sign");
  });

  it("adds The year at a glance, with angles and houses only when the page has them", () => {
    const facts = returnGlanceFacts(view());
    expect(facts).toContain("- Chart ruler: Moon in Capricorn, solar return house 6.");
    expect(facts).toContain(
      "- Angular planets, the year's loudest: Moon on the Descendant (2.5°), Jupiter on the Ascendant (3.6°), Sun in solar return house 1, Pluto in solar return house 7."
    );
    expect(facts).toContain("- The Moon, the year's emotional focus, in solar return house 6.");
    expect(facts).toContain("- Element and modality balance: most weight in water (element), cardinal (modality).");
    expect(buildSolarReturnSummaryPrompt(view(), 2025)).toContain("The year at a glance:");
    const placeless = returnGlanceFacts(view(null));
    expect(placeless).not.toContain("Chart ruler");
    expect(placeless).not.toContain("Angular");
    expect(placeless).toContain("Element and modality balance");
  });

  it("names the return ruler's modern co-ruler, as the page does", () => {
    const years = Array.from({ length: 12 }, (_, i) => 2020 + i);
    const withCoRuler = years
      .map((year) => returnGlanceFacts(chartView(computeSolarReturn(birth, year, home).chart, DEFAULT_SETTINGS)))
      .filter((facts) => facts.includes("modern co-ruler"));
    expect(withCoRuler.length).toBeGreaterThan(0);
    for (const facts of withCoRuler) {
      expect(facts).toMatch(
        /- Chart ruler: \w+ in \w+, solar return house \d+; modern co-ruler (Pluto|Uranus|Neptune) in/
      );
    }
  });

  it("lists the key contacts first, marked, then the tightest, with repeated themes", () => {
    const solarReturn = computeSolarReturn(birth, 2025, home);
    const shown = view();
    const overlay = returnOverlay(shown, compareWithBirthChart(birth, solarReturn.chart), DEFAULT_SETTINGS);
    const facts = comparisonFacts(overlay);
    expect(overlay.keyContacts.length).toBeGreaterThan(0);
    const contacts = facts.split("then the tightest:\n")[1].split("\n\n")[0].split("\n");
    expect(contacts).toHaveLength(8);
    contacts.forEach((line, i) => expect(line.endsWith("(key contact)")).toBe(i < overlay.keyContacts.length));
    expect(contacts[0]).toBe("- solar return Venus conjunction birth Venus (orb 1.6°) (key contact)");
    expect(facts).not.toContain("solar return Sun conjunction birth Sun");
    expect(facts).toContain("- Birth houses holding 3 or more of the year's planets and angles: house 5.");

    const themed = comparisonFacts({
      ...overlay,
      repeatedThemes: [{ house: 5, sources: ["ascendant", "emphasis"] }],
      angleContacts: [{ id: "a", planet: "Mars", angle: "midheaven", aspect: { type: "opposition", orb: 1.2 } }],
    });
    expect(themed).toContain(
      "- Repeated theme, house 5: pointed at by the solar return Ascendant, 3 or more of the year's planets."
    );
    expect(themed).toContain(
      "Other solar return planets on the birth Ascendant or Midheaven (conjunct, or opposite):\n- solar return Mars opposition birth Midheaven (orb 1.2°)"
    );
  });

  it("never includes place names", () => {
    expect(buildSolarReturnSummaryPrompt(view(), 2025)).not.toContain("Buenos Aires");
  });
});
