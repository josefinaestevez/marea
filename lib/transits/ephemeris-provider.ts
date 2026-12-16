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
import { generateTransitDescription, generateTransitLabel } from "./interpretations";
import { zonedTimeToUtc } from "@/lib/geo/timezone";
import { ZODIAC_SIGNS } from "@/lib/zodiac";
import { rankTransits, transitIntensity, transitOrb } from "./rank";
import { transitTiming } from "./timing";
import { computeAnglesAndHouses } from "@/lib/natal/houses";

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
// 2° at most, transitOrb in ./rank). Transits use much tighter orbs than a birth chart: a transit is felt
// around the days it's exact, and wide orbs would list most of the sky.
export const ASPECTS: { type: AspectType; angle: number; orb: number }[] = [
  { type: "conjunction", angle: 0, orb: transitOrb("Sun", "conjunction") },
  { type: "sextile", angle: 60, orb: transitOrb("Sun", "sextile") },
  { type: "square", angle: 90, orb: transitOrb("Sun", "square") },
  { type: "trine", angle: 120, orb: transitOrb("Sun", "trine") },
  { type: "opposition", angle: 180, orb: transitOrb("Sun", "opposition") },
];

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

const RETROGRADE_STEP_MS = 6 * 3_600_000;

/**
 * True when the planet's longitude is decreasing at `date`, i.e. it appears
 * to move backwards through the zodiac. The Sun and Moon never do.
 */
export function isRetrograde(planet: Planet, date: Date): boolean {
  if (planet === "Sun" || planet === "Moon") return false;
  const body = PLANET_TO_BODY[planet];
  const before = getEclipticLongitude(body, new Date(date.getTime() - RETROGRADE_STEP_MS));
  const after = getEclipticLongitude(body, new Date(date.getTime() + RETROGRADE_STEP_MS));
  let motion = after - before;
  if (motion > 180) motion -= 360;
  if (motion < -180) motion += 360;
  return motion < 0;
}

export function getAngularDifference(lon1: number, lon2: number): number {
  let diff = Math.abs(lon1 - lon2);
  if (diff > 180) diff = 360 - diff;
  return diff;
}

/** The transit's aspect, if any, within the orbs of `planet`, the transiting planet (the Sun's by default). */
export function findAspect(lon1: number, lon2: number, planet: Planet = "Sun") {
  const diff = getAngularDifference(lon1, lon2);
  for (const aspect of ASPECTS) {
    const orb = Math.abs(diff - aspect.angle);
    if (orb <= transitOrb(planet, aspect.type)) {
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

  // Natal and current (transiting) positions, each marked retrograde or not for the transit wheel (#290)
  const positionsAt = (planets: Planet[], date: Date): PlanetPosition[] =>
    planets.map((planet) => ({
      ...longitudeToPosition(planet, getEclipticLongitude(PLANET_TO_BODY[planet], date)),
      retrograde: isRetrograde(planet, date),
    }));
  const natalPositions = positionsAt(NATAL_PLANETS, birthDate);
  const currentPositions = positionsAt(TRANSIT_PLANETS, today);

  // Find all active aspects between transiting and natal planets
  const transits: Transit[] = [];

  for (const current of currentPositions) {
    for (const natal of natalPositions) {
      const aspect = findAspect(current.longitude, natal.longitude, current.planet);
      if (!aspect) continue;

      const id = `${current.planet}-${aspect.type}-${natal.planet}`;
      transits.push({
        id,
        transitPlanet: current.planet,
        natalPlanet: natal.planet,
        aspect,
        intensity: transitIntensity(
          { transitPlanet: current.planet, natalPlanet: natal.planet, aspect },
          Boolean(birthData.birthTime)
        ),
        label: generateTransitLabel(current.planet, aspect.type, natal.planet),
        description: generateTransitDescription(current.planet, natal.planet, aspect.type),
        transitPosition: current,
        natalPosition: natal,
        timing: transitTiming(
          current.planet,
          natal.longitude,
          aspect.type,
          transitOrb(current.planet, aspect.type),
          today,
          (date) => getEclipticLongitude(PLANET_TO_BODY[current.planet], date)
        ),
      });
    }
  }

  // The houses need the birth time and the place, as in the birth chart (computeNatalChart).
  const { birthTime, timezone, lat, lon } = birthData;
  const housesKnown = Boolean(birthTime) && timezone != null && lat != null && lon != null;

  const frame = housesKnown ? computeAnglesAndHouses(birthDate, lat, lon) : null;

  return {
    transits: rankTransits(transits, Boolean(birthTime)),
    natalPositions,
    currentPositions,
    calculatedFor: today.toISOString(),
    ...(frame && {
      natalHouses: frame.houses,
      natalAngles: { ascendant: frame.ascendant, midheaven: frame.midheaven },
    }),
  };
}
