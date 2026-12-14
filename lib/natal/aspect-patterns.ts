/**
 * The birth chart's key aspects and aspect patterns (#205), without AI. Key aspects rank the chart's own
 * aspects with the shared weighting (lib/natal/aspect-weight.ts) and the birth chart orbs; patterns are
 * shapes several aspects make together. Dependency-free, so it runs in the browser from a ChartView, and
 * a solar return's own chart gets the same.
 */
import type { AspectType, ChartView, NatalAspect, Planet } from "@/types";
import { aspectWeight, isGenerational } from "./aspect-weight";
import { signElement, signModality, type Element, type Modality } from "./balance";
import { toZodiacDegree } from "./format";
import { natalOrb } from "./orbs";
import { dependsOnBirthTime } from "./time-sensitive";

/** How many aspects the Key aspects list shows, at most. */
export const KEY_ASPECTS = 5;

/** Whether this aspect depends on a birth time the chart doesn't have (the Moon without one). */
const untimed = (chart: Pick<ChartView, "birthTimeKnown">, ...planets: Planet[]) =>
  !chart.birthTimeKnown && dependsOnBirthTime(...planets);

/**
 * How strong an aspect within one chart is: its weight with the birth chart orbs it was found with. One
 * that depends on a missing birth time counts half; one between two outer planets, which a generation
 * shares, scores 0.
 */
export function natalAspectScore(aspect: NatalAspect, chart: Pick<ChartView, "birthTimeKnown">): number {
  const { planetA, planetB } = aspect;
  if (isGenerational(planetA, planetB)) return 0;
  return aspectWeight(planetA, planetB, aspect.aspect, natalOrb) * (untimed(chart, planetA, planetB) ? 0.5 : 1);
}

/** The strongest aspects, strongest first (tightest first on a tie), leaving out generational ones. */
export function keyAspects(chart: Pick<ChartView, "aspects" | "birthTimeKnown">, count = KEY_ASPECTS): NatalAspect[] {
  return chart.aspects
    .map((aspect) => ({ aspect, score: natalAspectScore(aspect, chart) }))
    .filter(({ score }) => score > 0)
    .sort((x, y) => y.score - x.score || x.aspect.aspect.orb - y.aspect.aspect.orb)
    .slice(0, count)
    .map(({ aspect }) => aspect);
}

/**
 * The widest orb an aspect can have to count toward a pattern. The birth chart's own orbs go up to 10°
 * with the Sun or Moon, but a shape built from aspects that wide isn't one most astrologers would name.
 */
export const PATTERN_ORB = 8;

/** What the pattern's planets have in common, when they all share it. */
export type PatternShared = { kind: "element"; element: Element } | { kind: "modality"; modality: Modality };

export type AspectPattern =
  /** Two planets in opposition, both square a third: the apex, where the tension looks for an outlet. */
  | { type: "T-square"; opposition: [Planet, Planet]; apex: Planet; shared?: PatternShared }
  /** Three planets, each trine the other two. */
  | { type: "grand trine"; planets: [Planet, Planet, Planet]; shared?: PatternShared }
  /** Two oppositions whose four planets are each square the two of the other opposition. */
  | { type: "grand cross"; oppositions: [[Planet, Planet], [Planet, Planet]]; shared?: PatternShared };

export type AspectPatternType = AspectPattern["type"];

/** Every planet in a pattern. */
export function patternPlanets(pattern: AspectPattern): Planet[] {
  switch (pattern.type) {
    case "T-square":
      return [...pattern.opposition, pattern.apex];
    case "grand cross":
      return pattern.oppositions.flat();
    case "grand trine":
      return pattern.planets;
  }
}

/** Whether a pattern depends on a birth time the chart doesn't have. */
export const patternApproximate = (pattern: AspectPattern, chart: Pick<ChartView, "birthTimeKnown">) =>
  untimed(chart, ...patternPlanets(pattern));

/** All the same, or undefined. */
function same<T>(values: T[]): T | undefined {
  return values.every((value) => value === values[0]) ? values[0] : undefined;
}

/**
 * Finds the patterns the chart's own aspects make, in this order: grand crosses, T-squares, grand trines.
 * A T-square inside a grand cross isn't listed again. Each pattern says what its planets share: the
 * element for a grand trine, the modality for a T-square or grand cross. A pattern whose planets sit in
 * signs that don't match (near a sign's edge) shares nothing. Only aspects within PATTERN_ORB count. Stelliums are At a glance's
 * (lib/natal/overview.ts), by sign and house, not repeated here.
 */
