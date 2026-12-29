import * as z from "@/lib/zod";
import { ZODIAC_SIGNS } from "@josefinaestevez/astrology";
import type { SolarReturn } from "@/lib/solar-return-reading";
import type { BirthData, SynastryReading, TransitResult } from "@/types";
import { randomUuid, uuidFromText } from "./uuid";

export const planetSchema = z.enum([
  "Sun",
  "Moon",
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
  "Pluto",
]);
export const positionSchema = z.object({
  planet: planetSchema,
  longitude: z.number(),
  sign: z.enum(ZODIAC_SIGNS),
  degreeInSign: z.number(),
  retrograde: z.optional(z.boolean()),
});
/** A chart's Ascendant and Midheaven. */
export const anglesSchema = z.object({ ascendant: z.number(), midheaven: z.number() });
/** A moment in a transit's timing, as `Date.toISOString()` writes it. */
const timingTime = z.iso.datetime();

export const transitSchema = z.object({
  id: z.string(),
  transitPlanet: planetSchema,
  natalPlanet: planetSchema,
  aspect: z.object({
    type: z.enum(["conjunction", "sextile", "square", "trine", "opposition"]),
    orb: z.number(),
  }),
  intensity: z.enum(["mild", "moderate", "strong"]),
  label: z.string(),
  description: z.string(),
  transitPosition: positionSchema,
  natalPosition: positionSchema,
  timing: z.optional(
    z.object({
      motion: z.enum(["applying", "separating"]),
      exact: z.optional(timingTime),
      closest: z.optional(timingTime),
      start: z.optional(timingTime),
      end: z.optional(timingTime),
      retrograde: z.boolean(),
      station: z.optional(z.enum(["retrograde", "direct"])),
    })
  ),
});

export const readingDateSchema = z.iso.datetime({ offset: true });

const houseSystem = z.enum(["placidus", "koch", "whole-sign", "equal", "porphyry", "regiomontanus"]);
const houses = z.object({
  requested: houseSystem,
  system: houseSystem,
  fallback: z.boolean(),
  cusps: z.array(z.number()).check(z.length(12)),
});
/** A chart's houses in every system (NatalChart.houses, TransitResult.natalHouses). */
export const housesSchema = z.record(houseSystem, houses);

export const readingSnapshotSchema = z.object({
  version: z.literal(1),
  transits: z.array(transitSchema).check(z.maxLength(100)),
  natalPositions: z.array(positionSchema).check(z.maxLength(10)),
  birthTimeKnown: z.boolean(),
  /** Fingerprint of the birth details it was calculated for (birthDetailsKey); absent in older readings. */
  detailsKey: z.optional(z.string().check(z.regex(/^[0-9a-f]{14}$/))),
  /** The birth houses the transits are placed in (#290): with a birth time, in readings saved since. */
  natalHouses: z.optional(housesSchema),
  /** The sky and the birth angles for the transit wheel (#290), in readings saved since. */
  currentPositions: z.optional(z.array(positionSchema).check(z.maxLength(10))),
  natalAngles: z.optional(anglesSchema),
});

export type ReadingSnapshot = z.infer<typeof readingSnapshotSchema>;

const nodeContact = z.object({
  id: z.string(),
  planet: planetSchema,
  node: z.enum(["North Node", "South Node"]),
  orb: z.number(),
});
const nodeLongitudes = z.object({
  north: z.number(),
  south: z.number(),
  contacts: z.array(nodeContact).check(z.maxLength(20)),
});

/**
 * A chart as /api/chart, /api/solar-return and /api/synastry cast it (NatalChart), so a saved return or synastry
 * opens without calculating, and a reply is checked before it is shown (lib/readings/replies.ts).
 */
export const chartSchema = z.object({
  planets: z
    .array(z.extend(positionSchema, { retrograde: z.boolean(), house: z.optional(z.int().check(z.gte(1), z.lte(12))) }))
    .check(z.maxLength(10)),
  aspects: z
    .array(
      z.object({
        id: z.string(),
        planetA: planetSchema,
        planetB: planetSchema,
        aspect: z.object({
          type: z.enum(["conjunction", "sextile", "square", "trine", "opposition"]),
          orb: z.number(),
        }),
      })
    )
    .check(z.maxLength(100)),
  nodes: z.object({ true: nodeLongitudes, mean: nodeLongitudes }),
  angles: z.optional(anglesSchema),
  houses: z.optional(housesSchema),
  birthTimeKnown: z.boolean(),
  calculatedFor: z.string(),
});

