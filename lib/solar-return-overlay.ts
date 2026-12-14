/**
 * The solar return against the birth chart as shown for the reader's settings: where the return's
 * angles and planets fall in the birth chart's houses, which of the return's own houses holds its Sun,
 * the strongest contacts between the two charts (the year's planets on the birth angles among them)
 * and the areas of life the year comes back to more than once (#208). Dependency-free, like
 * lib/natal/view.ts, so it runs in the browser (settings switch instantly, saved returns get it too)
 * and on the server (the summary prompt).
 */
import type { ChartSettings, ChartView, CrossAspect, Planet, SolarReturnComparison } from "@/types";
import { angleContactOrb, findAngleContacts, type AngleContact } from "@/lib/natal/angle-contacts";
import { houseOf } from "@/lib/natal/angles";
import { angleContactWeight, aspectWeight, isGenerational } from "@/lib/natal/aspect-weight";
import { toZodiacDegree } from "@/lib/natal/format";
import { comparisonOrb } from "@/lib/natal/orbs";
import { TRADITIONAL_RULERS } from "@/lib/natal/overview";
import { dependsOnBirthTime } from "@/lib/natal/time-sensitive";
import { chartView } from "@/lib/natal/view";
import { EMPHASIS, type ThemeSource } from "@/lib/solar-return-themes";

export { EMPHASIS, type ThemeSource };

/** How many contacts the key contacts show, at most; every aspect stays listed below them. */
export const KEY_CONTACTS = 5;

/** A year's planet on a birth chart angle: conjunct or opposite its Ascendant or Midheaven. */
export interface ReturnAngleContact extends AngleContact {
  id: string;
}

/** A contact the key contacts can show: a year's planet to a birth planet, or to a birth angle. */
export type ReturnKeyContact = CrossAspect | ReturnAngleContact;

export const isReturnAngleContact = (contact: ReturnKeyContact): contact is ReturnAngleContact => "angle" in contact;

/** A house the year points at in more than one way, with the ways, in ThemeSource order. */
export interface RepeatedTheme {
  house: number;
  sources: ThemeSource[];
}

/** The ruler of the return Ascendant's sign, and the house of the return chart it sits in. */
export interface ReturnRuler {
  planet: Planet;
  house: number;
}

export interface ReturnOverlay {
  /** The birth chart for the same settings. */
  natal: ChartView;
  /**
   * The house the return Sun falls in within the return chart, read as the year's focus. (In the
   * birth chart's houses it would always be the birth Sun's house: the return Sun is at the same degree.)
   */
  focusHouse?: number;
  /** The birth chart houses of the return's Ascendant and Midheaven: both charts need their angles. */
  anglesInNatal?: { ascendant: number; midheaven: number };
  /** The birth chart house of each return planet: the birth chart needs its houses. */
  planetsInNatal?: { planet: Planet; house: number }[];
  /** Birth houses holding EMPHASIS or more of the year's planets and angles, in house order. */
  emphasizedHouses?: number[];
  /** The year's planets on the birth angles, tightest first: the birth chart needs a birth time. */
  angleContacts?: ReturnAngleContact[];
  /** The strongest contacts, aspects and angle contacts, strongest first: at most KEY_CONTACTS. */
  keyContacts: ReturnKeyContact[];
  /** The return chart ruler: the return chart needs its angles and a birth time. */
  ruler?: ReturnRuler;
  /** Areas of life the year points at more than once, in house order: needs a birth time. */
  repeatedThemes: RepeatedTheme[];
  /** Every aspect, tightest first. */
  aspects: CrossAspect[];
}

/**
 * How strong a contact is, for ranking: its weight (lib/natal/aspect-weight.ts) with the comparison
 * orbs it was found with. A contact with a Moon calculated without a birth time counts half. Two kinds
 * score 0 because they say nothing about this year in particular: the year's Sun, which is back at the
 * birth Sun's degree and so makes the same contacts every year, and aspects between two outer planets,
 * which move so slowly that they repeat for years.
 */
export function returnContactScore(contact: ReturnKeyContact, timeKnown: boolean): number {
  const approximate = (...planets: Planet[]) => !timeKnown && dependsOnBirthTime(...planets);
  if ((isReturnAngleContact(contact) ? contact.planet : contact.returnPlanet) === "Sun") return 0;
  if (isReturnAngleContact(contact)) {
    const { planet, aspect } = contact;
    return angleContactWeight(planet, aspect, angleContactOrb(planet)) * (approximate(planet) ? 0.5 : 1);
  }
  const { returnPlanet, natalPlanet, aspect } = contact;
  if (isGenerational(returnPlanet, natalPlanet)) return 0;
  return (
    aspectWeight(returnPlanet, natalPlanet, aspect, comparisonOrb) * (approximate(returnPlanet, natalPlanet) ? 0.5 : 1)
  );
}

