import { describe, expect, it } from "vitest";
import { houseOf } from "@/lib/natal/angles";
import { chartView, DEFAULT_SETTINGS } from "@/lib/natal/view";
import { computeSolarReturn } from "./solar-return";
import { compareWithBirthChart } from "./solar-return-comparison";
import { angleContactOrb, findAngleContacts } from "@/lib/natal/angle-contacts";
import {
  emphasizedHouses,
  isReturnAngleContact,
  KEY_CONTACTS,
  repeatedThemes,
  returnContactScore,
  returnKeyContacts,
  returnOverlay,
  returnRuler,
  type ReturnAngleContact,
} from "./solar-return-overlay";
import type { BirthData, ChartSettings, CrossAspect } from "@/types";

const birth: BirthData = {
  birthDate: "1985-07-09",
  birthPlace: "Buenos Aires",
  birthTime: "15:20",
  lat: -34.6037,
  lon: -58.3816,
  timezone: "America/Argentina/Buenos_Aires",
};
const madrid = { lat: 40.4168, lon: -3.7038 };

function overlay(
  details: BirthData,
  place: typeof madrid | null = madrid,
  settings: ChartSettings = DEFAULT_SETTINGS,
  year = 2025
) {
  const solarReturn = computeSolarReturn(details, year, place);
  const view = chartView(solarReturn.chart, settings);
  return { view, overlay: returnOverlay(view, compareWithBirthChart(details, solarReturn.chart), settings) };
}

describe("returnOverlay", () => {
  it("places the return's angles and planets in the birth chart's houses, for the settings shown", () => {
    const { view, overlay: shown } = overlay(birth);
    const cusps = shown.natal.houses!.cusps;
    expect(shown.natal.houses?.system).toBe("placidus");
    expect(shown.anglesInNatal).toEqual({
      ascendant: houseOf(view.angles!.ascendant, cusps),
      midheaven: houseOf(view.angles!.midheaven, cusps),
    });
    expect(shown.planetsInNatal).toHaveLength(10);
    for (const { planet, house } of shown.planetsInNatal!) {
      expect(house).toBe(houseOf(view.planets.find((p) => p.planet === planet)!.longitude, cusps));
    }
    const wholeSign = overlay(birth, madrid, { houseSystem: "whole-sign", nodeType: "true" }).overlay;
    expect(wholeSign.natal.houses?.system).toBe("whole-sign");
  });

  it("reads the year's focus from the return Sun in the return's own houses", () => {
    const { view, overlay: shown } = overlay(birth);
    expect(shown.focusHouse).toBe(view.planets.find((p) => p.planet === "Sun")!.house);
  });

  it("has no birth chart houses without a birth time, and no focus or angles without a return place", () => {
    const untimed = overlay({ ...birth, birthTime: undefined }).overlay;
    expect(untimed.planetsInNatal).toBeUndefined();
    expect(untimed.anglesInNatal).toBeUndefined();
    expect(untimed.focusHouse).toBeDefined();

    const placeless = overlay(birth, null).overlay;
    expect(placeless.focusHouse).toBeUndefined();
    expect(placeless.anglesInNatal).toBeUndefined();
    expect(placeless.planetsInNatal).toHaveLength(10);
  });
});

const aspect = (returnPlanet: CrossAspect["returnPlanet"], natalPlanet: CrossAspect["natalPlanet"], orb = 1) =>
  ({
    id: `return-${returnPlanet}-conjunction-natal-${natalPlanet}`,
    returnPlanet,
    natalPlanet,
    aspect: { type: "conjunction", orb },
  }) as CrossAspect;
const onAngle = (planet: ReturnAngleContact["planet"], orb = 1): ReturnAngleContact => ({
  id: `year-${planet}-conjunction-birth-ascendant`,
  planet,
  angle: "ascendant",
  aspect: { type: "conjunction", orb },
});

