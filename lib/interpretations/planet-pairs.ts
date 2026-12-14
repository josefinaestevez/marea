/**
 * What two planets in aspect can mean (#200, #209), without AI. Shared by every reading that shows
 * aspects: a context-neutral core per planet pair and tone (no owner, no "you", no time), in
 * planet-pairs-core.ts, and personal texts that a context writes for itself where they add something
 * (lib/interpretations/synastry-pairs.ts), shown instead of the core when they exist. Browser-safe.
 */
import type { Language } from "@/lib/language";
import { isGenerational } from "@/lib/natal/aspect-weight";
import type { AspectType, Planet } from "@/types";
import { PAIR_CORE } from "./planet-pairs-core";

/** The planets in the order a pair's key names them. */
export const PAIR_PLANETS: readonly Planet[] = [
  "Sun",
  "Moon",
  "Mercury",
  "Venus",
  "Mars",
  "Jupiter",
  "Saturn",
  "Uranus",
  "Neptune",
  "Pluto",
];

/** Flowing: trine and sextile. Tense: square and opposition. A conjunction takes its planets' tone. */
export type PairTone = "flowing" | "tense";

/** An unordered pair, the planets in PAIR_PLANETS order: "Sun-Moon", "Venus-Venus". */
export type PairKey = `${Planet}-${Planet}`;

export type PairTexts<T = string> = Record<PairTone, T>;

/** The core texts: every pair that isn't generational, in both tones and both languages. */
export type PairCore = Partial<Record<PairKey, Record<Language, PairTexts>>>;

const rank = (planet: Planet) => PAIR_PLANETS.indexOf(planet);

/** The pair's planets in PAIR_PLANETS order. */
export function orderedPair(a: Planet, b: Planet): [Planet, Planet] {
  return rank(a) <= rank(b) ? [a, b] : [b, a];
}

export function pairKey(a: Planet, b: Planet): PairKey {
  const [low, high] = orderedPair(a, b);
  return `${low}-${high}`;
}

/** Every pair that gets a core text: all unordered pairs, same-planet ones included, but not generational. */
export const PAIR_KEYS: readonly PairKey[] = PAIR_PLANETS.flatMap((a, i) =>
  PAIR_PLANETS.slice(i).map((b) => `${a}-${b}` as PairKey)
).filter((key) => {
  const [a, b] = key.split("-") as [Planet, Planet];
  return !isGenerational(a, b);
});

/** Planets whose meeting is usually read as weight or intensity rather than ease (as in lib/synastry.ts). */
const HEAVY: readonly Planet[] = ["Mars", "Saturn", "Uranus", "Pluto"];

export function pairTone(type: AspectType, a: Planet, b: Planet): PairTone {
  if (type === "trine" || type === "sextile") return "flowing";
  if (type === "square" || type === "opposition") return "tense";
  return HEAVY.includes(a) || HEAVY.includes(b) ? "tense" : "flowing";
}

/** The one line for a pair of outer planets, which a whole generation shares. */
export const GENERATIONAL_TEXT: Record<Language, string> = {
  en: "Both planets move so slowly that people born a few years apart share this contact: it speaks of a generation more than of anyone in particular.",
  es: "Los dos planetas se mueven tan despacio que lo comparten personas nacidas con pocos años de diferencia: habla más de una generación que de alguien en particular.",
};

/** The core text for two planets in this tone (see pairTone), or the generational line. */
export function pairCoreText(a: Planet, b: Planet, tone: PairTone, language: Language): string | undefined {
  if (isGenerational(a, b)) return GENERATIONAL_TEXT[language];
  return PAIR_CORE[pairKey(a, b)]?.[language][tone];
}
