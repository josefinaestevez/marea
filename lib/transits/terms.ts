import type { GlossaryTerm } from "@/lib/glossary";
import { ZODIAC_SIGNS } from "@josefinaestevez/astrology";
import type { AspectType, Planet, Transit } from "@/types";

const ASPECTS: readonly AspectType[] = ["conjunction", "sextile", "square", "trine", "opposition"];
const PLANETS: readonly Planet[] = [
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

/**
 * The words a transits reading uses, for its one list at the end (#362) in place of a list on every card: what a
 * transit, natal and the orb are, the house with a birth time, then the aspects, planets and signs of the cards
 * shown, each once, in the zodiac's usual order.
 */
export function transitTerms(transits: readonly Transit[], hasHouses: boolean): GlossaryTerm[] {
  if (transits.length === 0) return [];
  const aspects = new Set(transits.map((transit) => transit.aspect.type));
  const planets = new Set(transits.flatMap((transit) => [transit.transitPlanet, transit.natalPlanet]));
  const signs = new Set(transits.map((transit) => transit.transitPosition.sign));
  return [
    "transit",
    "natal",
    "orb",
    ...(hasHouses ? (["house"] as const) : []),
    ...ASPECTS.filter((aspect) => aspects.has(aspect)),
    ...PLANETS.filter((planet) => planets.has(planet)),
    ...ZODIAC_SIGNS.filter((sign) => signs.has(sign)),
  ];
}