/** A saved solar return: told apart from a transit reading by `kind`, which those never have. */
export const solarReturnSnapshotSchema = z.object({
  version: z.literal(1),
  kind: z.literal("solar-return"),
  year: z.int(),
  /** The exact return moment (UTC), and the zone of the place it was cast for, to show it in local time. */
  moment: readingDateSchema,
  timezone: z.string().check(z.maxLength(100)),
  approximate: z.boolean(),
  /** The name of the place when the reader changed it; null for the birthplace, whose name isn't kept. */
  placeName: z.nullable(z.string().check(z.maxLength(300))),
  detailsKey: z.optional(z.string().check(z.regex(/^[0-9a-f]{14}$/))),
  chart: chartSchema,
});

export type SolarReturnSnapshot = z.infer<typeof solarReturnSnapshotSchema>;

const detailsKey = z.string().check(z.regex(/^[0-9a-f]{14}$/));
export const aspectTypeSchema = z.enum(["conjunction", "sextile", "square", "trine", "opposition"]);

/** An aspect between two people's charts, as /api/synastry sends it. */
export const synastryAspectSchema = z.object({
  id: z.string(),
  planetA: planetSchema,
  planetB: planetSchema,
  aspect: z.object({ type: aspectTypeSchema, orb: z.number() }),
  theme: z.enum(["attraction", "communication", "support", "friction"]),
});

/**
 * A saved synastry (#21): the two names as shown and both birth charts as /api/synastry casts them,
 * so it reopens without calculating. The charts carry each birth moment, which the save help says;
 * the places and coordinates aren't kept (fingerprints only, to recognise the details).
 * Told apart by `kind`. Not linked to a saved person: the names are kept with it.
 */
export const synastrySnapshotSchema = z.object({
  version: z.literal(1),
  kind: z.literal("synastry"),
  names: z.tuple([
    z.string().check(z.minLength(1), z.maxLength(80)),
    z.string().check(z.minLength(1), z.maxLength(80)),
  ]),
  detailsKeys: z.tuple([detailsKey, detailsKey]),
  a: chartSchema,
  b: chartSchema,
  aspects: z.array(synastryAspectSchema).check(z.maxLength(100)),
  /**
   * Whether the first person is the reader, so it reopens worded for them. Absent in comparisons saved
   * before 2026-12-15, whose flag went with the AI summaries (#234): those reopen worded for others.
   */
  forSelf: z.optional(z.boolean()),
});

export type SynastrySnapshot = z.infer<typeof synastrySnapshotSchema>;

/** What a journal row can hold. */
export type SavedSnapshot = ReadingSnapshot | SolarReturnSnapshot | SynastrySnapshot;

/** The snapshot of a synastry as shown: the names and the charts, no raw birth details. */
export function synastrySnapshot(
  reading: SynastryReading,
  people: [
    { name: string; birthData: BirthData; isSelf?: boolean },
    { name: string; birthData: BirthData; isSelf?: boolean },
  ]
): SynastrySnapshot {
  return {
    version: 1,
    kind: "synastry",
    names: [people[0].name.slice(0, 80), people[1].name.slice(0, 80)],
    detailsKeys: [birthDetailsKey(people[0].birthData), birthDetailsKey(people[1].birthData)],
    a: reading.a,
    b: reading.b,
    aspects: reading.aspects,
    forSelf: people[0].isSelf ?? false,
  };
}

/**
 * The journal row of a synastry: the same for the same account, people (in order) and names, so saving
 * it again replaces it instead of adding one.
 */
export function synastryId(owner: string, snapshot: Pick<SynastrySnapshot, "detailsKeys" | "names">): string {
  return uuidFromText(["synastry", owner, ...snapshot.detailsKeys, ...snapshot.names].join("|"));
}

/**
 * The journal row of a solar return: the same for the same account, details, year and place, so
 * saving it again (after switching years and back, or reloading) replaces it instead of adding one.
 */
export function solarReturnId(
  owner: string,
  snapshot: Pick<SolarReturnSnapshot, "detailsKey" | "year" | "placeName">
): string {
  return uuidFromText(
    ["solar-return", owner, snapshot.detailsKey ?? "", snapshot.year, snapshot.placeName ?? ""].join("|")
  );
}

