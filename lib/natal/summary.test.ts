import { describe, expect, it } from "vitest";
import { computeNatalChart } from "./chart";
import { keyAspects, natalAspectScore } from "./aspect-patterns";
import { balanceFact, buildNatalSummaryPrompt, natalChartFacts, natalSummaryCacheKey } from "./summary";
import { chartView, DEFAULT_SETTINGS } from "./view";
import type { ChartSettings, TransitRequest } from "@/types";

const input = {
  birthDate: "1985-07-09",
  birthPlace: "Buenos Aires",
  birthTime: "15:20",
  lat: -34.6037,
  lon: -58.3816,
};

describe("natalSummaryCacheKey", () => {
  const view = (i: TransitRequest, settings: ChartSettings = DEFAULT_SETTINGS) =>
    chartView(
      computeNatalChart({
        ...i,
        timezone: i.lat != null && i.lat > 60 ? "Europe/Oslo" : "America/Argentina/Buenos_Aires",
      }),
      settings
    );
  const key = (i: TransitRequest, settings: ChartSettings = DEFAULT_SETTINGS) =>
    natalSummaryCacheKey(i, view(i, settings));

  it("ignores the place label and rounds coordinates", () => {
    expect(key({ ...input, birthPlace: "x", lat: -34.60371 })).toBe(key(input));
    expect(key({ ...input, birthTime: undefined })).not.toBe(key(input));
  });

  it("includes the house system used and the node type", () => {
    expect(key(input, { houseSystem: "koch", nodeType: "true" })).not.toBe(key(input));
    expect(key(input, { houseSystem: "placidus", nodeType: "mean" })).not.toBe(key(input));
  });

  it("shares entries when the system used is the same", () => {
    const noTime = { ...input, birthTime: undefined };
    expect(key(noTime, { houseSystem: "koch", nodeType: "true" })).toBe(key(noTime));
    const tromso = { birthDate: "2000-01-01", birthTime: "12:00", birthPlace: "Tromsø", lat: 69.6492, lon: 18.9553 };
    const wholeSign = key(tromso, { houseSystem: "whole-sign", nodeType: "true" });
    expect(key(tromso, { houseSystem: "placidus", nodeType: "true" })).toBe(wholeSign);
    expect(key(tromso, { houseSystem: "koch", nodeType: "true" })).toBe(wholeSign);
    expect(key(tromso, { houseSystem: "porphyry", nodeType: "true" })).not.toBe(wholeSign);
  });
});

describe("buildNatalSummaryPrompt", () => {
  it("lists placements, angles and aspects", () => {
    const chart = computeNatalChart({ ...input, timezone: "America/Argentina/Buenos_Aires" });
    const prompt = buildNatalSummaryPrompt(chartView(chart, DEFAULT_SETTINGS));
    expect(prompt).toContain("House system: placidus.");
    expect(prompt).toMatch(/- True North Node in \w+, house \d+/);
    const koch = buildNatalSummaryPrompt(chartView(chart, { houseSystem: "koch", nodeType: "mean" }));
    expect(koch).toContain("House system: koch.");
    expect(koch).toContain("Mean North Node");
    expect(prompt).toMatch(/- Sun in Cancer, house \d+/);
    expect(prompt).toContain("Ascendant in Sagittarius");
    expect(prompt).toMatch(/orb \d/);
    expect(prompt).not.toContain("Buenos Aires");
  });

  it("says when the birth time is unknown", () => {
    const chart = computeNatalChart({ ...input, birthTime: undefined, timezone: "America/Argentina/Buenos_Aires" });
    expect(buildNatalSummaryPrompt(chartView(chart, DEFAULT_SETTINGS))).toContain("Birth time unknown");
  });
});

