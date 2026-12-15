import * as z from "@/lib/zod";
import { EARLIEST_BIRTH_DATE } from "@/lib/birth-date";
import type { BirthData } from "@/types";
import type { Language } from "@/lib/language";
import { profilesCopy } from "@/lib/profiles-copy";

export const PROFILES_TABLE = "phase_profiles";
export const PROFILE_COLUMNS =
  "id, name, is_self, birth_date, birth_time, birth_place, lat, lon, solar_return_place, updated_at";

/** Where a solar return is cast when it isn't the birthplace: the place picked, by name and coordinates. */
export const returnPlaceSchema = z.object({
  displayName: z.string().check(z.minLength(1), z.maxLength(300)),
  lat: z.number().check(z.gte(-90), z.lte(90)),
  lon: z.number().check(z.gte(-180), z.lte(180)),
});
export type ReturnPlace = z.infer<typeof returnPlaceSchema>;

/** A row of phase_profiles as the client reads it. */
export const profileRowSchema = z.object({
  id: z.uuid(),
  name: z.string().check(z.minLength(1), z.maxLength(80)),
  is_self: z.boolean(),
  birth_date: z.iso.date(),
  // Postgres returns `time` as HH:MM:SS.
  birth_time: z.nullable(z.string().check(z.regex(/^\d{2}:\d{2}(:\d{2})?$/))),
  birth_place: z.string().check(z.minLength(1), z.maxLength(1000)),
  lat: z.number().check(z.gte(-90), z.lte(90)),
  lon: z.number().check(z.gte(-180), z.lte(180)),
  updated_at: z.string(),
  /**
   * The place their solar return was last cast for (#184), where the Solar return page opens; null
   * for the birthplace. Absent before that column existed; anything malformed counts as the birthplace.
   */
  solar_return_place: z.catch(z.optional(z.nullable(returnPlaceSchema)), null),
});

export type Profile = z.infer<typeof profileRowSchema>;

/** Parses rows, dropping any that don't match, and lists "me" first. */
export function parseProfiles(rows: unknown): Profile[] {
  if (!Array.isArray(rows)) return [];
  return rows
    .map((row) => profileRowSchema.safeParse(row))
    .flatMap((parsed) => (parsed.success ? [parsed.data] : []))
    .sort((a, b) => Number(b.is_self) - Number(a.is_self) || a.name.localeCompare(b.name));
}

export function profileBirthData(profile: Profile): BirthData {
  return {
    birthDate: profile.birth_date,
    birthTime: profile.birth_time?.slice(0, 5) || undefined,
    birthPlace: profile.birth_place,
    lat: profile.lat,
    lon: profile.lon,
  };
}

/** Columns to write for a profile. Only the birth details the form collected, no timezone. */
export function profileFields(data: BirthData, name: string) {
  if (data.lat == null || data.lon == null) return null;
  if (!z.iso.date().safeParse(data.birthDate).success || data.birthDate < EARLIEST_BIRTH_DATE) return null;
  const trimmed = name.trim();
  if (!trimmed) return null;
  return {
    name: trimmed.slice(0, 80),
    birth_date: data.birthDate,
    birth_time: data.birthTime ?? null,
    birth_place: storedPlace(data.birthPlace),
    lat: data.lat,
    lon: data.lon,
  };
}

/** The database keeps up to 1000 characters; geocoder names rarely come close. */
const storedPlace = (place: string) => place.slice(0, 1000);

/** Whether two sets of birth details would give the same calculation (places as stored). */
export function sameBirthDetails(a: BirthData, b: BirthData) {
  return (
    a.birthDate === b.birthDate &&
    (a.birthTime || undefined) === (b.birthTime || undefined) &&
    storedPlace(a.birthPlace) === storedPlace(b.birthPlace) &&
    a.lat === b.lat &&
    a.lon === b.lon
  );
}

