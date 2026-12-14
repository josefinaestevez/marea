/**
 * Checks for the readings' replies, so a 200 with an unexpected body shows the retry state instead of
 * rendering as a reading. The shapes are the journal's (lib/journal.ts), which saved readings already pass.
 */
import * as z from "@/lib/zod";
import { chartSchema, positionSchema, transitSchema } from "@/lib/journal";
import type { SolarReturnReading } from "@/lib/solar-return";
import type { NatalChart, SynastryReading, TransitInputField, TransitResult } from "@/types";

const planet = z.enum(["Sun", "Moon", "Mercury", "Venus", "Mars", "Jupiter", "Saturn", "Uranus", "Neptune", "Pluto"]);
const aspect = z.object({
  type: z.enum(["conjunction", "sextile", "square", "trine", "opposition"]),
  orb: z.number(),
});

const transitResult = z.object({
  transits: z.array(transitSchema),
  natalPositions: z.array(positionSchema),
  currentPositions: z.array(positionSchema),
  calculatedFor: z.string(),
});

const solarReturnReading = z.object({
  year: z.int(),
  moment: z.string(),
  timezone: z.string(),
  chart: chartSchema,
  approximate: z.boolean(),
  comparison: z.object({
    natal: chartSchema,
    aspects: z.array(z.object({ id: z.string(), returnPlanet: planet, natalPlanet: planet, aspect })),
  }),
});

const synastryReading = z.object({
  a: chartSchema,
  b: chartSchema,
  aspects: z.array(
    z.object({
      id: z.string(),
      planetA: planet,
      planetB: planet,
      aspect,
      theme: z.enum(["attraction", "communication", "support", "friction"]),
    })
  ),
});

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
  birthPlaceError: z.optional(z.literal("noTimezone")),
});
/** /api/synastry's 400 for one person's details: whose, and the field to fix (none if the check itself failed). */
export const isSynastryRejection = guard<z.infer<typeof synastryRejection>>(synastryRejection);
