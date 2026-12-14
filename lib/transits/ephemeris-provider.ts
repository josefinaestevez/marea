/**
 * Real ephemeris transit provider using the astronomy-engine library.
 * Calculates actual planetary positions for a given date and finds
 * aspects between transiting (current) planets and natal (birth) planets.
 *
 * Accuracy: ecliptic longitudes accurate to < 1° for all major planets.
 * Without birth time: local noon at the birthplace is assumed, so the true time is
 * within ±12h and the Moon (~12–15°/day) may be off by up to ~±6.5–7.5°.
 * With birth time + birthplace timezone: Moon is accurate to < 1°.
 */
import * as Astronomy from "astronomy-engine";
import type { Planet, PlanetPosition, AspectType, Transit, TransitResult, BirthData } from "@/types";
import { generateTransitDescription, generateTransitLabel, getIntensity } from "./interpretations";
import { zonedTimeToUtc } from "@/lib/geo/timezone";
import { ZODIAC_SIGNS } from "@/lib/zodiac";

// Map from our Planet type to astronomy-engine Body enum
export const PLANET_TO_BODY: Record<Planet, Astronomy.Body> = {
  Sun: Astronomy.Body.Sun,
  Moon: Astronomy.Body.Moon,
  Mercury: Astronomy.Body.Mercury,
  Venus: Astronomy.Body.Venus,
  Mars: Astronomy.Body.Mars,
  Jupiter: Astronomy.Body.Jupiter,
  Saturn: Astronomy.Body.Saturn,
  Uranus: Astronomy.Body.Uranus,
  Neptune: Astronomy.Body.Neptune,
  Pluto: Astronomy.Body.Pluto,
};

// Planets to calculate natal positions for (traditional + modern personal planets)
export const NATAL_PLANETS: Planet[] = ["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn"];

// All planets to use as transiting (includes outer/generational planets)
export const TRANSIT_PLANETS: Planet[] = [
  "Sun",
  "Moon",
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
  "Pluto",
];

// Aspect definitions: angle in degrees and maximum orb for a transit (Uranus, Neptune and Pluto get
// OUTER_PLANET_ORB instead). Transits use much tighter orbs than a birth chart: a transit is felt around
// the days it's exact, and wide orbs would list most of the sky.
export const ASPECTS: { type: AspectType; angle: number; orb: number }[] = [
  { type: "conjunction", angle: 0, orb: 3 },
  { type: "sextile", angle: 60, orb: 2 },
  { type: "square", angle: 90, orb: 3 },
  { type: "trine", angle: 120, orb: 3 },
  { type: "opposition", angle: 180, orb: 3 },
];

/** The slow outer planets stay near a point for months, so their transits count only within 2°. */
export const OUTER_PLANET_ORB = 2;
const OUTER_PLANETS: Planet[] = ["Uranus", "Neptune", "Pluto"];

/** Apparent geocentric ecliptic longitude, relative to the true equinox of date. */
export function getEclipticLongitude(body: Astronomy.Body, date: Date): number {
  const vector = Astronomy.GeoVector(body, date, true);
  return Astronomy.Ecliptic(vector).elon;
}

export function longitudeToPosition(planet: Planet, longitude: number): PlanetPosition {
  const signIndex = Math.floor(longitude / 30);
  const degreeInSign = longitude % 30;
  return {
    planet,
    longitude,
    sign: ZODIAC_SIGNS[signIndex],
    degreeInSign,
  };
}

export function getAngularDifference(lon1: number, lon2: number): number {
  let diff = Math.abs(lon1 - lon2);
  if (diff > 180) diff = 360 - diff;
  return diff;
}

/** The transit's aspect, if any; `maxOrb` caps every aspect's orb (the outer planets'). */
export function findAspect(lon1: number, lon2: number, maxOrb = Infinity) {
  const diff = getAngularDifference(lon1, lon2);
  for (const aspect of ASPECTS) {
    const orb = Math.abs(diff - aspect.angle);
    if (orb <= Math.min(aspect.orb, maxOrb)) {
      return { type: aspect.type, orb: Math.round(orb * 10) / 10 };
    }
  }
  return null;
}

/**
 * Construct the birth moment as a UTC Date.
 * - With time: converts local birth time to UTC using the birthplace timezone.
 * - Without time: defaults to local noon at the birthplace (Moon up to ~±6.5–7.5° off).
 */
export function buildBirthDate({ birthDate, birthTime = "12:00", timezone = "UTC" }: BirthData): Date {
  return zonedTimeToUtc(birthDate, birthTime, timezone);
}

export async function getTransits(birthData: BirthData, today: Date = new Date()): Promise<TransitResult> {
  const birthDate = buildBirthDate(birthData);

  // Calculate natal planetary positions (from birth date)
  const natalPositions: PlanetPosition[] = NATAL_PLANETS.map((planet) => {
    const lon = getEclipticLongitude(PLANET_TO_BODY[planet], birthDate);
    return longitudeToPosition(planet, lon);
  });

  // Calculate current (transiting) planetary positions
  const currentPositions: PlanetPosition[] = TRANSIT_PLANETS.map((planet) => {
    const lon = getEclipticLongitude(PLANET_TO_BODY[planet], today);
    return longitudeToPosition(planet, lon);
  });

  // Find all active aspects between transiting and natal planets
  const transits: Transit[] = [];

  for (const current of currentPositions) {
    for (const natal of natalPositions) {
      const maxOrb = OUTER_PLANETS.includes(current.planet) ? OUTER_PLANET_ORB : Infinity;
      const aspect = findAspect(current.longitude, natal.longitude, maxOrb);
      if (!aspect) continue;

      const id = `${current.planet}-${aspect.type}-${natal.planet}`;
      transits.push({
        id,
        transitPlanet: current.planet,
        natalPlanet: natal.planet,
        aspect,
        intensity: getIntensity(aspect.orb),
        label: generateTransitLabel(current.planet, aspect.type, natal.planet),
        description: generateTransitDescription(current.planet, natal.planet, aspect.type),
        transitPosition: current,
        natalPosition: natal,
      });
    }
  }

  // Sort: stronger (tighter orb) first, then by importance (outer planets first)
  const PLANET_WEIGHT: Record<Planet, number> = {
    Pluto: 10,
    Neptune: 9,
    Uranus: 8,
    Saturn: 7,
    Jupiter: 6,
    Mars: 5,
    Venus: 4,
    Mercury: 3,
    Sun: 2,
    Moon: 1,
  };

  transits.sort((a, b) => {
    if (a.intensity !== b.intensity) {
      const order = { strong: 0, moderate: 1, mild: 2 };
      return order[a.intensity] - order[b.intensity];
    }
    return PLANET_WEIGHT[b.transitPlanet] - PLANET_WEIGHT[a.transitPlanet];
  });

  return {
    transits,
    natalPositions,
    currentPositions,
    calculatedFor: today.toISOString(),
  };
}
