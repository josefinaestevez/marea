import { COMPARISON_ORBS, NATAL_ORBS } from "@josefinaestevez/astrology";
import { describe, expect, it } from "vitest";
import { compositeCopy } from "./composite-copy";
import { solarReturnCopy } from "./solar-return-copy";
import { synastryCopy } from "./synastry-copy";

/** Every "10°" a note states, in the order it states them. */
const degrees = (note: string) => [...note.matchAll(/(\d+)°/g)].map(([, n]) => Number(n));
const stated = (orbs: typeof NATAL_ORBS) => [
  orbs.conjunction.luminary,
  orbs.conjunction.other,
  orbs.sextile.luminary,
  orbs.sextile.other,
];

/** The notes name one orb for every aspect but the sextile, so the package's others must all agree with it. */
describe.each([
  ["birth chart", NATAL_ORBS],
  ["comparison", COMPARISON_ORBS],
])("the package's %s orbs", (_name, orbs) => {
  it("are the same for every aspect but the sextile", () => {
    for (const type of ["square", "trine", "opposition"] as const) expect(orbs[type]).toEqual(orbs.conjunction);
  });
});

describe.each(["en", "es"] as const)("the notes on orbs (%s)", (language) => {
  it("state the orbs the package finds the aspects with", () => {
    expect(degrees(compositeCopy[language].note)).toEqual(stated(NATAL_ORBS));
    expect(degrees(solarReturnCopy[language].compare.aspectsNote)).toEqual(stated(COMPARISON_ORBS));
    expect(degrees(synastryCopy[language].themesNote)).toEqual(stated(COMPARISON_ORBS));
  });
});

describe("the solar return's sentences around the package's results", () => {
  const { glance } = solarReturnCopy.en;

  it("name an angle and its orb only for a planet near one", () => {
    const role = "structure";
    expect(glance.angularText("Saturn", "4th", role, { angle: glance.angles.ic, orb: "0.2" })).toBe(
      "Saturn in the 4th house, 0.2° from the IC: structure."
    );
    expect(glance.angularText("Moon", "1st", role)).toBe("Moon in the 1st house: structure.");
  });

  it("join the planets of a crowded house", () => {
    expect(glance.emphasised(["Sun", "Mercury", "Jupiter"], "6th", "daily work")).toBe(
      "Sun, Mercury and Jupiter in the 6th house: extra weight on daily work."
    );
    expect(solarReturnCopy.es.glance.alsoEmphasised(["Venus"], "6.ª")).toContain("Venus también está en la casa 6.ª");
  });
});

describe("the wording around missing houses and saved people", () => {
  it.each(["en", "es"] as const)("says what is missing, the time or the place (%s)", (language) => {
    const [time, place] = {
      en: [/birth time/, /birthplace/],
      es: [/horas? de nacimiento/, /lugar(es)? de nacimiento/],
    }[language] as [RegExp, RegExp];
    for (const text of [
      synastryCopy[language].noHouses("Ana", false),
      compositeCopy[language].noHouses(false),
      solarReturnCopy[language].compare.noNatalHouses(false),
    ])
      expect(text).toMatch(time);
    for (const text of [
      synastryCopy[language].noHouses("Ana", true),
      compositeCopy[language].noHouses(true),
      solarReturnCopy[language].compare.noNatalHouses(true),
    ])
      expect(text).toMatch(place);
  });

  it.each([
    ["en", "Ana was added", "Ana and Leo were added"],
    ["es", "Ana", "Ana y Leo"],
  ] as const)("agrees with one person or two (%s)", (language, one, two) => {
    expect(synastryCopy[language].peopleAdded(["Ana"])).toContain(one);
    expect(synastryCopy[language].peopleAdded(["Ana", "Leo"])).toContain(two);
  });

  it.each([
    ["en", "1 aspect", "All 3 aspects"],
    ["es", "1 aspecto", "Los 3 aspectos"],
  ] as const)("counts one aspect or several (%s)", (language, one, several) => {
    expect(compositeCopy[language].allAspects(1)).toBe(one);
    expect(compositeCopy[language].allAspects(3)).toBe(several);
  });
});
