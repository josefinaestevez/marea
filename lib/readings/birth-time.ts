import type { Profile } from "@/lib/profiles";
import type { DetailsChoice } from "@/lib/readings/save";
import type { ReadingsView } from "@/lib/readings/unsaved";
import { birthDetailsKey } from "@/lib/journal";
import type { BirthData } from "@/types";

export { dependsOnBirthTime } from "@/lib/natal/time-sensitive";

/** HH:MM, 00:00–23:59: what the API accepts (lib/validation.ts) and a time input gives. */
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Whether `time` is a birth time the calculation accepts. */
export function isBirthTime(time: string): boolean {
  return TIME_PATTERN.test(time.trim());
}

/** The details with a birth time added, or null if the time isn't HH:MM (00:00–23:59). */
export function withBirthTime(data: BirthData, time: string): BirthData | null {
  return isBirthTime(time) ? { ...data, birthTime: time.trim() } : null;
}

/**
 * Whom the recalculation with an added time belongs to, and whose saved details get the time:
 * always the same person, so the time goes to the person the notice names. That's the person
 * submitted (picked in the form, even if their details were then edited), otherwise whoever's saved
 * details produced the results. Signed-out readers, and details nobody saved, update no one.
 */
export function addedTimePlan(
  signedIn: boolean,
  submitted: Profile | null,
  linked: Profile | undefined
): {
  person: Profile | null;
  saveTarget?: Profile;
} {
  const person = submitted ?? linked ?? null;
  return { person, saveTarget: signedIn && person ? person : undefined };
}

/**
 * What to save with the added time: like changes to a saved person in the form (#281), the time
 * updates that person, under their saved name.
 */
export function addedTimeToKeep(target: Profile | undefined): DetailsChoice | null {
  return target ? { isSelf: target.is_self, name: target.name } : null;
}

/**
 * The question to ask before adding the time, if any, whichever page it's added on. Today's unsaved
 * transits (calculated in this session, even if Birth chart is shown) would be replaced by a new
 * reading, so it asks about them; unsaved birth details carry over with the time, so it doesn't.
 */
export function addingTimeAsks(transits: { hasReading: boolean; readingSaved: boolean }): ReadingsView | null {
  return transits.hasReading && !transits.readingSaved ? "transits" : null;
}

/**
 * Whether a reading saved earlier today can stand in for these details, so it's shown as saved
 * instead of calculating anew. Newer readings keep a fingerprint of the details they were calculated
 * for (birthDetailsKey), so a changed time or place gives a new reading and the saved one stays as
 * it was. Older readings only know whether a time was given, so for them that's all that's compared.
 */
export function savedReadingFits(reading: { birthTimeKnown: boolean; detailsKey?: string }, data: BirthData): boolean {
  if (reading.birthTimeKnown !== Boolean(data.birthTime)) return false;
  return reading.detailsKey === undefined || reading.detailsKey === birthDetailsKey(data);
}
