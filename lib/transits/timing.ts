/**
 * When a transit peaks and how long it lasts: from today's sky, steps back and forward through the
 * transiting planet's motion until the aspect leaves its orb, finds the moment it is exact, and whether
 * it is still building (applying) or fading (separating). Also notes a transiting planet that is
 * retrograde or about to turn, which makes a transit linger or come back. Server-side only (ephemeris).
 */
import type { AspectType, Planet, TransitTiming } from "@/types";

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Sampling step and how far to look each way. Slow planets can stay in orb for months. */
const SEARCH: Record<Planet, { step: number; range: number }> = {
  Moon: { step: HOUR, range: 2 * DAY },
  Sun: { step: 6 * HOUR, range: 8 * DAY },
  Mercury: { step: 6 * HOUR, range: 40 * DAY },
  Venus: { step: 6 * HOUR, range: 60 * DAY },
  Mars: { step: 12 * HOUR, range: 120 * DAY },
  Jupiter: { step: DAY, range: 240 * DAY },
  Saturn: { step: DAY, range: 300 * DAY },
  Uranus: { step: 2 * DAY, range: 400 * DAY },
  Neptune: { step: 2 * DAY, range: 400 * DAY },
  Pluto: { step: 2 * DAY, range: 400 * DAY },
};

/** How far either side of today a change of direction counts as a station. */
const STATION_WINDOW: Partial<Record<Planet, number>> = {
  Mercury: 2 * DAY,
  Venus: 3 * DAY,
  Mars: 4 * DAY,
  Jupiter: 8 * DAY,
  Saturn: 8 * DAY,
  Uranus: 10 * DAY,
  Neptune: 10 * DAY,
  Pluto: 10 * DAY,
};

const ASPECT_ANGLES: Record<AspectType, number> = {
  conjunction: 0,
  sextile: 60,
  square: 90,
  trine: 120,
  opposition: 180,
};

/** Within this many degrees a pass counts as exact; a closer approach that turns back is only "closest". */
const EXACT_ORB = 0.1;

function arc(a: number, b: number) {
  const diff = Math.abs(a - b) % 360;
  return diff > 180 ? 360 - diff : diff;
}

/** Signed motion from `a` to `b` in degrees, the short way round. */
function motion(a: number, b: number) {
  return ((b - a + 540) % 360) - 180;
}

/**
 * `longitudeAt` gives the transiting planet's ecliptic longitude at a time; `maxOrb` is the orb the
 * transit was found with.
 */
export function transitTiming(
  planet: Planet,
  natalLongitude: number,
  type: AspectType,
  maxOrb: number,
  now: Date,
  longitudeAt: (date: Date) => number
): TransitTiming {
  const { step, range } = SEARCH[planet];
  const t0 = now.getTime();
  const orbAt = (t: number) => Math.abs(arc(longitudeAt(new Date(t)), natalLongitude) - ASPECT_ANGLES[type]);

  // Samples from today outward each way, stopping where the aspect leaves its orb. A bound is known
  // only when it leaves within the range; it is then narrowed to the minute between the last sample in
  // orb and the first out of it.
  const walk = (direction: 1 | -1) => {
    const inOrb: { t: number; orb: number }[] = [];
    for (let t = t0 + direction * step; Math.abs(t - t0) <= range; t += direction * step) {
      const orb = orbAt(t);
      if (orb > maxOrb) {
        let inside = inOrb.at(-1)?.t ?? t0;
        let outside = t;
        while (Math.abs(outside - inside) > 60_000) {
          const middle = (inside + outside) / 2;
          if (orbAt(middle) > maxOrb) outside = middle;
          else inside = middle;
        }
        return { inOrb, bound: inside };
      }
      inOrb.push({ t, orb });
    }
    return { inOrb, bound: undefined };
  };
  const back = walk(-1);
  const forward = walk(1);
  const samples = [...back.inOrb.reverse(), { t: t0, orb: orbAt(t0) }, ...forward.inOrb];
  const start = back.bound;
  const end = forward.bound;

  // Each local minimum is a pass; refine it to the minute with a ternary search. A sample at the edge of
  // the search counts only when the aspect leaves its orb beyond it: otherwise the pass lies further out.
  const passes: { t: number; orb: number }[] = [];
  for (let i = 0; i < samples.length; i++) {
    if (i === 0 && start === undefined) continue;
    if (i === samples.length - 1 && end === undefined) continue;
    const prev = samples[i - 1]?.orb ?? Infinity;
    const next = samples[i + 1]?.orb ?? Infinity;
    if (samples[i].orb <= prev && samples[i].orb < next) {
      let lo = samples[i].t - step;
      let hi = samples[i].t + step;
      while (hi - lo > 60_000) {
        const m1 = lo + (hi - lo) / 3;
        const m2 = hi - (hi - lo) / 3;
        if (orbAt(m1) < orbAt(m2)) hi = m2;
        else lo = m1;
      }
      const t = (lo + hi) / 2;
      passes.push({ t, orb: orbAt(t) });
    }
  }
  const nudge = Math.min(step, HOUR);
  const applying = orbAt(t0 + nudge) < orbAt(t0);
  // Building: the next pass. Fading: the one just behind, even if a retrograde loop brings another.
  const pass = applying
    ? (passes.find((p) => p.t >= t0) ?? passes.at(-1))
    : ([...passes].reverse().find((p) => p.t <= t0) ?? passes[0]);

  const timing: TransitTiming = {
    motion: applying ? "applying" : "separating",
    retrograde: false,
  };
  if (pass) timing[pass.orb <= EXACT_ORB ? "exact" : "closest"] = new Date(pass.t).toISOString();
  if (start !== undefined) timing.start = new Date(start).toISOString();
  if (end !== undefined) timing.end = new Date(end).toISOString();

  if (planet !== "Sun" && planet !== "Moon") {
    const speedAt = (t: number) => motion(longitudeAt(new Date(t - HOUR)), longitudeAt(new Date(t + HOUR)));
    timing.retrograde = speedAt(t0) < 0;
    const window = STATION_WINDOW[planet];
    if (window) {
      const before = speedAt(t0 - window);
      const after = speedAt(t0 + window);
      if (Math.sign(before) !== Math.sign(after)) timing.station = after < 0 ? "retrograde" : "direct";
    }
  }
  return timing;
}
