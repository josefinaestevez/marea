/**
 * The composite chart (#201): the relationship read as one chart, from the midpoints of two people's
 * positions. Built from the two charts as shown (lib/natal/view.ts), so it follows the reader's
 * settings and saved comparisons get it too. Dependency-free (no astronomy-engine), so it runs in the
 * browser and on the server (the summary prompt).
 *
 * - Each planet sits at the near midpoint of its two positions: halfway along the shorter arc between
 *   them, so 350° and 10° meet at 0°, not 180°.
 * - Its aspects use the birth chart orbs (lib/natal/orbs.ts).
 * - Houses and angles only when both charts have them (a birth time and place for each). The Midheaven
 *   is the near midpoint of the two Midheavens; every other point (the Ascendant and the cusps) is the
 *   midpoint of the matching points taken on the Midheaven's side, by averaging each chart's arc from its
 *   own Midheaven to that point. That is the near midpoint of the matching points in all but rare
 *   charts, where the near midpoint would put a cusp on the far side and break the houses' order; this
 *   way the twelve cusps always run in zodiacal order, and in the quadrant systems the 1st and 10th
 *   cusps stay the Ascendant and Midheaven. Whole Sign and Equal houses are counted from the composite
 *   Ascendant, as for a birth chart: midpoints of sign boundaries would cut signs in half.
 */
import type { AspectType, ChartView, HouseSystem, NatalAspect, NatalHouses, NatalPlanet } from "@/types";
import { forwardArc, houseOf, normalizeDegrees } from "@/lib/natal/angles";
import { NATAL_ASPECT_ANGLES, natalOrb } from "@/lib/natal/orbs";
import { ZODIAC_SIGNS } from "@/lib/zodiac";

/** Arcs this close to 180° count as exactly opposite, so rounding can't make the choice depend on order. */
const OPPOSITE_TOLERANCE = 1e-9;

/**
 * The midpoint of two longitudes on the shorter arc between them. At exactly 180° apart both midpoints
 * are as near; the one with the lower longitude (in [0°, 180°)) is used, a choice that doesn't depend on
 * which person is first, so swapping the two charts never moves the composite.
 */
export function nearMidpoint(x: number, y: number): number {
  const arc = forwardArc(x, y);
  if (Math.abs(arc - 180) < OPPOSITE_TOLERANCE) {
    return Math.min(normalizeDegrees(x + 90), normalizeDegrees(x + 270));
  }
  return normalizeDegrees(arc < 180 ? x + arc / 2 : x - (360 - arc) / 2);
}

/** Systems whose 10th cusp is the Midheaven: their cusps are midpoints of the matching cusps. */
const QUADRANT: readonly HouseSystem[] = ["placidus", "koch", "porphyry", "regiomontanus"];

/** The composite's aspect between two of its planets, or null: as for a birth chart, with natal orbs. */
function aspectBetween(a: NatalPlanet, b: NatalPlanet) {
  const diff = Math.abs(a.longitude - b.longitude) % 360;
  const separation = diff > 180 ? 360 - diff : diff;
  for (const [type, angle] of Object.entries(NATAL_ASPECT_ANGLES) as [AspectType, number][]) {
    const orb = Math.abs(separation - angle);
    if (orb <= natalOrb(type, a.planet, b.planet)) return { type, orb: Math.round(orb * 10) / 10 };
  }
  return null;
}

/** Major aspects between the composite's planets, tightest first. */
export function compositeAspects(planets: NatalPlanet[]): NatalAspect[] {
  const aspects: NatalAspect[] = [];
  for (let i = 0; i < planets.length; i++) {
    for (let j = i + 1; j < planets.length; j++) {
      const aspect = aspectBetween(planets[i], planets[j]);
      if (!aspect) continue;
      const [planetA, planetB] = [planets[i].planet, planets[j].planet];
      aspects.push({ id: `${planetA}-${aspect.type}-${planetB}`, planetA, planetB, aspect });
    }
  }
  return aspects.sort((x, y) => x.aspect.orb - y.aspect.orb);
}

/** The composite's angles and houses, or nothing unless both charts have theirs. */
function compositeHouses(a: ChartView, b: ChartView): Pick<ChartView, "angles" | "houses"> {
  if (!a.angles || !b.angles || !a.houses || !b.houses) return {};
  const midheaven = nearMidpoint(a.angles.midheaven, b.angles.midheaven);
  // A point's midpoint on the Midheaven's side: the average of each chart's arc from its own Midheaven.
  const fromMidheaven = (pointA: number, pointB: number) =>
    normalizeDegrees(
      midheaven + (forwardArc(a.angles!.midheaven, pointA) + forwardArc(b.angles!.midheaven, pointB)) / 2
    );
  const ascendant = fromMidheaven(a.angles.ascendant, b.angles.ascendant);
  // A chart whose requested system isn't defined at its latitude falls back to Whole Sign; if the two
  // charts ended up in different systems, the composite uses Whole Sign as well.
  const system: HouseSystem = a.houses.system === b.houses.system ? a.houses.system : "whole-sign";
  const twelve = (first: number) => Array.from({ length: 12 }, (_, i) => normalizeDegrees(first + 30 * i));
  const cusps = QUADRANT.includes(system)
    ? a.houses.cusps.map((cusp, i) => fromMidheaven(cusp, b.houses!.cusps[i]))
    : system === "equal"
      ? twelve(ascendant)
      : twelve(Math.floor(ascendant / 30) * 30);
  const houses: NatalHouses = {
    requested: a.houses.requested,
    system,
    fallback: system !== a.houses.requested,
    cusps,
  };
  return { angles: { ascendant, midheaven }, houses };
}

/**
 * The composite of two charts shown with the same settings. Planets are never retrograde in it (a
 * midpoint has no motion of its own); the nodes are the midpoints of the two North Nodes and the point
 * opposite, with no contacts listed. Its birth time counts as known only when both charts' does.
 */
export function compositeChart(a: ChartView, b: ChartView): ChartView {
  const { angles, houses } = compositeHouses(a, b);
  const house = (longitude: number) => (houses ? { house: houseOf(longitude, houses.cusps) } : {});
  const longitudeOf = new Map(b.planets.map(({ planet, longitude }) => [planet, longitude]));
  const planets: NatalPlanet[] = a.planets
    .filter(({ planet }) => longitudeOf.has(planet))
    .map(({ planet, longitude }) => {
      const midpoint = nearMidpoint(longitude, longitudeOf.get(planet)!);
      return {
        planet,
        longitude: midpoint,
        sign: ZODIAC_SIGNS[Math.floor(midpoint / 30)],
        degreeInSign: midpoint % 30,
        retrograde: false,
        ...house(midpoint),
      };
    });
  const north = nearMidpoint(a.nodes.north.longitude, b.nodes.north.longitude);
  const south = normalizeDegrees(north + 180);
  return {
    houseSystem: a.houseSystem,
    nodeType: a.nodeType,
    planets,
    aspects: compositeAspects(planets),
    nodes: {
      north: { node: "North Node", longitude: north, ...house(north) },
      south: { node: "South Node", longitude: south, ...house(south) },
      contacts: [],
    },
    ...(angles && { angles }),
    ...(houses && { houses }),
    birthTimeKnown: a.birthTimeKnown && b.birthTimeKnown,
  };
}
