/**
 * What two planets in aspect can mean within one chart or between the year and the birth chart (#209):
 * the shared core text (planet-pairs.ts) behind a short framing that says where the pair meets, so no
 * context needs texts of its own. Browser-safe.
 */
import type { Language } from "@/lib/language";
import { names } from "@/lib/page-copy";
import type { AspectType, Planet } from "@/types";
import { pairCoreText, pairTone } from "./planet-pairs";

/** Where a pair meets: within the birth chart, within the year's (solar return) chart. */
export type ChartContext = "birth" | "year";

const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/** "the Sun", "Mars"; "el Sol", "Marte". */
const withArticle: Record<Language, (planet: Planet) => string> = {
  en: (p) => (p === "Sun" || p === "Moon" ? `the ${p}` : p),
  es: (p) => (p === "Sun" ? "el Sol" : p === "Moon" ? "la Luna" : names.es(p)),
};

/** The words before the core text, worded for the reader's chart (`forSelf`) or someone else's. */
export const PAIR_FRAMING = {
  en: {
    birth: (forSelf: boolean) => (forSelf ? "In your chart, " : "In this chart, "),
    year: () => "This year, ",
    /** "With this year's Saturn on your Venus, ". */
    contact: (year: Planet, natal: Planet, forSelf: boolean) =>
      `With this year's ${year} on ${forSelf ? `your ${names.en(natal)}` : `the birth ${names.en(natal)}`}, `,
  },
  es: {
    birth: (forSelf: boolean) => (forSelf ? "En tu carta, " : "En esta carta, "),
    year: () => "Este año, ",
    /** "Con Saturno del año sobre tu Venus, ", "Con la Luna del año sobre el Sol natal, ". */
    contact: (year: Planet, natal: Planet, forSelf: boolean) =>
      `Con ${withArticle.es(year)} del año sobre ${forSelf ? `tu ${names.es(natal)}` : `${withArticle.es(natal)} natal`}, `,
  },
} satisfies Record<
  Language,
  Record<ChartContext, (forSelf: boolean) => string> & {
    contact: (year: Planet, natal: Planet, forSelf: boolean) => string;
  }
>;

/** The label of the toggle that holds a meaning in the full aspect lists. */
export const MEANING_TOGGLE: Record<Language, string> = {
  en: "What this can mean",
  es: "Qué puede significar",
};

/** What an aspect between two planets of one chart can mean, framed for the birth chart or the year's. */
export function chartPairText(
  planetA: Planet,
  planetB: Planet,
  type: AspectType,
  context: ChartContext,
  language: Language,
  forSelf: boolean
): string | undefined {
  const core = pairCoreText(planetA, planetB, pairTone(type, planetA, planetB), language);
  return core && PAIR_FRAMING[language][context](forSelf) + lower(core);
}

/**
 * What a contact from one of the year's planets to a birth planet can mean, the year's planet first.
 * None for the year's Sun on the birth Sun, which is where the return begins and says nothing of its own.
 */
export function returnContactText(
  returnPlanet: Planet,
  natalPlanet: Planet,
  type: AspectType,
  language: Language,
  forSelf: boolean
): string | undefined {
  if (returnPlanet === "Sun" && natalPlanet === "Sun") return undefined;
  const core = pairCoreText(returnPlanet, natalPlanet, pairTone(type, returnPlanet, natalPlanet), language);
  return core && PAIR_FRAMING[language].contact(returnPlanet, natalPlanet, forSelf) + lower(core);
}
