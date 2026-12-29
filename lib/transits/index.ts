/**
 * Transit service: the single entry point for all transit calculations. The aspects, their strength and their
 * timing come from @josefinaestevez/astrology; the words are added here.
 *
 * Expects input already validated at the API boundary. A failed calculation throws, and the API
 * routes answer with an error the reader can retry.
 */
import { getTransits } from "@josefinaestevez/astrology";
import type { BirthData, TransitResult } from "@/types";
import { generateTransitDescription, generateTransitLabel } from "./interpretations";

/** The transits at `now`, each with its label and description in English (saved readings keep both). */
export function fetchTransits(birthData: BirthData, now?: Date): TransitResult {
  const result = getTransits(birthData, now);
  return {
    ...result,
    transits: result.transits.map((transit) => {
      const { transitPlanet, natalPlanet, aspect } = transit;
      return {
        ...transit,
        label: generateTransitLabel(transitPlanet, aspect.type, natalPlanet),
        description: generateTransitDescription(transitPlanet, natalPlanet, aspect.type),
      };
    }),
  };
}
