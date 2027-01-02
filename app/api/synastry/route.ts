import { NextResponse } from "next/server";
import { computeSynastry } from "@josefinaestevez/astrology";
import { synastryErrorBody, validateSynastryRequest, type SynastryPerson } from "@/lib/synastry-request";
import type { BirthDateRangeError } from "@/lib/birth-date";
import type { BirthPlaceError, SynastryReading, TransitInputField } from "@/types";
import { calculationLimit } from "@/lib/calculation-limit";

export interface SynastryResponse {
  data?: SynastryReading;
  error?: string;
  field?: TransitInputField;
  birthDateError?: BirthDateRangeError;
  birthPlaceError?: BirthPlaceError;
  /** Whose details were rejected. */
  person?: SynastryPerson;
}

/**
 * POST /api/synastry: two birth charts and the aspects between them (#21), for `{ a, b }`, each with
 * the same birth details as /api/chart. Nothing is stored: the details are used for this answer only.
 */
export async function POST(request: Request) {
  const limited = await calculationLimit(request);
  if (limited) return limited;

  const validation = validateSynastryRequest(await request.json().catch(() => undefined));
  if (!validation.ok) {
    return NextResponse.json<SynastryResponse>(synastryErrorBody(validation), { status: 400 });
  }

  try {
    return NextResponse.json<SynastryResponse>({ data: computeSynastry(validation.a, validation.b) });
  } catch (err) {
    console.error("[/api/synastry] Calculation failed:", err);
    return NextResponse.json<SynastryResponse>(
      { error: "Failed to compare these charts. Please try again." },
      { status: 500 }
    );
  }
}