/** The strongest contacts, strongest first (tightest first on a tie), leaving out those that score 0. */
export function returnKeyContacts(contacts: ReturnKeyContact[], timeKnown: boolean, count = KEY_CONTACTS) {
  return contacts
    .map((contact) => ({ contact, score: returnContactScore(contact, timeKnown) }))
    .filter(({ score }) => score > 0)
    .sort((x, y) => y.score - x.score || x.contact.aspect.orb - y.contact.aspect.orb)
    .slice(0, count)
    .map(({ contact }) => contact);
}

/** The ruler of the return Ascendant's sign (traditional rulers) and its house in the return chart. */
export function returnRuler(returnChart: ChartView): ReturnRuler | undefined {
  if (!returnChart.angles) return undefined;
  const planet = TRADITIONAL_RULERS[toZodiacDegree(returnChart.angles.ascendant).sign];
  const house = returnChart.planets.find((p) => p.planet === planet)?.house;
  return house === undefined ? undefined : { planet, house };
}

/** Houses that hold EMPHASIS or more of the placed bodies, in house order. */
export function emphasizedHouses(houses: number[]): number[] {
  const counts = new Map<number, number>();
  for (const house of houses) counts.set(house, (counts.get(house) ?? 0) + 1);
  return [...counts.entries()]
    .filter(([, count]) => count >= EMPHASIS)
    .map(([house]) => house)
    .sort((x, y) => x - y);
}

/**
 * The houses that come up in more than one way: the return Sun's house (the year's focus), the birth
 * house of the return Ascendant, a birth house with EMPHASIS or more of the year's planets and the
 * return ruler's house. Repetition is
 * how solar returns are classically read. The house numbers stand for the same areas of life in both
 * charts.
 */
export function repeatedThemes(points: Partial<Record<ThemeSource, number | number[]>>): RepeatedTheme[] {
  const sources = new Map<number, ThemeSource[]>();
  for (const source of ["focus", "ascendant", "emphasis", "ruler"] as const) {
    for (const house of [points[source] ?? []].flat()) sources.set(house, [...(sources.get(house) ?? []), source]);
  }
  return [...sources.entries()]
    .filter(([, from]) => from.length > 1)
    .sort(([x], [y]) => x - y)
    .map(([house, from]) => ({ house, sources: from }));
}

export function returnOverlay(
  returnChart: ChartView,
  comparison: SolarReturnComparison,
  settings: ChartSettings
): ReturnOverlay {
  const natal = chartView(comparison.natal, settings);
  const cusps = natal.houses?.cusps;
  const focusHouse = returnChart.planets.find((p) => p.planet === "Sun")?.house;
  const anglesInNatal =
    cusps && returnChart.angles
      ? {
          ascendant: houseOf(returnChart.angles.ascendant, cusps),
          midheaven: houseOf(returnChart.angles.midheaven, cusps),
        }
      : undefined;
  const planetsInNatal =
    cusps && returnChart.planets.map(({ planet, longitude }) => ({ planet, house: houseOf(longitude, cusps) }));
  const emphasized =
    planetsInNatal &&
    emphasizedHouses([
      ...planetsInNatal.map(({ house }) => house),
      ...(anglesInNatal ? [anglesInNatal.ascendant, anglesInNatal.midheaven] : []),
    ]);
  const angleContacts =
    natal.angles &&
    findAngleContacts(returnChart.planets, natal.angles, angleContactOrb).map((contact) => ({
      id: `year-${contact.planet}-${contact.aspect.type}-birth-${contact.angle}`,
      ...contact,
    }));
  // Without a birth time the return moment, and so its angles and houses, can be hours off: no
  // ruler or repeated themes then, only the focus house with its own note.
  const timed = returnChart.birthTimeKnown;
  const ruler = timed ? returnRuler(returnChart) : undefined;
  // A theme needs two separate pointers. So the house the year's planets crowd counts their planets
  // only (the return Ascendant is a pointer of its own), and a Sun ruling the chart is the focus already.
  const crowded = planetsInNatal && emphasizedHouses(planetsInNatal.map(({ house }) => house));
  return {
    natal,
    ...(focusHouse && { focusHouse }),
    ...(anglesInNatal && { anglesInNatal }),
    ...(planetsInNatal && { planetsInNatal }),
    ...(emphasized && { emphasizedHouses: emphasized }),
    ...(angleContacts && { angleContacts }),
    keyContacts: returnKeyContacts([...comparison.aspects, ...(angleContacts ?? [])], timed),
    ...(ruler && { ruler }),
    repeatedThemes: timed
      ? repeatedThemes({
          focus: focusHouse,
          ascendant: anglesInNatal?.ascendant,
          emphasis: crowded,
          ruler: ruler?.planet === "Sun" ? undefined : ruler?.house,
        })
      : [],
    aspects: comparison.aspects,
  };
}
