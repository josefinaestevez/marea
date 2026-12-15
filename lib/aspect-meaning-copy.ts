import type { Language } from "@/lib/language";
import { names } from "@/lib/page-copy";
import type { Planet } from "@/types";

/**
 * Copy around what an aspect can mean (#200, #209): the toggle that holds a meaning in the full aspect
 * lists, and the words before the shared planet-pair text (lib/interpretations/planet-pairs.ts) that
 * say where the pair meets, worded for the reader's chart (`forSelf`) or someone else's.
 */

/** Where a pair meets: within the birth chart, within the year's (solar return) chart. */
export type ChartContext = "birth" | "year";

/** The label of the toggle that holds a meaning in the full aspect lists. */
export const MEANING_TOGGLE: Record<Language, string> = {
  en: "What this can mean",
  es: "Qué puede significar",
};

/** "el Sol", "la Luna", "Marte". */
const withArticle = (planet: Planet) =>
  planet === "Sun" ? "el Sol" : planet === "Moon" ? "la Luna" : names.es(planet);

/** The words before the shared text, which follows in lower case. */
export const PAIR_FRAMING = {
  en: {
    birth: (forSelf: boolean) => (forSelf ? "In your chart, " : "In this chart, "),
    year: () => "This year, ",
    /** "Between this year's Saturn and your Venus, ": the year's planet first, whatever the aspect. */
    contact: (year: Planet, natal: Planet, forSelf: boolean) =>
      `Between this year’s ${year} and ${forSelf ? "your" : "the birth"} ${names.en(natal)}, `,
    /** "Between transiting Saturn and your natal Venus, ", "Between the transiting Moon and …": on a transit card (#290). */
    transit: (moving: Planet, natal: Planet, forSelf: boolean) =>
      `Between ${moving === "Sun" || moving === "Moon" ? "the " : ""}transiting ${names.en(moving)} and ${forSelf ? "your" : "the"} natal ${names.en(natal)}, `,
  },
  es: {
    birth: (forSelf: boolean) => (forSelf ? "En tu carta, " : "En esta carta, "),
    year: () => "Este año, ",
    /** "Entre Saturno del año y tu Venus, ", "Entre la Luna del año y el Sol natal, ". */
    contact: (year: Planet, natal: Planet, forSelf: boolean) =>
      `Entre ${withArticle(year)} del año y ${forSelf ? `tu ${names.es(natal)}` : `${withArticle(natal)} natal`}, `,
    /** "Entre Saturno en tránsito y tu Venus natal, ", "Entre la Luna en tránsito y el Sol natal, ". */
    transit: (moving: Planet, natal: Planet, forSelf: boolean) =>
      `Entre ${withArticle(moving)} en tránsito y ${forSelf ? `tu ${names.es(natal)}` : withArticle(natal)} natal, `,
  },
} satisfies Record<
  Language,
  Record<ChartContext, (forSelf: boolean) => string> & {
    contact: (year: Planet, natal: Planet, forSelf: boolean) => string;
    transit: (moving: Planet, natal: Planet, forSelf: boolean) => string;
  }
>;
