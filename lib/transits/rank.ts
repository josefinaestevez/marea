/**
 * How much a transit matters, for ordering the reading: how long the moving planet lingers, how central
 * the natal planet is, the aspect, and how close to exact. A slow planet on the Sun outranks a passing
 * Moon aspect even when the Moon's is tighter. Dependency-free, so readings saved earlier are ordered
 * the same way in the browser.
 */
import { ASPECT_WEIGHTS, PLANET_WEIGHTS } from "@/lib/natal/aspect-weight";
import { dependsOnBirthTime } from "@/lib/natal/time-sensitive";
import type { AspectType, Planet, Transit, TransitIntensity } from "@/types";

/** How long each transiting planet stays near a point: the Moon hours, the inner planets days, the outer ones months. */
export const TRANSIT_PLANET_WEIGHTS: Record<Planet, number> = {
  Moon: 1,
  Sun: 2,
  Mercury: 2,
  Venus: 2,
  Mars: 3,
  Jupiter: 4,
  Saturn: 5,
  Uranus: 5,
  Neptune: 5,
  Pluto: 5,
};

/** How many transits lead the reading as its main themes. */
export const MAIN_THEMES = 3;

/** Each transit's orb limit, as lib/transits/ephemeris-provider.ts finds them. */
export function transitOrb(planet: Planet, type: AspectType): number {
  const base = type === "sextile" ? 2 : 3;
  return planet === "Uranus" || planet === "Neptune" || planet === "Pluto" ? Math.min(base, 2) : base;
}

/** A transit to the natal Moon without a birth time may be several degrees off, so it counts half. */
export function transitScore(
  { transitPlanet, natalPlanet, aspect }: Pick<Transit, "transitPlanet" | "natalPlanet" | "aspect">,
  birthTimeKnown = true
) {
  const tightness = Math.max(0, 1 - aspect.orb / transitOrb(transitPlanet, aspect.type));
  const weight =
    (TRANSIT_PLANET_WEIGHTS[transitPlanet] + PLANET_WEIGHTS[natalPlanet]) *
    ASPECT_WEIGHTS[aspect.type] *
    (0.5 + 0.5 * tightness);
  return !birthTimeKnown && dependsOnBirthTime(natalPlanet) ? weight / 2 : weight;
}

/**
 * The scores at which a transit reads as strong or moderate; below them it is mild. The badge comes from the
 * same score as the order, so a Moderate card never sits above a Strong one (#305). For a sense of scale: the
 * Sun opposite the natal Sun at 0.4° scores about 5.9, Mars square natal Mercury at 1° about 4.3, and Venus
 * trine natal Jupiter at 2° about 2.1.
 */
export const INTENSITY_SCORES = { strong: 5, moderate: 3 } as const;

/** How strongly a transit reads, from its score: strong, moderate or mild. */
export function transitIntensity(
  transit: Pick<Transit, "transitPlanet" | "natalPlanet" | "aspect">,
  birthTimeKnown = true
): TransitIntensity {
  const score = transitScore(transit, birthTimeKnown);
  if (score >= INTENSITY_SCORES.strong) return "strong";
  if (score >= INTENSITY_SCORES.moderate) return "moderate";
  return "mild";
}

/** Most important first; on a tie, the tighter first, then the order given. */
export function rankTransits<T extends Pick<Transit, "transitPlanet" | "natalPlanet" | "aspect">>(
  transits: T[],
  birthTimeKnown = true
): T[] {
  return transits
    .map((transit, index) => ({ transit, index, score: transitScore(transit, birthTimeKnown) }))
    .sort((a, b) => b.score - a.score || a.transit.aspect.orb - b.transit.aspect.orb || a.index - b.index)
    .map(({ transit }) => transit);
}
