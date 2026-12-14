/**
 * Planets on another chart's angles (#198): a planet conjunct or opposite the Ascendant or Midheaven.
 * Opposite the Ascendant is on the Descendant, opposite the Midheaven on the IC, so these two aspects
 * cover all four angles. Classic readings of two charts (synastry, a solar return against the birth
 * chart) look at these first. Chart-agnostic and dependency-free, so it runs in the browser; the caller
 * gives the angles of the chart the planets are read against, which only a chart with a birth time has.
 */
import type { NatalAngles, Planet } from "@/types";
import { comparisonOrb } from "@/lib/natal/orbs";

export type ChartAngle = keyof NatalAngles;

export const CHART_ANGLES: readonly ChartAngle[] = ["ascendant", "midheaven"];

/** The aspects read to an angle: on it, or on the angle opposite it. */
export type AngleAspectType = "conjunction" | "opposition";

const ANGLE_ASPECT_ANGLES: Record<AngleAspectType, number> = { conjunction: 0, opposition: 180 };

export interface AngleContact {
  planet: Planet;
  angle: ChartAngle;
  aspect: { type: AngleAspectType; orb: number };
}

/** Orb for a planet on another chart's angle: as for a conjunction between two charts. */
export const angleContactOrb = (planet: Planet) => comparisonOrb("conjunction", planet, planet);

/** The angle between two longitudes, 0–180. */
function separation(a: number, b: number) {
  const diff = Math.abs(a - b) % 360;
  return diff > 180 ? 360 - diff : diff;
}

/**
 * Each planet within `orbFor(planet)` of an angle or the point opposite it, tightest first. Orbs stay
 * tight, as for a conjunction between two charts: an angle moves a degree every four minutes.
 */
export function findAngleContacts(
  planets: { planet: Planet; longitude: number }[],
  angles: NatalAngles,
  orbFor: (planet: Planet) => number
): AngleContact[] {
  const contacts: AngleContact[] = [];
  for (const { planet, longitude } of planets) {
    for (const angle of CHART_ANGLES) {
      const diff = separation(longitude, angles[angle]);
      for (const [type, target] of Object.entries(ANGLE_ASPECT_ANGLES) as [AngleAspectType, number][]) {
        const orb = Math.abs(diff - target);
        if (orb <= orbFor(planet)) contacts.push({ planet, angle, aspect: { type, orb: Math.round(orb * 10) / 10 } });
      }
    }
  }
  return contacts.sort((x, y) => x.aspect.orb - y.aspect.orb);
}
