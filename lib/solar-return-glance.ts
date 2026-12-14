/**
 * The solar return's year at a glance (#207): the classic markers a return is read by. The return
 * Ascendant and its ruler, the planets on the angles, and the houses the year leans on, then the
 * element and modality balance (lib/natal/balance.ts). Worked out from the return's ChartView, so it
 * runs in the browser, follows the house system shown, and saved returns get it too.
 *
 * Everything tied to the angles and houses needs a return place, and a birth time: without one the
 * natal Sun, and so the return moment, is only known to about half a day, which turns the whole sky.
 */
import { findAngleContacts, type AngleContact } from "@/lib/natal/angle-contacts";
import { chartBalance, type Balance } from "@/lib/natal/balance";
import { bigThree, chartRuler, stelliums, type ChartRuler } from "@/lib/natal/overview";
import type { ChartView, Planet, ZodiacSign } from "@/types";

/** The angular houses: the 1st, 4th, 7th and 10th, which start at the four angles. */
export const ANGULAR_HOUSES: readonly number[] = [1, 4, 7, 10];

/**
 * How close to an angle, in degrees, a planet counts as on it even from the house before (a planet a
 * few degrees above the Ascendant sits in the 12th but is read as rising). A common return orb.
 */
export const ANGULAR_ORB = 5;

/** The four angles: the Ascendant and Midheaven, and the points opposite them. */
export type ReturnAngle = "ascendant" | "descendant" | "midheaven" | "ic";

export interface AngularPlanet {
  planet: Planet;
  /** The return house it sits in. */
  house: number;
  /** The angle it is within ANGULAR_ORB of, if any, and how far from it. */
  near?: { angle: ReturnAngle; orb: number };
}

export interface ReturnGlance {
  /** Why the angles and houses are missing: no return place, or no birth time. Null when they show. */
  missing: "place" | "birthTime" | null;
  /** The return Ascendant's sign. */
  ascendant: ZodiacSign | null;
  /** The planet ruling it, in its return sign and house. */
  ruler: ChartRuler | null;
  /** On the angles first, tightest first, then the rest of the angular houses' planets in house order. */
  angular: AngularPlanet[];
  /** The return houses of the Sun (the year's focus) and the Moon (its emotional focus). */
  sunHouse: number | null;
  moonHouse: number | null;
  /** Return houses holding three or more planets, in house order. */
  emphasised: { house: number; planets: Planet[] }[];
  /** Needs neither place nor birth time. */
  balance: Balance;
}

const angleName = ({ angle, aspect }: AngleContact): ReturnAngle =>
  angle === "ascendant"
    ? aspect.type === "conjunction"
      ? "ascendant"
      : "descendant"
    : aspect.type === "conjunction"
      ? "midheaven"
      : "ic";

/**
 * Planets in an angular house or within ANGULAR_ORB of an angle: the ones classic return readings weigh
 * most. Empty without houses.
 */
export function angularPlanets(chart: ChartView): AngularPlanet[] {
  if (!chart.angles || !chart.houses) return [];
  // Tightest first, so each planet keeps its closest angle.
  const near = new Map<Planet, AngleContact>();
  for (const contact of findAngleContacts(chart.planets, chart.angles, () => ANGULAR_ORB)) {
    if (!near.has(contact.planet)) near.set(contact.planet, contact);
  }
  const angular = chart.planets.flatMap(({ planet, house }): AngularPlanet[] => {
    if (house === undefined) return [];
    const contact = near.get(planet);
    if (!contact && !ANGULAR_HOUSES.includes(house)) return [];
    return [{ planet, house, ...(contact && { near: { angle: angleName(contact), orb: contact.aspect.orb } }) }];
  });
  return angular.sort((a, b) => {
    if (a.near && b.near) return a.near.orb - b.near.orb;
    if (a.near || b.near) return a.near ? -1 : 1;
    return a.house - b.house;
  });
}

export function returnGlance(chart: ChartView): ReturnGlance {
  const balance = chartBalance(chart);
  const missing = !chart.angles || !chart.houses ? "place" : !chart.birthTimeKnown ? "birthTime" : null;
  if (missing) {
    return {
      missing,
      ascendant: null,
      ruler: null,
      angular: [],
      sunHouse: null,
      moonHouse: null,
      emphasised: [],
      balance,
    };
  }
  const houseOf = (planet: Planet) => chart.planets.find((p) => p.planet === planet)?.house ?? null;
  return {
    missing,
    ascendant: bigThree(chart).ascendant ?? null,
    ruler: chartRuler(chart),
    angular: angularPlanets(chart),
    sunHouse: houseOf("Sun"),
    moonHouse: houseOf("Moon"),
    emphasised: stelliums(chart).flatMap((stellium) =>
      stellium.by === "house" ? [{ house: stellium.house, planets: stellium.planets }] : []
    ),
    balance,
  };
}
