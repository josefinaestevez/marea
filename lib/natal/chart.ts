/**
 * Natal chart (carta natal): planets Sun–Pluto with sign, degree, retrograde
 * flag and house; Ascendant, Midheaven and house cusps; aspects between the
 * natal planets. Pure calculation, no I/O; callers validate input first.
 *
 * Planet longitudes come from the same function the transits use (apparent
 * geocentric, true ecliptic and equinox of date), and the birth moment from
 * the same local time → UTC conversion, so both views agree.
 */
import type {
  BirthData,
  LunarNode,
  NodeLongitudes,
  NodeType,
  NatalChart,
  NatalPlanet,
  NodeContact,
  Planet,
} from "@/types";
import {
  PLANET_TO_BODY,
  TRANSIT_PLANETS,
  buildBirthDate,
  getEclipticLongitude,
  isRetrograde,
  longitudeToPosition,
} from "@/lib/transits/ephemeris-provider";
import { computeAnglesAndHouses, normalizeDegrees } from "./houses";
import { northNode } from "./nodes";
import { findNatalAspect, findNatalAspects } from "./aspects";
import { NODE_ORB } from "./orbs";

export { findNatalAspect, findNatalAspects, isRetrograde };

/** Every body in the chart, Sun to Pluto. */
export const CHART_PLANETS: Planet[] = TRANSIT_PLANETS;

/** Planets within NODE_ORB of either node, tightest first. */
export function findNodeContacts(planets: { planet: Planet; longitude: number }[], north: number): NodeContact[] {
  const nodes: [LunarNode, number][] = [
    ["North Node", north],
    ["South Node", normalizeDegrees(north + 180)],
  ];
  const contacts: NodeContact[] = [];
  for (const { planet, longitude } of planets) {
    for (const [node, nodeLongitude] of nodes) {
      const diff = Math.abs(longitude - nodeLongitude) % 360;
      const orb = Math.min(diff, 360 - diff);
      if (orb <= NODE_ORB) {
        contacts.push({
          id: `${planet}-conjunction-${node}`,
          planet,
          node,
          orb: Math.round(orb * 10) / 10,
        });
      }
    }
  }
  return contacts.sort((a, b) => a.orb - b.orb);
}

function nodeLongitudes(type: NodeType, date: Date, planets: { planet: Planet; longitude: number }[]): NodeLongitudes {
  const north = northNode(date, type);
  return {
    north,
    south: normalizeDegrees(north + 180),
    contacts: findNodeContacts(planets, north),
  };
}

/**
 * Casts a chart for a moment: planets, nodes and aspects always, and angles and houses when a
 * place is given. The natal chart and the solar return (lib/solar-return.ts) are both cast
 * this way, so the two agree.
 */
export function castChart(moment: Date, place: { lat: number; lon: number } | null, timeKnown: boolean): NatalChart {
  const frame = place ? computeAnglesAndHouses(moment, place.lat, place.lon) : null;

  const planets: NatalPlanet[] = CHART_PLANETS.map((planet) => ({
    ...longitudeToPosition(planet, getEclipticLongitude(PLANET_TO_BODY[planet], moment)),
    retrograde: isRetrograde(planet, moment),
  }));

  return {
    planets,
    aspects: findNatalAspects(planets),
    nodes: {
      true: nodeLongitudes("true", moment, planets),
      mean: nodeLongitudes("mean", moment, planets),
    },
    ...(frame && {
      angles: { ascendant: frame.ascendant, midheaven: frame.midheaven },
      houses: frame.houses,
    }),
    birthTimeKnown: timeKnown,
    calculatedFor: moment.toISOString(),
  };
}

/**
 * Casts the natal chart with every house system and both node conventions,
 * so the client can switch settings without another request (see
 * lib/natal/view.ts). Angles and houses need both the birth time and the
 * birthplace timezone and coordinates; without them only planets, nodes and
 * aspects are returned (planets for local noon, as in the transits view).
 */
export function computeNatalChart(birthData: BirthData): NatalChart {
  const { lat, lon, timezone, birthTime } = birthData;
  const hasPlace = birthTime && timezone != null && lat != null && lon != null;
  return castChart(buildBirthDate(birthData), hasPlace ? { lat, lon } : null, Boolean(birthTime));
}