/**
 * How a saved person is shown: the name they were saved with, plus "(you)" for the reader's own.
 * Own details saved without a name (stored as "Me" or "Yo") are shown as "You" ("Tú"), never as a name (#317).
 */
export function profileLabel(profile: Pick<Profile, "name" | "is_self">, language: Language) {
  const copy = profilesCopy[language];
  if (!profile.is_self) return profile.name;
  if (isDefaultMeName(profile.name)) return copy.meLabel;
  return `${profile.name} (${copy.you})`;
}

/**
 * A name stored with a reading (a synastry's two people), as lists and titles show it: the reader's own details
 * saved without a name ("Me" or "Yo") are "You" ("Tú"), not a name (#317).
 */
export function shownStoredName(name: string, language: Language) {
  return isDefaultMeName(name) ? profilesCopy[language].meLabel : name;
}

/** The name the reader's own details get when saved without one ("Me" or "Yo"). */
export function isDefaultMeName(name: string) {
  return name === profilesCopy.en.me || name === profilesCopy.es.me;
}

/**
 * What saving an edit of a saved person in My data writes, validated like a save from the form
 * (`profileFields`). Every field is written, so the row ends up as shown even if another tab
 * changed it meanwhile; the phase_profiles_details_changed trigger only unlinks readings when the
 * stored details actually differ. `detailsChanged` compares with the details as loaded. The reader's
 * own details may be left unnamed: they keep their default name ("Me", or "Yo"), as when saved from
 * the form. `invalid` names the field to fix when the name or details aren't valid.
 */
export function profileEdit(
  profile: Profile,
  data: BirthData,
  typedName: string,
  meName: string
):
  | { invalid: "name" | "birthDate" | "birthPlace" }
  | { changes: NonNullable<ReturnType<typeof profileFields>>; detailsChanged: boolean; unchanged: boolean } {
  const unnamed = profile.is_self ? (isDefaultMeName(profile.name) ? profile.name : meName) : "";
  const name = typedName.trim() || unnamed;
  const fields = profileFields(data, name);
  if (!fields) return { invalid: !name ? "name" : data.lat == null || data.lon == null ? "birthPlace" : "birthDate" };
  const detailsChanged = !sameBirthDetails(profileBirthData(profile), data);
  return { changes: fields, detailsChanged, unchanged: !detailsChanged && fields.name === profile.name };
}

/**
 * How updating a saved person went, from the update's error and the rows it returned: "taken"
 * when another saved person already has the name (23505, the unique index), "gone" when no row
 * matched (deleted meanwhile, e.g. in another tab).
 */
export function profileUpdateOutcome(
  error: { code?: string } | null,
  rows: unknown
): "saved" | "taken" | "gone" | "failed" {
  if (error) return error.code === "23505" ? "taken" : "failed";
  if (!Array.isArray(rows)) return "failed";
  return rows.length > 0 ? "saved" : "gone";
}

/** The pickers' "Someone else…" option: back to the form for new details. */
export const NEW_PROFILE = "new";

/** The results' person switcher option for details that aren't a saved person. */
export const UNSAVED_RESULTS = "unsaved";

/**
 * Whose results the person menu shows as chosen: the saved person they belong to, or UNSAVED_RESULTS for details
 * that aren't a saved person (including one deleted since).
 */
export function shownPerson(peopleIds: readonly string[], value: string | undefined) {
  return value && peopleIds.includes(value) ? value : UNSAVED_RESULTS;
}

/** The keys that move through an open menu's items, and where each one goes from `index` (-1 for none) of `count`. */
export function menuIndex(key: string, index: number, count: number): number | undefined {
  if (count === 0) return undefined;
  // From no item (-1): down to the first, up to the last.
  switch (key) {
    case "ArrowDown":
      return index < 0 ? 0 : (index + 1) % count;
    case "ArrowUp":
      return index < 0 ? count - 1 : (index - 1 + count) % count;
    case "Home":
      return 0;
    case "End":
      return count - 1;
    default:
      return undefined;
  }
}