describe("returnKeyContacts", () => {
  it("ranks by the shared weighting, not by orb alone", () => {
    const ranked = returnKeyContacts([aspect("Uranus", "Mercury", 0.1), aspect("Moon", "Venus", 3)], true);
    expect(ranked.map(({ id }) => id)).toEqual([
      "return-Moon-conjunction-natal-Venus",
      "return-Uranus-conjunction-natal-Mercury",
    ]);
  });

  it("weighs a planet on a birth angle as on the birth Sun", () => {
    expect(returnContactScore(onAngle("Venus"), true)).toBeCloseTo(returnContactScore(aspect("Venus", "Sun"), true), 0);
  });

  it("leaves out the year's Sun and outer-to-outer aspects", () => {
    expect(returnContactScore(aspect("Sun", "Mars"), true)).toBe(0);
    expect(returnContactScore(onAngle("Sun"), true)).toBe(0);
    expect(returnContactScore(aspect("Pluto", "Neptune"), true)).toBe(0);
    expect(returnKeyContacts([aspect("Sun", "Mars"), aspect("Pluto", "Neptune")], true)).toEqual([]);
  });

  it("counts a Moon calculated without a birth time half", () => {
    expect(returnContactScore(aspect("Moon", "Venus"), false)).toBeCloseTo(
      returnContactScore(aspect("Moon", "Venus"), true) / 2
    );
    expect(returnContactScore(onAngle("Moon"), false)).toBeCloseTo(returnContactScore(onAngle("Moon"), true) / 2);
  });
});

describe("emphasizedHouses and repeatedThemes", () => {
  it("emphasises a house with 3 or more bodies", () => {
    expect(emphasizedHouses([6, 6, 8, 6, 8, 1])).toEqual([6]);
  });

  it("names a house only when it comes up in more than one way", () => {
    expect(repeatedThemes({ focus: 10, ascendant: 10, emphasis: [3, 6], ruler: 6 })).toEqual([
      { house: 6, sources: ["emphasis", "ruler"] },
      { house: 10, sources: ["focus", "ascendant"] },
    ]);
    expect(repeatedThemes({ focus: 1, ascendant: 2, emphasis: [], ruler: 3 })).toEqual([]);
  });
});

describe("returnOverlay on a fixed return (Buenos Aires 1985, Madrid 2024)", () => {
  const { view, overlay: shown } = overlay(birth, madrid, DEFAULT_SETTINGS, 2024);

  it("finds the year's planets on the birth angles", () => {
    expect(shown.angleContacts?.map(({ id, aspect }) => [id, aspect.orb])).toEqual([
      ["year-Jupiter-opposition-birth-ascendant", 2.2],
      ["year-Moon-conjunction-birth-midheaven", 3.3],
    ]);
    expect(shown.angleContacts).toEqual(
      findAngleContacts(view.planets, shown.natal.angles!, angleContactOrb).map((contact) =>
        expect.objectContaining(contact)
      )
    );
  });

  it("ranks aspects and angle contacts together as key contacts", () => {
    expect(shown.keyContacts).toHaveLength(KEY_CONTACTS);
    expect(shown.keyContacts[0].id).toBe("year-Moon-conjunction-birth-midheaven");
    expect(shown.keyContacts.some(isReturnAngleContact)).toBe(true);
    expect(shown.keyContacts.some((c) => !isReturnAngleContact(c) && c.returnPlanet === "Sun")).toBe(false);
  });

  it("finds the emphasised birth houses, the ruler and the themes that repeat", () => {
    expect(shown.emphasizedHouses).toEqual([6, 8]);
    expect(shown.ruler).toEqual(returnRuler(view));
    expect(shown.ruler).toEqual({ planet: "Moon", house: 3 });
    // The 8th holds the year's Ascendant and two planets: emphasised, but the Ascendant alone doesn't make it repeat.
    expect(shown.anglesInNatal?.ascendant).toBe(8);
    expect(shown.repeatedThemes).toEqual([]);
  });

  it("doesn't count a Sun ruling the year's chart again as the year's focus (2004, Leo rising)", () => {
    const leoRising = overlay(birth, madrid, DEFAULT_SETTINGS, 2004).overlay;
    expect(leoRising.ruler).toEqual({ planet: "Sun", house: leoRising.focusHouse });
    expect(leoRising.repeatedThemes).toEqual([]);
  });

  it("repeats the year's focus when the return Ascendant falls in the same birth house (2025)", () => {
    expect(overlay(birth).overlay.repeatedThemes).toEqual([{ house: 10, sources: ["focus", "ascendant"] }]);
  });

  it("has no angle contacts, emphasis, ruler or themes without a birth time, and still ranks the aspects", () => {
    const untimed = overlay({ ...birth, birthTime: undefined }, madrid, DEFAULT_SETTINGS, 2024).overlay;
    expect(untimed.angleContacts).toBeUndefined();
    expect(untimed.emphasizedHouses).toBeUndefined();
    expect(untimed.ruler).toBeUndefined();
    expect(untimed.repeatedThemes).toEqual([]);
    expect(untimed.keyContacts.length).toBeGreaterThan(0);
    expect(untimed.keyContacts.every((c) => !isReturnAngleContact(c))).toBe(true);
  });
});
