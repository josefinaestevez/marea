import type { Transit } from "@/types";

/**
 * Of these transits, the one that turns exact soonest from `now`: applying, with its exact pass still ahead. For Your
 * day's transits card (#381), which names something the list above it doesn't. Undefined when none is on its way.
 */
export function nextToTurnExact(transits: readonly Transit[], now: Date): Transit | undefined {
  let next: Transit | undefined;
  let nextTime = Infinity;
  for (const transit of transits) {
    const exact = transit.timing?.motion === "applying" ? transit.timing.exact : undefined;
    const time = exact ? Date.parse(exact) : NaN;
    if (time >= now.getTime() && time < nextTime) {
      next = transit;
      nextTime = time;
    }
  }
  return next;
}
