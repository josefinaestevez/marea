import { describe, expect, it } from "vitest";
import {
  chartApproximate,
  chartSection,
  natalPositionsSection,
  returnPlanetsSection,
  transitsSection,
} from "./explain-sections";
import { computeNatalChart } from "@/lib/natal/chart";
import { toZodiacDegree } from "@/lib/natal/format";
import { chartView, DEFAULT_SETTINGS } from "@/lib/natal/view";
import type { BirthData, ChartView, NodeContact, Planet, PlanetPosition, Transit } from "@/types";

const timed: BirthData = {
  birthDate: "1990-06-15",
  birthTime: "14:30",
  birthPlace: "Paris",
  lat: 48.8566,
  lon: 2.3522,
  timezone: "Europe/Paris",
};
const untimed: BirthData = { ...timed, birthTime: undefined };

const withTime = chartView(computeNatalChart(timed), DEFAULT_SETTINGS);
const withoutTime = chartView(computeNatalChart(untimed), DEFAULT_SETTINGS);

const position = (planet: Planet, longitude = 0): PlanetPosition => ({
  planet,
  longitude,
  sign: "Aries",
  degreeInSign: longitude,
});

const transit = (natalPlanet: Planet): Transit => ({
  id: `Saturn-square-${natalPlanet}`,
  transitPlanet: "Saturn",
  natalPlanet,
  aspect: { type: "square", orb: 1.2 },
  intensity: "strong",
  label: "",
  description: "",
  transitPosition: position("Saturn"),
  natalPosition: position(natalPlanet),
});

describe("transitsSection", () => {
  it("says whether the cards have houses", () => {
    expect(transitsSection([transit("Sun")], true, true)).toEqual({
      kind: "transits",
      hasHouses: true,
      approximate: false,
    });
    expect(transitsSection([transit("Sun")], false, true)).toMatchObject({ hasHouses: false });
  });

  it("is approximate only when a card is to a time-sensitive natal body without a birth time", () => {
    expect(transitsSection([transit("Sun"), transit("Moon")], false, false)).toMatchObject({ approximate: true });
    expect(transitsSection([transit("Sun")], false, false)).toMatchObject({ approximate: false });
    expect(transitsSection([transit("Moon")], true, true)).toMatchObject({ approximate: false });
    // Unknown (e.g. an older saved reading) isn't flagged.
    expect(transitsSection([transit("Moon")], true)).toMatchObject({ approximate: false });
  });
});

describe("natalPositionsSection", () => {
  it("says whether there are transits", () => {
    expect(natalPositionsSection([transit("Sun")], [], true)).toMatchObject({ hasTransits: true });
    expect(natalPositionsSection([], [], true)).toMatchObject({ hasTransits: false });
  });

  it("is approximate without a birth time when the positions include the Moon", () => {
    expect(natalPositionsSection([], [position("Sun"), position("Moon")], false)).toMatchObject({ approximate: true });
    expect(natalPositionsSection([], [position("Sun"), position("Venus")], false)).toMatchObject({
      approximate: false,
    });
    expect(natalPositionsSection([], [position("Moon")], true)).toMatchObject({ approximate: false });
    expect(natalPositionsSection([], [position("Moon")])).toMatchObject({ approximate: false });
  });
});

describe("chartApproximate", () => {
  it("is true only without a birth time and for a body that depends on it", () => {
    expect(chartApproximate(withoutTime, "Moon")).toBe(true);
    expect(chartApproximate(withoutTime, "Sun", "Moon")).toBe(true);
    expect(chartApproximate(withoutTime, "Sun", "Venus")).toBe(false);
    expect(chartApproximate(withTime, "Moon")).toBe(false);
  });
});

describe("chartSection", () => {
  it("gives a chart without a birth time no houses or angles, and marks it approximate", () => {
    expect(withoutTime.houses).toBeUndefined();
    expect(chartSection(withoutTime, { kind: "wheel" })).toEqual({
      kind: "wheel",
      hasHouses: false,
      approximate: true,
    });
    expect(chartSection(withoutTime, { kind: "houses" })).toBeUndefined();
    expect(chartSection(withoutTime, { kind: "angles" })).toBeUndefined();
  });

  it("gives a timed chart its houses and angles", () => {
    expect(chartSection(withTime, { kind: "wheel" })).toEqual({ kind: "wheel", hasHouses: true, approximate: false });
    expect(chartSection(withTime, { kind: "houses" })).toEqual({ kind: "houses", system: "placidus" });
    expect(chartSection(withTime, { kind: "angles" })).toEqual({
      kind: "angles",
      ascendant: toZodiacDegree(withTime.angles!.ascendant).sign,
      midheaven: toZodiacDegree(withTime.angles!.midheaven).sign,
    });
  });

  it("follows the chosen house system", () => {
    const wholeSign = chartView(computeNatalChart(timed), { ...DEFAULT_SETTINGS, houseSystem: "whole-sign" });
    expect(chartSection(wholeSign, { kind: "houses" })).toEqual({ kind: "houses", system: "whole-sign" });
  });

  it("describes the list of planets: houses, retrograde planets and a missing birth time", () => {
    expect(chartSection(withTime, { kind: "planets" })).toEqual({
      kind: "planets",
      hasHouses: true,
      retrograde: withTime.planets.some((p) => p.retrograde),
      nodeType: "true",
      approximate: false,
    });
    expect(chartSection(withoutTime, { kind: "planets" })).toMatchObject({ hasHouses: false, approximate: true });

    // The nodes close the list, so its explanation names the node type (#345).
    const mean = chartView(computeNatalChart(timed), { ...DEFAULT_SETTINGS, nodeType: "mean" });
    expect(chartSection(mean, { kind: "planets" })).toMatchObject({ nodeType: "mean" });
  });

  it("reads a solar return's list for the year, with its houses only with a birth time (#347)", () => {
    expect(returnPlanetsSection(withTime)).toMatchObject({ kind: "planets", year: true, hasHouses: true });
    expect(returnPlanetsSection(withoutTime)).toMatchObject({ year: true, hasHouses: false, approximate: false });
  });

  it("counts the aspects and node contacts together", () => {
    const section = chartSection(withTime, { kind: "aspects" });
    expect(section).toEqual({
      kind: "aspects",
      count: withTime.aspects.length + withTime.nodes.contacts.length,
      approximate: false,
    });
  });

  it("marks the aspects approximate without a birth time when one involves the Moon", () => {
    const noMoon: ChartView = {
      ...withoutTime,
      aspects: withoutTime.aspects.filter((a) => a.planetA !== "Moon" && a.planetB !== "Moon"),
      nodes: { ...withoutTime.nodes, contacts: withoutTime.nodes.contacts.filter((c) => c.planet !== "Moon") },
    };
    const moonAspect = withoutTime.aspects.find((a) => a.planetA === "Moon" || a.planetB === "Moon");
    const moonContact: NodeContact = { id: "Moon-North Node", planet: "Moon", node: "North Node", orb: 1 };

    expect(chartSection(noMoon, { kind: "aspects" })).toMatchObject({ approximate: false });
    expect(moonAspect).toBeDefined();
    expect(chartSection({ ...noMoon, aspects: [moonAspect!] }, { kind: "aspects" })).toMatchObject({
      count: 1 + noMoon.nodes.contacts.length,
      approximate: true,
    });
    expect(
      chartSection({ ...noMoon, aspects: [], nodes: { ...noMoon.nodes, contacts: [moonContact] } }, { kind: "aspects" })
    ).toEqual({ kind: "aspects", count: 1, approximate: true });
  });
});
