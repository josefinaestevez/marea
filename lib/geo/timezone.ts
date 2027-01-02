/**
 * Resolves a place's timezone from its coordinates with geo-tz (offline IANA database). The package turns the
 * local birth time into UTC with it.
 */
import { find } from "geo-tz";
import type { BirthData, TransitRequest } from "@/types";

/** Returns an IANA timezone string (e.g. "America/New_York") from lat/lon. */
export function resolveTimezone(lat: number, lon: number): string {
  const zones = find(lat, lon);
  return zones[0] ?? "UTC";
}

/** A place's timezone, if usable. `failed` means the lookup itself broke, so nothing is known about the place. */
function lookupTimezone(lat: number, lon: number): { timezone?: string; failed: boolean } {
  let timezone: string;
  try {
    timezone = resolveTimezone(lat, lon);
  } catch (err) {
    console.error("[timezone] Lookup failed:", err);
    return { failed: true };
  }
  try {
    // The boundary data can know a zone the runtime's ICU version doesn't.
    new Intl.DateTimeFormat("en", { timeZone: timezone });
  } catch (err) {
    console.error("[timezone] Unknown zone:", err);
    return { failed: false };
  }
  return { timezone, failed: false };
}

/** The timezone of a place, or undefined if the lookup fails or the runtime doesn't know the zone. */
export function usableTimezone(lat: number, lon: number): string | undefined {
  return lookupTimezone(lat, lon).timezone;
}

/** Adds the birthplace timezone to validated input, and says whether looking it up broke. */
export function readBirthData(input: TransitRequest): { data: BirthData; lookupFailed: boolean } {
  const { lat, lon } = input;
  if (lat == null || lon == null) return { data: { ...input }, lookupFailed: false };
  const { timezone, failed } = lookupTimezone(lat, lon);
  return { data: timezone ? { ...input, timezone } : { ...input }, lookupFailed: failed };
}

/** Adds the birthplace timezone to validated input; leaves it unset if there is none to use. */
export function toBirthData(input: TransitRequest): BirthData {
  return readBirthData(input).data;
}
