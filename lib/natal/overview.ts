/**
 * What stands out in a birth chart at a glance (#203): the Big Three, the chart ruler, stelliums and
 * the hemisphere emphasis. The element and modality balance is lib/natal/balance.ts. Dependency-free,
 * so it runs in the browser from a ChartView and saved readings get it too.
 */
import type { ChartView, Planet, ZodiacSign } from "@/types";
import { toZodiacDegree } from "@/lib/natal/format";
import { ZODIAC_SIGNS } from "@/lib/zodiac";

/** The sign as the page shows it: toZodiacDegree rounds to the arcminute first. */
const signAt = (longitude: number): ZodiacSign => toZodiacDegree(longitude).sign;

export interface BigThree {
  sun: ZodiacSign;
  moon: ZodiacSign;
  /** Only with a birth time. */
  ascendant?: ZodiacSign;
}

export function bigThree(chart: ChartView): BigThree {
  const signOf = (planet: Planet) => {
    const position = chart.planets.find((p) => p.planet === planet);
    if (!position) throw new Error(`The chart has no ${planet}`);
    return signAt(position.longitude);
  };
  return {
    sun: signOf("Sun"),
    moon: signOf("Moon"),
    ...(chart.birthTimeKnown && chart.angles && { ascendant: signAt(chart.angles.ascendant) }),
  };
}

/** Each sign's traditional ruler. */
export const TRADITIONAL_RULERS: Record<ZodiacSign, Planet> = {
  Aries: "Mars",
  Taurus: "Venus",
  Gemini: "Mercury",
  Cancer: "Moon",
  Leo: "Sun",
  Virgo: "Mercury",
  Libra: "Venus",
  Scorpio: "Mars",
  Sagittarius: "Jupiter",
  Capricorn: "Saturn",
  Aquarius: "Saturn",
  Pisces: "Jupiter",
};

/** The modern co-rulers of the three signs that have one. */
export const MODERN_RULERS: Partial<Record<ZodiacSign, Planet>> = {
  Scorpio: "Pluto",
  Aquarius: "Uranus",
  Pisces: "Neptune",
};

export interface Placement {
  planet: Planet;
  sign: ZodiacSign;
  /** In the house system shown; only with a birth time. */
  house?: number;
}

export interface ChartRuler {
  /** The Ascendant's sign. */
  rising: ZodiacSign;
  ruler: Placement;
  /** The modern co-ruler, for Scorpio, Aquarius and Pisces rising. */
  coRuler?: Placement;
}

/** The planet ruling the Ascendant's sign, where it is; null without a birth time. */
export function chartRuler(chart: ChartView): ChartRuler | null {
  const { ascendant: rising } = bigThree(chart);
  if (!rising) return null;
  const placement = (planet: Planet): Placement => {
    const position = chart.planets.find((p) => p.planet === planet);
    if (!position) throw new Error(`The chart has no ${planet}`);
    return {
      planet,
      sign: signAt(position.longitude),
      ...(position.house !== undefined && { house: position.house }),
    };
  };
  const modern = MODERN_RULERS[rising];
  return {
    rising,
    ruler: placement(TRADITIONAL_RULERS[rising]),
    ...(modern && { coRuler: placement(modern) }),
  };
}

/** How many planets in one sign or house make a stellium. */
export const STELLIUM_SIZE = 3;

export type Stellium =
  { by: "sign"; sign: ZodiacSign; planets: Planet[] } | { by: "house"; house: number; planets: Planet[] };

/**
 * Three or more of the ten planets in one sign, then in one house (houses need a birth time), in
 * zodiac and house order. The nodes are points, not planets, so they don't count.
 */
export function stelliums(chart: ChartView): Stellium[] {
  const bySign = new Map<ZodiacSign, Planet[]>();
  const byHouse = new Map<number, Planet[]>();
  for (const { planet, longitude, house } of chart.planets) {
    const sign = signAt(longitude);
    bySign.set(sign, [...(bySign.get(sign) ?? []), planet]);
    if (house !== undefined) byHouse.set(house, [...(byHouse.get(house) ?? []), planet]);
  }
  return [
    ...[...bySign]
      .filter(([, planets]) => planets.length >= STELLIUM_SIZE)
      .sort(([a], [b]) => ZODIAC_SIGNS.indexOf(a) - ZODIAC_SIGNS.indexOf(b))
      .map(([sign, planets]): Stellium => ({ by: "sign", sign, planets })),
    ...(chart.houses
      ? [...byHouse]
          .filter(([, planets]) => planets.length >= STELLIUM_SIZE)
          .sort(([a], [b]) => a - b)
          .map(([house, planets]): Stellium => ({ by: "house", house, planets }))
      : []),
  ];
}

export type Hemisphere = "above" | "below" | "east" | "west";

export interface Hemispheres {
  /** How many of the ten planets fall in each half. */
  counts: Record<Hemisphere, number>;
  total: number;
  /** The halves holding at least HEMISPHERE_EMPHASIS of the planets: at most one above/below and one east/west. */
  emphasis: Hemisphere[];
}

/** Of the ten planets, how many in one half make it stand out. */
export const HEMISPHERE_EMPHASIS = 7;

/**
 * Where the planets sit by house: above the horizon (houses 7 to 12) or below (1 to 6), and on the
 * eastern side, the Ascendant's (10 to 3), or the western (4 to 9). Null without houses.
 */
export function hemispheres(chart: ChartView): Hemispheres | null {
  if (!chart.houses) return null;
  const counts: Record<Hemisphere, number> = { above: 0, below: 0, east: 0, west: 0 };
  let total = 0;
  for (const { house } of chart.planets) {
    if (house === undefined) continue;
    counts[house >= 7 ? "above" : "below"] += 1;
    counts[house >= 4 && house <= 9 ? "west" : "east"] += 1;
    total += 1;
  }
  if (total === 0) return null;
  const emphasis = (["above", "below", "east", "west"] as const).filter((half) => counts[half] >= HEMISPHERE_EMPHASIS);
  return { counts, total, emphasis };
}
