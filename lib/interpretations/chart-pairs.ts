/**
 * What two planets in aspect can mean within one chart or between the year and the birth chart (#209):
 * the shared core text (planet-pairs.ts) behind a short framing that says where the pair meets
 * (lib/aspect-meaning-copy.ts), so no context needs texts of its own. Browser-safe.
 */
import { PAIR_FRAMING, type ChartContext } from "@/lib/aspect-meaning-copy";
import type { Language } from "@/lib/language";
import { isGenerational } from "@josefinaestevez/astrology";
import type { AspectType, Planet } from "@/types";
import { pairCoreText, pairTone } from "./planet-pairs";

const lower = (text: string) => text.charAt(0).toLowerCase() + text.slice(1);

/**
 * What an aspect between two planets of one chart can mean, framed for the birth chart or the year's.
 * None for two outer planets in the year's chart: everyone shares that year's aspect, so the
 * generational line (shared by people born a few years apart) doesn't fit it.
 */
export function chartPairText(
  planetA: Planet,
  planetB: Planet,
  type: AspectType,
  context: ChartContext,
  language: Language,
  forSelf: boolean
): string | undefined {
  if (context === "year" && isGenerational(planetA, planetB)) return undefined;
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

/**
 * What a transit can mean (#290): the moving planet and the natal planet it aspects, in the shared pair text.
 * None for a planet on its own natal place (a birthday, a Saturn return): the same-planet texts describe two
 * people, and the card's reading already covers those transits.
 */
export function transitContactText(
  transitPlanet: Planet,
  natalPlanet: Planet,
  type: AspectType,
  language: Language,
  forSelf: boolean
): string | undefined {
  if (transitPlanet === natalPlanet) return undefined;
  const core = pairCoreText(transitPlanet, natalPlanet, pairTone(type, transitPlanet, natalPlanet), language);
  return core && PAIR_FRAMING[language].transit(transitPlanet, natalPlanet, forSelf) + lower(core);
}