export function aspectPatterns(chart: Pick<ChartView, "planets" | "aspects">): AspectPattern[] {
  const planets = chart.planets.map(({ planet }) => planet);
  const signs = new Map(chart.planets.map(({ planet, longitude }) => [planet, toZodiacDegree(longitude).sign]));
  const found = new Map<string, { type: AspectType; orb: number }>();
  const pair = (a: Planet, b: Planet) => [a, b].sort().join("|");
  for (const { planetA, planetB, aspect } of chart.aspects) found.set(pair(planetA, planetB), aspect);
  const is = (a: Planet, b: Planet, type: AspectType) => {
    const aspect = found.get(pair(a, b));
    return aspect?.type === type && aspect.orb <= PATTERN_ORB;
  };

  const signsOf = (group: Planet[]) => group.map((planet) => signs.get(planet)!);
  const byElement = (group: Planet[]): PatternShared | undefined => {
    const element = same(signsOf(group).map(signElement));
    return element && { kind: "element", element };
  };
  const byModality = (group: Planet[]): PatternShared | undefined => {
    const modality = same(signsOf(group).map(signModality));
    return modality && { kind: "modality", modality };
  };

  const patterns: AspectPattern[] = [];

  // Grand crosses: two oppositions, each planet square both planets of the other.
  const oppositions: [Planet, Planet][] = [];
  for (let i = 0; i < planets.length; i++) {
    for (let j = i + 1; j < planets.length; j++) {
      if (is(planets[i], planets[j], "opposition")) oppositions.push([planets[i], planets[j]]);
    }
  }
  const crosses: Planet[][] = [];
  for (let i = 0; i < oppositions.length; i++) {
    for (let j = i + 1; j < oppositions.length; j++) {
      const [a, b] = oppositions[i];
      const [c, d] = oppositions[j];
      if (new Set([a, b, c, d]).size < 4) continue;
      if ([a, b].every((x) => [c, d].every((y) => is(x, y, "square")))) {
        const group = [a, b, c, d];
        crosses.push(group);
        patterns.push({
          type: "grand cross",
          oppositions: [oppositions[i], oppositions[j]],
          shared: byModality(group),
        });
      }
    }
  }

  // T-squares: an opposition and a planet square both ends, unless all three are in a grand cross.
  for (const [a, b] of oppositions) {
    for (const apex of planets) {
      if (apex === a || apex === b || !is(apex, a, "square") || !is(apex, b, "square")) continue;
      if (crosses.some((cross) => [a, b, apex].every((planet) => cross.includes(planet)))) continue;
      patterns.push({ type: "T-square", opposition: [a, b], apex, shared: byModality([a, b, apex]) });
    }
  }

  // Grand trines: three planets, each trine the other two.
  for (let i = 0; i < planets.length; i++) {
    for (let j = i + 1; j < planets.length; j++) {
      if (!is(planets[i], planets[j], "trine")) continue;
      for (let k = j + 1; k < planets.length; k++) {
        if (is(planets[i], planets[k], "trine") && is(planets[j], planets[k], "trine")) {
          const group: [Planet, Planet, Planet] = [planets[i], planets[j], planets[k]];
          patterns.push({ type: "grand trine", planets: group, shared: byElement(group) });
        }
      }
    }
  }

  return withoutRepeats(
    patterns,
    // Merging uses the chart's own conjunctions, uncapped: two planets 9° apart still share a corner.
    (a, b) => found.get(pair(a, b))?.type === "conjunction",
    (group) => totalOrb(group, found, pair)
  );
}

/** The orbs of every aspect among a pattern's planets, added up: smaller is tighter. */
function totalOrb(group: Planet[], found: Map<string, { orb: number }>, pair: (a: Planet, b: Planet) => string) {
  let total = 0;
  for (let i = 0; i < group.length; i++) {
    for (let j = i + 1; j < group.length; j++) total += found.get(pair(group[i], group[j]))?.orb ?? 0;
  }
  return total;
}

/**
 * One shape listed once: when two patterns of a type differ only by one planet, and those two planets are
 * conjunct (two planets at one corner), only the tighter is kept. Such a pair always plays the same role
 * in both, since a planet can't be square and opposite the same planet.
 */
function withoutRepeats(
  patterns: AspectPattern[],
  conjunct: (a: Planet, b: Planet) => boolean,
  orbOf: (group: Planet[]) => number
): AspectPattern[] {
  const sameShape = (x: AspectPattern, y: AspectPattern) => {
    if (x.type !== y.type) return false;
    const [px, py] = [patternPlanets(x), patternPlanets(y)];
    const onlyX = px.filter((planet) => !py.includes(planet));
    const onlyY = py.filter((planet) => !px.includes(planet));
    return onlyX.length === 1 && onlyY.length === 1 && conjunct(onlyX[0], onlyY[0]);
  };
  return patterns.filter((pattern, i) =>
    patterns.every((other, j) => {
      if (i === j || !sameShape(pattern, other)) return true;
      const [mine, theirs] = [orbOf(patternPlanets(pattern)), orbOf(patternPlanets(other))];
      // Keep the tighter; on a tie, the one found first.
      return mine < theirs || (mine === theirs && i < j);
    })
  );
}
