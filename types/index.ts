import type {
  NatalChart,
  Planet,
  Transit as CalculatedTransit,
  TransitResult as CalculatedTransitResult,
  TransitTiming,
} from "@josefinaestevez/astrology";
import type { BirthDateRangeError } from "@/lib/birth-date";

// All core domain types for the app

// What the calculations return comes from the package; only what this app adds to it is defined here.
export type {
  Aspect,
  AspectType,
  ChartSettings,
  ChartView,
  CrossAspect,
  HouseSystem,
  LunarNode,
  NatalAngles,
  NatalAspect,
  NatalChart,
  NatalHouses,
  NatalPlanet,
  NodeContact,
  NodeLongitudes,
  NodePosition,
  NodeType,
  Planet,
  PlanetPosition,
  SolarReturnComparison,
  SynastryAspect,
  SynastryReading,
  SynastryTheme,
  TransitIntensity,
  TransitTiming,
  ZodiacSign,
} from "@josefinaestevez/astrology";

// Input from the user
export interface BirthData {
  birthDate: string; // ISO date string, e.g. "1990-06-15"
  birthPlace: string; // display name, e.g. "New York City, New York, United States"
  birthTime?: string; // optional, HH:MM format, e.g. "14:30"
  lat?: number; // from place autocomplete; used to resolve timezone server-side
  lon?: number;
  // Internal — IANA zone resolved from lat/lon by the API route, never sent by the client
  timezone?: string;
}

/** A transit with its words (lib/transits/index.ts). */
export interface Transit extends Omit<CalculatedTransit, "timing"> {
  label: string; // e.g. "Jupiter trine natal Sun"
  description: string; // grounded, readable explanation
  /** When it peaks and how long it lasts; absent in readings saved before it. */
  timing?: TransitTiming;
}

/**
 * Full result returned by the transit service. The birth houses and angles come only with a birth time and place,
 * and are absent in readings saved before them (#290).
 */
export interface TransitResult extends Omit<CalculatedTransitResult, "transits"> {
  transits: Transit[];
}

// API request / response shapes
export interface TransitRequest {
  birthDate: string;
  birthPlace: string;
  birthTime?: string;
  lat?: number;
  lon?: number;
}

export interface TransitResponse {
  data?: TransitResult;
  error?: string;
  field?: TransitInputField;
  birthDateError?: BirthDateRangeError;
}

export type TransitInputField = "birthDate" | "birthTime" | "birthPlace";

/** Why a chosen birthplace can't be used: its timezone is needed to read the birth time. */
/** Why a birth place was refused: no timezone found for it, or none picked from the list (#307). */
export type BirthPlaceError = "noTimezone" | "notChosen";

export interface ChartResponse {
  data?: NatalChart;
  error?: string;
  field?: TransitInputField;
  birthDateError?: BirthDateRangeError;
}

/**
 * A planet of one person's chart on an angle of the other's (findAngleContacts in the package): conjunct or
 * opposite their Ascendant or Midheaven. Worked out in the browser from the two charts (#198).
 */
export interface SynastryAngleContact {
  id: string;
  /** Whose planet it is; the angle is the other person's. */
  owner: "a" | "b";
  planet: Planet;
  angle: "ascendant" | "midheaven";
  aspect: { type: "conjunction" | "opposition"; orb: number };
}