/** The snapshot of a solar return as shown: with no raw birth details, like a transit reading's. */
export function solarReturnSnapshot(
  solarReturn: SolarReturn,
  birthData: BirthData,
  placeName: string | null
): SolarReturnSnapshot {
  return {
    version: 1,
    kind: "solar-return",
    year: solarReturn.year,
    moment: solarReturn.moment,
    timezone: solarReturn.timezone,
    approximate: solarReturn.approximate,
    placeName,
    detailsKey: birthDetailsKey(birthData),
    chart: solarReturn.chart,
  };
}

/**
 * Reuse the journal ID even if the save button unmounts while a request is in flight. With
 * `fixedId`, the reading always has that ID (a solar return: saving it again replaces its row).
 * It also remembers whether the reading was saved, so results brought back (e.g. by Back) show as saved.
 */
export function createReadingSaveAttempt(fixedId?: string) {
  let id: string | undefined;
  let saved = false;
  return {
    getId: () => (id ??= fixedId ?? randomUuid()),
    isSaved: () => saved,
    markSaved: (value: boolean) => {
      saved = value;
    },
    /** A new reading: a new ID (unless fixed), not saved. */
    reset: () => {
      id = undefined;
      saved = false;
    },
  };
}

export type ReadingSaveAttempt = ReturnType<typeof createReadingSaveAttempt>;

/**
 * A fingerprint of what a calculation depends on (birth date, time and coordinates), so a saved
 * reading can tell whether it was calculated for the details shown now without storing them. A
 * 53-bit hash (cyrb53) as 14 hex digits; not a secure hash, only a comparison key.
 */
export function birthDetailsKey(data: Pick<BirthData, "birthDate" | "birthTime" | "lat" | "lon">): string {
  const text = [data.birthDate, data.birthTime || "", data.lat ?? "", data.lon ?? ""].join("|");
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const code = text.charCodeAt(i);
    h1 = Math.imul(h1 ^ code, 2654435761);
    h2 = Math.imul(h2 ^ code, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, "0");
}

/**
 * Only save what was displayed, with no raw birth details: whether a birth time
 * was known, and a fingerprint of the details (birthDetailsKey) to recognise them later.
 */
export function readingSnapshot(result: TransitResult, birthData: BirthData): ReadingSnapshot {
  return {
    version: 1,
    transits: result.transits,
    natalPositions: result.natalPositions,
    birthTimeKnown: Boolean(birthData.birthTime),
    detailsKey: birthDetailsKey(birthData),
    ...(result.natalHouses && { natalHouses: result.natalHouses }),
    ...(result.currentPositions.length > 0 && { currentPositions: result.currentPositions }),
    ...(result.natalAngles && { natalAngles: result.natalAngles }),
  };
}

/**
 * One page of the journal list. `rows` may hold one row more than the page size: the first of the
 * next page, loaded to know there's more and to move up when a row on this page is deleted.
 */
export type JournalPage<T> = { rows: T[]; hasMore: boolean };

/** A page as loaded with a look-ahead row (`pageSize + 1` rows asked for). */
export function journalPage<T>(loaded: T[], pageSize: number): JournalPage<T> {
  return { rows: loaded, hasMore: loaded.length > pageSize };
}

/**
 * The journal list after a reading on `page` was deleted. The next row moves up into the deleted
 * one's place; an emptied page goes back one page. A later page stays offered (`hasMore`) even
 * once its first row moved up, since there may be more after it; the next load says for sure.
 * Focus moves to the row now in the deleted one's place, else the one before it; null means the
 * heading.
 */
export function afterReadingDeleted<T extends { id: string }>(
  current: JournalPage<T>,
  id: string,
  page: number,
  pageSize: number
): { list: JournalPage<T>; page: number; focusId: string | null } {
  const index = current.rows.findIndex((row) => row.id === id);
  const rows = current.rows.filter((row) => row.id !== id);
  const list = { rows, hasMore: current.hasMore };
  const shown = rows.slice(0, pageSize);
  if (shown.length === 0) return { list, page: Math.max(page - 1, 0), focusId: null };
  const at = index < 0 ? -1 : Math.min(index, shown.length - 1);
  return { list, page, focusId: shown[at]?.id ?? null };
}
