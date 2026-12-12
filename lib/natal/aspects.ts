/**
 * Major aspects between planets, with the birth chart orbs by default (lib/natal/orbs.ts). Pure and
 * dependency-free, so the birth chart (lib/natal/chart.ts) and the browser-safe composite
 * (lib/composite.ts) find aspects the same way.
 */
import type { AspectType, NatalAspect, Planet } from "@/types";
import { NATAL_ASPECT_ANGLES, natalOrb } from "./orbs";

/** The angle between two longitudes (0–360), 0–180. */
function separation(a: number, b: number) {
  const diff = Math.abs(a - b);
  return diff > 180 ? 360 - diff : diff;
}

/**
 * The aspect between two planets, or null: with the birth chart orbs by default, or others (a
 * solar return against the birth chart uses tighter ones, see lib/natal/orbs.ts).
 */
export function findNatalAspect(
  a: { planet: Planet; longitude: number },
  b: { planet: Planet; longitude: number },
  orbFor: (type: AspectType, a: Planet, b: Planet) => number = natalOrb
) {
  const diff = separation(a.longitude, b.longitude);
  for (const [type, angle] of Object.entries(NATAL_ASPECT_ANGLES) as [AspectType, number][]) {
    const orb = Math.abs(diff - angle);
    if (orb <= orbFor(type, a.planet, b.planet)) {
      return { type, orb: Math.round(orb * 10) / 10 };
    }
  }
  return null;
}

/**
 * Major aspects between natal planets (see lib/natal/orbs.ts: 10° with the
 * Sun or Moon, 7° for their sextiles, otherwise 8° and 6°). Tightest first.
 */
export function findNatalAspects(planets: { planet: Planet; longitude: number }[]): NatalAspect[] {
  const aspects: NatalAspect[] = [];
  for (let i = 0; i < planets.length; i++) {
    for (let j = i + 1; j < planets.length; j++) {
      const a = planets[i];
      const b = planets[j];
      const aspect = findNatalAspect(a, b);
      if (!aspect) continue;
      aspects.push({
        id: `${a.planet}-${aspect.type}-${b.planet}`,
        planetA: a.planet,
        planetB: b.planet,
        aspect,
      });
    }
  }
  return aspects.sort((x, y) => x.aspect.orb - y.aspect.orb);
}
