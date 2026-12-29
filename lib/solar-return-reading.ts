import {
  compareWithBirthChart,
  computeSolarReturn,
  type SolarReturn as CalculatedReturn,
} from "@josefinaestevez/astrology";
import { usableTimezone } from "@/lib/geo/timezone";
import type { BirthData, SolarReturnComparison } from "@/types";

export interface SolarReturn extends CalculatedReturn {
  /** The IANA zone of the return place, to show the moment in local time. */
  timezone: string;
}

/** What /api/solar-return answers: the return and how it compares with the birth chart. */
export interface SolarReturnReading extends SolarReturn {
  comparison: SolarReturnComparison;
}

/**
 * The solar return for `year`, cast for `place`, with the zone of that place and the birth chart to read it
 * against (#22). Server-side only (ephemeris and time zones); the browser takes just the types from here.
 */
export function solarReturnReading(
  birthData: BirthData,
  year: number,
  place: { lat: number; lon: number } | null
): SolarReturnReading {
  const solarReturn = computeSolarReturn(birthData, year, place);
  return {
    ...solarReturn,
    timezone: (place && usableTimezone(place.lat, place.lon)) || "UTC",
    comparison: compareWithBirthChart(birthData, solarReturn.chart),
  };
}
