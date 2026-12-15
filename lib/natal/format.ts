import type { ZodiacSign } from "@/types";
import { ZODIAC_SIGNS } from "@/lib/zodiac";

export interface ZodiacDegree {
  sign: ZodiacSign;
  degrees: number;
  minutes: number;
}

/** Splits a longitude into sign, whole degrees and arcminutes (rounded, so 29°59.7′ becomes the next sign's 0°00′). */
export function toZodiacDegree(longitude: number): ZodiacDegree {
  const totalMinutes = ((Math.round(longitude * 60) % 21_600) + 21_600) % 21_600;
  const sign = ZODIAC_SIGNS[Math.floor(totalMinutes / 1_800)];
  const inSign = totalMinutes % 1_800;
  return { sign, degrees: Math.floor(inSign / 60), minutes: inSign % 60 };
}

/** "14°05′" — degrees and arcminutes within the sign. */
export function formatDegree({ degrees, minutes }: ZodiacDegree): string {
  return `${degrees}°${String(minutes).padStart(2, "0")}′`;
}

/** An orb with one decimal throughout ("1.0", "0.4"; "1,0" in Spanish), so orbs line up and read alike (#314). */
export function formatOrb(orb: number, locale: string): string {
  return orb.toLocaleString(locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}
