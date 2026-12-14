/**
 * Essential dignities (#204): whether a planet is in a sign it rules (domicile), is exalted in, or sits
 * opposite one of those (detriment, fall). Traditional table, with the modern rulers of Scorpio (Pluto),
 * Aquarius (Uranus) and Pisces (Neptune) marked as modern. A fact about the placement, not a verdict.
 * Dependency-free, so it runs in the browser from a ChartView.
 */
import type { Planet, ZodiacSign } from "@/types";
import { MODERN_RULERS, TRADITIONAL_RULERS } from "@/lib/natal/overview";
import { ZODIAC_SIGNS } from "@/lib/zodiac";

export type DignityKind = "domicile" | "exaltation" | "detriment" | "fall";

export interface Dignity {
  kind: DignityKind;
  /** From the modern rulers (Uranus, Neptune, Pluto) rather than the traditional table. */
  modern?: true;
}

/** Each traditional planet's sign of exaltation. The outer planets have no agreed one. */
export const EXALTATIONS: Partial<Record<Planet, ZodiacSign>> = {
  Sun: "Aries",
  Moon: "Taurus",
  Mercury: "Virgo",
  Venus: "Pisces",
  Mars: "Capricorn",
  Jupiter: "Cancer",
  Saturn: "Libra",
};

const opposite = (sign: ZodiacSign): ZodiacSign => ZODIAC_SIGNS[(ZODIAC_SIGNS.indexOf(sign) + 6) % 12];

const ruledBy = (rulers: Partial<Record<ZodiacSign, Planet>>, planet: Planet): ZodiacSign[] =>
  ZODIAC_SIGNS.filter((sign) => rulers[sign] === planet);

/**
 * The planet's dignities in a sign, in the order domicile, exaltation, detriment, fall. Usually none or
 * one; Mercury has two in Virgo (domicile and exaltation) and two in Pisces (detriment and fall).
 */
export function dignities(planet: Planet, sign: ZodiacSign): Dignity[] {
  const traditional = ruledBy(TRADITIONAL_RULERS, planet);
  const modern = ruledBy(MODERN_RULERS, planet);
  const exaltation = EXALTATIONS[planet];
  const result: Dignity[] = [];
  if (traditional.includes(sign)) result.push({ kind: "domicile" });
  else if (modern.includes(sign)) result.push({ kind: "domicile", modern: true });
  if (exaltation === sign) result.push({ kind: "exaltation" });
  if (traditional.map(opposite).includes(sign)) result.push({ kind: "detriment" });
  else if (modern.map(opposite).includes(sign)) result.push({ kind: "detriment", modern: true });
  if (exaltation && opposite(exaltation) === sign) result.push({ kind: "fall" });
  return result;
}
