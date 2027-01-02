/**
 * Checks for the readings' replies, so a 200 with an unexpected body shows the retry state instead of
 * rendering as a reading. The shapes are the journal's (lib/journal.ts), which saved readings already pass.
 */
import * as z from "@/lib/zod";
import {
  anglesSchema,
  aspectTypeSchema,
  chartSchema,
  housesSchema,
  planetSchema,
  positionSchema,
  synastryAspectSchema,
  transitSchema,
} from "@/lib/journal";
import type { SolarReturnReading } from "@/lib/solar-return-reading";
import type { NatalChart, SynastryReading, TransitInputField, TransitResult } from "@/types";

const aspect = z.object({ type: aspectTypeSchema, orb: z.number() });

const transitResult = z.object({
  transits: z.array(transitSchema),
  natalPositions: z.array(positionSchema),
  currentPositions: z.array(positionSchema),
  calculatedFor: z.string(),
  natalHouses: z.optional(housesSchema),
  natalAngles: z.optional(anglesSchema),
});

const solarReturnReading = z.object({
  year: z.int(),
  moment: z.string(),
  timezone: z.string(),
  chart: chartSchema,
  approximate: z.boolean(),
  comparison: z.object({
    natal: chartSchema,
    aspects: z.array(z.object({ id: z.string(), returnPlanet: planetSchema, natalPlanet: planetSchema, aspect })),
  }),
});

const synastryReading = z.object({ a: chartSchema, b: chartSchema, aspects: z.array(synastryAspectSchema) });

/** A type guard from a schema; the value is kept as sent (parsing would drop keys the schema doesn't list). */
function guard<T>(schema: z.ZodMiniType<T>) {
  return (value: unknown): value is T => schema.safeParse(value).success;
}

export const isTransitResult = guard<TransitResult>(transitResult);
export const isNatalChart = guard<NatalChart>(chartSchema);
export const isSolarReturnReading = guard<SolarReturnReading>(solarReturnReading);
export const isSynastryReading = guard<SynastryReading>(synastryReading);

const inputField = z.enum(["birthDate", "birthTime", "birthPlace"]);
export const isInputField = guard<TransitInputField>(inputField);

const synastryRejection = z.object({
  person: z.enum(["a", "b"]),
  field: z.optional(inputField),
  birthDateError: z.optional(z.enum(["tooEarly", "future"])),
  birthPlaceError: z.optional(z.enum(["noTimezone", "notChosen"])),
});
/** /api/synastry's 400 for one person's details: whose, and the field to fix (none if the check itself failed). */
export const isSynastryRejection = guard<z.infer<typeof synastryRejection>>(synastryRejection);
