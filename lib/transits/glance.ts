/**
 * "The day at a glance" on Transits (#290): what stands out across the day's transits before the cards. Which
 * moving planet carries the most weight and which natal planet is touched most, how many angles are easy or
 * tense, how many are building or fading and which peaks next, and how many are slow or quick. Rule-based and
 * browser-safe, so saved readings get it too. Copy is in lib/transit-glance-copy.ts.
 */
import { dependsOnBirthTime, TRANSIT_PLANET_WEIGHTS, transitScore } from "@josefinaestevez/astrology";
import type { AspectType, Planet, Transit } from "@/types";

/** How many transits lead the reading as its main themes. */
export const MAIN_THEMES = 3;

export type Tone = "easy" | "tense" | "meeting";

export const ASPECT_TONES: Record<AspectType, Tone> = {
  conjunction: "meeting",
  sextile: "easy",
  trine: "easy",
  square: "tense",
  opposition: "tense",
};

/** From Jupiter out, a transit lasts weeks or longer; the Moon to Mars come and go within hours to a few weeks. */
export const isSlow = (planet: Planet) => TRANSIT_PLANET_WEIGHTS[planet] >= TRANSIT_PLANET_WEIGHTS.Jupiter;

export interface Weighted {
  planet: Planet;
  /** How many of the day's transits it is in. */
  count: number;
}

export interface DayGlance {
  /** The moving planet whose transits weigh most, together. */
  lead: Weighted | null;
  /** The natal planet touched by the most transits, when more than one touches it. */
  focus: Weighted | null;
  tones: Record<Tone, number>;
  /** Absent in readings saved before transits had timing. */
  motion: { building: number; fading: number; next: Transit | null } | null;
  pace: { slow: number; quick: number };
  /** The moving planets that are retrograde, in the order of their first transit. */
  retrograde: Planet[];
}

/** The planet with the highest total, and on a tie the one met first (`transits` come most important first). */
function heaviest(entries: [Planet, number][]): Planet | null {
  const totals = new Map<Planet, number>();
  for (const [planet, weight] of entries) totals.set(planet, (totals.get(planet) ?? 0) + weight);
  let best: Planet | null = null;
  for (const [planet, total] of totals) if (best === null || total > totals.get(best)!) best = planet;
  return best;
}

/**
 * `transits` most important first (rankTransits). `now` is when the reading was calculated: the next peak is the
 * soonest exact (or closest) pass after it. Without a birth time, transits to the natal Moon count half for the
 * lead, as in the ranking, and are left out of the next peak, whose date could be far off.
 */
export function dayGlance(transits: readonly Transit[], birthTimeKnown: boolean, now: Date): DayGlance {
  const count = (planet: Planet, key: "transitPlanet" | "natalPlanet") =>
    transits.filter((transit) => transit[key] === planet).length;

  const leadPlanet = heaviest(
    transits.map((transit) => [transit.transitPlanet, transitScore(transit, birthTimeKnown)])
  );
  const focusPlanet = heaviest(transits.map((transit) => [transit.natalPlanet, 1]));
  const focusCount = focusPlanet ? count(focusPlanet, "natalPlanet") : 0;

  const tones: Record<Tone, number> = { easy: 0, tense: 0, meeting: 0 };
  for (const transit of transits) tones[ASPECT_TONES[transit.aspect.type]] += 1;

  const timed = transits.filter((transit) => transit.timing);
  const peak = (transit: Transit) => {
    const when = transit.timing?.exact ?? transit.timing?.closest;
    return when ? new Date(when).getTime() : NaN;
  };
  const upcoming = timed
    .filter((transit) => transit.timing!.motion === "applying" && peak(transit) >= now.getTime())
    .filter((transit) => birthTimeKnown || !dependsOnBirthTime(transit.natalPlanet))
    .sort((a, b) => peak(a) - peak(b));

  const slow = transits.filter((transit) => isSlow(transit.transitPlanet)).length;

  return {
    lead: leadPlanet && { planet: leadPlanet, count: count(leadPlanet, "transitPlanet") },
    focus: focusPlanet && focusCount > 1 ? { planet: focusPlanet, count: focusCount } : null,
    tones,
    motion: timed.length
      ? {
          building: timed.filter((transit) => transit.timing!.motion === "applying").length,
          fading: timed.filter((transit) => transit.timing!.motion === "separating").length,
          next: upcoming[0] ?? null,
        }
      : null,
    pace: { slow, quick: transits.length - slow },
    retrograde: [
      ...new Set(transits.filter((transit) => transit.timing?.retrograde).map((transit) => transit.transitPlanet)),
    ],
  };
}