describe("what the page shows, in the prompt", () => {
  const chart = chartView(
    computeNatalChart({ ...input, timezone: "America/Argentina/Buenos_Aires" }),
    DEFAULT_SETTINGS
  );
  const untimed = chartView(
    computeNatalChart({ ...input, birthTime: undefined, timezone: "America/Argentina/Buenos_Aires" }),
    DEFAULT_SETTINGS
  );

  it("lists the key aspects first, marked, then the tightest of the rest", () => {
    const lines = natalChartFacts(chart).aspects.split("\n");
    const key = keyAspects(chart);
    expect(key.length).toBeGreaterThan(0);
    expect(lines).toHaveLength(8);
    key.forEach(({ planetA, planetB, aspect }, i) => {
      expect(lines[i]).toBe(`- ${planetA} ${aspect.type} ${planetB} (orb ${aspect.orb}°) (key aspect)`);
    });
    const rest = lines.slice(key.length);
    expect(rest.every((line) => !line.includes("key aspect"))).toBe(true);
    // Generational aspects (Neptune sextile Pluto here, the tightest) are left out, as from the ranking.
    expect(rest.join("\n")).not.toContain("Neptune sextile Pluto");
    const tightest = chart.aspects
      .filter((aspect) => !key.includes(aspect) && natalAspectScore(aspect, chart) > 0)
      .slice(0, rest.length);
    expect(rest).toEqual(
      tightest.map(({ planetA, planetB, aspect }) => `- ${planetA} ${aspect.type} ${planetB} (orb ${aspect.orb}°)`)
    );
  });

  it("adds the chart ruler, balance, patterns and dignities", () => {
    const prompt = buildNatalSummaryPrompt(chart);
    expect(prompt).toContain("What stands out:");
    expect(prompt).toContain("- Chart ruler (ruler of the Ascendant's sign): Jupiter in Aquarius, house 3");
    expect(prompt).toContain(
      "- Element and modality balance: most weight in fire (element), cardinal (modality); little earth (1 of 14)"
    );
    expect(prompt).toContain("- Aspect pattern, grand trine: Moon, Mercury, Uranus, all fire");
    expect(prompt).toContain("- Dignities: Mars in Cancer (fall); Pluto in Scorpio (domicile, modern rulers)");
    expect(prompt).toContain("marked key aspect");
  });

  it("leaves out the chart ruler without a birth time and marks Moon patterns uncertain", () => {
    const prompt = buildNatalSummaryPrompt(untimed);
    expect(prompt).not.toContain("Chart ruler");
    expect(prompt).not.toMatch(/Dignities:.*Moon in/);
    expect(prompt).toMatch(/Element and modality balance: .+/);
    const moonAspects = prompt.split("\n").filter((l) => /^- (Moon \w+ \w+|\w+ \w+ Moon) \(orb/.test(l));
    expect(moonAspects.length).toBeGreaterThan(0);
    for (const line of moonAspects) expect(line).toContain("(uncertain: birth time unknown)");
    for (const line of prompt.split("\n").filter((l) => l.startsWith("- Aspect pattern") && l.includes("Moon"))) {
      expect(line).toContain("(uncertain: birth time unknown)");
    }
  });
});

describe("balanceFact", () => {
  const balance = (elements: [number, number, number, number], modalities: [number, number, number]) => ({
    elements: { fire: elements[0], earth: elements[1], air: elements[2], water: elements[3] },
    modalities: { cardinal: modalities[0], fixed: modalities[1], mutable: modalities[2] },
    total: 12,
  });

  it("names a lean only when it is clear, and what is missing or scarce", () => {
    expect(balanceFact(balance([3, 3, 3, 3], [4, 4, 4]))).toBe("evenly spread");
    expect(balanceFact(balance([6, 1, 5, 0], [5, 4, 3]))).toBe(
      "most weight in fire (element), cardinal (modality); no water; little earth (1 of 12)"
    );
    // A tie for most weight still leans, unless every one ties.
    expect(balanceFact(balance([5, 5, 2, 0], [4, 4, 4]))).toBe("most weight in fire and earth (elements); no water");
  });
});

describe("buildNatalSummaryPrompt without a timezone", () => {
  it("does not claim the birth time is unknown", () => {
    const chart = computeNatalChart({ ...input, timezone: undefined });
    const prompt = buildNatalSummaryPrompt(chartView(chart, DEFAULT_SETTINGS));
    expect(prompt).toContain("Birthplace timezone unknown");
    expect(prompt).not.toContain("Birth time unknown");
  });
});
