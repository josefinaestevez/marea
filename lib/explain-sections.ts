/**
 * The "Explain this" section for each part of a reading, built from the calculated data (#23).
 * Client-safe.
 */
import type { ExplainSection } from "@/lib/explain";
import { toZodiacDegree } from "@/lib/natal/format";
import { dependsOnBirthTime } from "@/lib/readings/birth-time";
import { transitIntensity } from "@/lib/transits/rank";
import type { ChartView, Planet, PlanetPosition, Transit } from "@/types";

/** A transit card's section. `birthTimeKnown` false marks transits to the time-sensitive bodies. */
/** `house`: the birth house the moving planet is passing through, when the houses are known (#290). */
export function transitSection(transit: Transit, birthTimeKnown?: boolean, house?: number): ExplainSection {
  return {
    kind: "transit",
    transitPlanet: transit.transitPlanet,
    natalPlanet: transit.natalPlanet,
    aspect: transit.aspect.type,
    orb: transit.aspect.orb,
    // From the score that orders the cards, so saved readings show the current badge too (#305).
    intensity: transitIntensity(transit, birthTimeKnown !== false),
    approximate: birthTimeKnown === false && dependsOnBirthTime(transit.natalPlanet),
    sign: transit.transitPosition.sign,
    ...(house !== undefined && { house }),
  };
}

export function natalPositionsSection(
  transits: Transit[],
  natalPositions: PlanetPosition[],
  birthTimeKnown?: boolean
): ExplainSection {
  return {
    kind: "natalPositions",
    hasTransits: transits.length > 0,
    approximate: birthTimeKnown === false && natalPositions.some((p) => dependsOnBirthTime(p.planet)),
  };
}

/** Whether a chart result involving these bodies is approximate: no birth time, and it depends on it. */
export const chartApproximate = (chart: ChartView, ...bodies: string[]) =>
  !chart.birthTimeKnown && dependsOnBirthTime(...bodies);

/** Which part of the birth chart an "Explain this" is for. */
export type ChartSectionTarget = { kind: "wheel" | "planets" | "angles" | "houses" | "aspects" };

/**
 * The solar return's list of planets (#347), read for the year. Its houses count only with a birth time, as in the
 * lines under the rows; the page's own note covers a missing birth time, since the shared ≈ note is about the natal Moon.
 */
export function returnPlanetsSection(chart: ChartView): ExplainSection {
  return {
    kind: "planets",
    hasHouses: Boolean(chart.houses) && chart.birthTimeKnown,
    retrograde: chart.planets.some((planet) => planet.retrograde),
    nodeType: chart.nodeType,
    approximate: false,
    year: true,
  };
}

/** A birth chart section, or undefined when the chart doesn't have it (no planet, no houses). */
export function chartSection(chart: ChartView, target: ChartSectionTarget): ExplainSection | undefined {
  switch (target.kind) {
    case "wheel":
      return { kind: "wheel", hasHouses: Boolean(chart.houses), approximate: !chart.birthTimeKnown };
    case "planets":
      return {
        kind: "planets",
        hasHouses: Boolean(chart.houses),
        retrograde: chart.planets.some((planet) => planet.retrograde),
        nodeType: chart.nodeType,
        approximate: !chart.birthTimeKnown,
      };
    case "angles":
      return (
        chart.angles && {
          kind: "angles",
          ascendant: toZodiacDegree(chart.angles.ascendant).sign,
          midheaven: toZodiacDegree(chart.angles.midheaven).sign,
        }
      );
    case "houses":
      return chart.houses && { kind: "houses", system: chart.houses.system };
    case "aspects":
      return {
        kind: "aspects",
        count: chart.aspects.length + chart.nodes.contacts.length,
        approximate:
          chart.aspects.some(({ planetA, planetB }) => chartApproximate(chart, planetA, planetB)) ||
          chart.nodes.contacts.some(({ planet }) => chartApproximate(chart, planet)),
      };
  }
}
