"use client";

import { BiWheel } from "@josefinaestevez/astrology/react";
import { usePersonLanguage } from "@/components/ForSelf";
import { wheel } from "@/components/readings/styles";
import type { NatalAngles, NatalHouses, PlanetPosition, Transit } from "@/types";

/**
 * The transit wheel (#290): the birth chart inside, with its houses and angles when the birth time is known, the
 * planets of the reading's moment in the outer ring, and each transit as a line between them. Every value is also in
 * the cards and the natal positions below it.
 */
export default function TransitWheel({
  transits,
  natalPositions,
  currentPositions,
  houses,
  angles,
  approximate,
}: {
  transits: Transit[];
  natalPositions: PlanetPosition[];
  currentPositions: PlanetPosition[];
  /** The birth houses in the reader's house system. */
  houses?: NatalHouses;
  angles?: NatalAngles;
  /** No birth time: the natal Moon is approximate. */
  approximate: boolean;
}) {
  const { copy } = usePersonLanguage();
  const t = copy.transitWheel;

  return (
    <figure>
      <BiWheel
        className={wheel}
        inner={{ planets: natalPositions, houses, angles }}
        outer={{ planets: currentPositions }}
        aspects={transits.map(({ id, transitPlanet, natalPlanet, aspect }) => ({
          id,
          outer: transitPlanet,
          inner: natalPlanet,
          aspect,
        }))}
        label={t.label}
      />
      <figcaption className="mt-3 font-text text-xs text-text-muted">
        {angles ? t.legend : t.legendNoAngles}
        {approximate && ` ${t.approximateMoon}`}
      </figcaption>
    </figure>
  );
}
