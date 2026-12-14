/**
 * Optional plain-language summary of a natal chart, generated with Gemini.
 * Same guardrails as lib/summary.ts: the prompt is built only from
 * server-computed chart values (no client text), the output is validated with
 * the shared summary schema, and generateJson owns the single retry and the
 * instance-wide call caps.
 */
import { generateJson, geminiDeadline } from "@/lib/gemini";
import { summaryLanguageInstruction, wordingInstruction, type Language } from "@/lib/language";
import { summaryResponseSchema, type SummaryResponse } from "@/lib/schemas";
import type { ChartView, Planet, TransitRequest } from "@/types";
import {
  aspectPatterns,
  keyAspects,
  natalAspectScore,
  patternApproximate,
  type AspectPattern,
  type PatternShared,
} from "./aspect-patterns";
import {
  dominant,
  ELEMENTS,
  LITTLE_SHARE,
  missing,
  MODALITIES,
  PLENTY_SHARE,
  chartBalance,
  type Balance,
} from "./balance";
import { dignities } from "./dignity";
import { toZodiacDegree } from "./format";
import { chartRuler, hemispheres, stelliums, type Placement } from "./overview";

/** Aspects given to the model: the key aspects the page shows first, then the tightest of the rest. */
const MAX_ASPECTS = 8;

/** A birth chart never changes, so its summary can be kept for a day. */
export const NATAL_SUMMARY_CACHE_TTL_MS = 24 * 3_600_000;

export const NATAL_SYSTEM_PROMPT = `You are a reflective writing assistant that uses a birth chart as a framework for self-inquiry, writing for someone with no astrology knowledge.

Your role is NOT to predict the future, make supernatural claims, or tell the reader who they are. Instead, you offer the chart's symbolism as possibilities the reader can recognise in themselves or set aside.

Rules:
- Do not predict the future.
- Do not make deterministic claims about personality or fate.
- Do not make supernatural, psychic, or mystical claims as facts.
- Keep the tone warm, grounded, and emotionally intelligent.
- Avoid vague spiritual clichés and flattery.
- Be insightful, but humble. Present interpretations as possibilities, not certainties.
- Write in plain everyday language. Never use astrology jargon: no planet names, sign names, house numbers, aspect names, degrees, "natal", "rising", "ascendant" or "orb".

Blend the placements into one coherent picture of tendencies and inner tensions rather than listing them. Give most weight to what stands out (the chart ruler, the balance, any stellium or aspect pattern) and to the key aspects; among the rest, tighter aspects (smaller orb) weigh more.

You must respond with valid JSON only, matching this exact structure:
{
  "headline": string,
  "summary": string,
  "themes": string[],
  "gentle_suggestion": string
}

Field guidance:
- "headline": a short, plain phrase (under 8 words) capturing the chart's overall tone
- "summary": 4-5 short sentences describing tendencies the reader may recognise
- "themes": 2-3 themes of 1-3 words each, e.g. "steady loyalty"
- "gentle_suggestion": one practical, low-pressure sentence the reader could reflect on or try

Return JSON only — no markdown, no code fences, no explanation.`;

/**
 * Cache key: the inputs the chart is computed from (the place name is only a
 * label; the timezone is derived from the coordinates) plus the house system
 * actually used and the node type, which change the prompt. Keying on the
 * system used (not the one requested) lets charts without houses, and
 * Placidus/Koch charts that fell back to Whole Sign, share entries.
 */
export function natalSummaryCacheKey(
  input: TransitRequest,
  view: ChartView,
  language: Language = "en",
  forSelf = true
): string {
  const coordinate = (value: number | undefined) => (value == null ? "" : value.toFixed(4));
  return [
    "natal",
    language,
    forSelf ? "self" : "other",
    input.birthDate,
    input.birthTime ?? "",
    coordinate(input.lat),
    coordinate(input.lon),
    view.houses?.system ?? "none",
    view.nodeType,
  ].join("|");
}

/**
 * The chart's facts as prompt lines, from the computed chart only, as shown with the reader's
 * settings. Shared with the "Explain this" paragraphs (lib/explain-ai.ts).
 */
export function natalChartFacts(chart: ChartView): { placements: string; aspects: string } {
  const planets = chart.planets
    .map((p) => {
      const { sign } = toZodiacDegree(p.longitude);
      const house = p.house ? `, house ${p.house}` : "";
      const retrograde = p.retrograde ? ", retrograde" : "";
      return `- ${p.planet} in ${sign}${house}${retrograde}`;
    })
    .join("\n");

  const angles = chart.angles
    ? `\n\nAscendant in ${toZodiacDegree(chart.angles.ascendant).sign}, Midheaven in ${toZodiacDegree(chart.angles.midheaven).sign}.`
    : chart.birthTimeKnown
      ? "\n\nBirthplace timezone unknown: no ascendant or houses."
      : "\n\nBirth time unknown: no ascendant or houses; the Moon's sign may be uncertain.";

  const nodes = [chart.nodes.north, chart.nodes.south]
    .map(
      ({ node, longitude, house }) =>
        `- ${chart.nodeType === "mean" ? "Mean" : "True"} ${node} in ${toZodiacDegree(longitude).sign}${house ? `, house ${house}` : ""}`
    )
    .join("\n");
  const houseSystem = chart.houses ? `\nHouse system: ${chart.houses.system}.` : "";

  const aspects = rankedAspectLines(chart, MAX_ASPECTS).join("\n");

  return { placements: `${planets}\n${nodes}${angles}${houseSystem}`, aspects: aspects || "- none" };
}

/**
 * The key aspects the page ranks first (lib/natal/aspect-patterns.ts), marked, then the tightest of the
 * rest, leaving out the generational ones the ranking scores 0. A Moon without a birth time is flagged.
 */
export function rankedAspectLines(chart: ChartView, max: number): string[] {
  const key = keyAspects(chart);
  const rest = chart.aspects.filter((aspect) => !key.includes(aspect) && natalAspectScore(aspect, chart) > 0);
  return [...key, ...rest]
    .slice(0, max)
    .map(
      (natal) =>
        `- ${natal.planetA} ${natal.aspect.type} ${natal.planetB} (orb ${natal.aspect.orb}°)` +
        (!chart.birthTimeKnown && (natal.planetA === "Moon" || natal.planetB === "Moon")
          ? " (uncertain: birth time unknown)"
          : "") +
        (key.includes(natal) ? " (key aspect)" : "")
    );
}

/** The heading of rankedAspectLines in a prompt. */
export const ASPECTS_HEADING = "Aspects between planets, the strongest first and marked key aspect, then the tightest";

/** Where the weight falls across elements and modalities, with the thresholds At a glance uses. */
export function balanceFact(balance: Balance): string {
  const lean = <K extends string>(counts: Record<K, number>, order: readonly K[]) => {
    const keys = dominant(counts, order);
    return keys.length && keys.length < order.length && counts[keys[0]] / balance.total >= PLENTY_SHARE ? keys : [];
  };
  const low = <K extends string>(counts: Record<K, number>, order: readonly K[]) => [
    ...missing(counts, order).map((key) => `no ${key}`),
    ...order
      .filter((key) => counts[key] > 0 && counts[key] / balance.total <= LITTLE_SHARE)
      .map((key) => `little ${key} (${counts[key]} of ${balance.total})`),
  ];
  const leans = [
    [lean(balance.elements, ELEMENTS), "element"],
    [lean(balance.modalities, MODALITIES), "modality"],
  ] as const;
  const most = leans
    .filter(([keys]) => keys.length)
    .map(
      ([keys, kind]) =>
        `${keys.join(" and ")} (${keys.length > 1 ? (kind === "element" ? "elements" : "modalities") : kind})`
    );
  const lows = [...low(balance.elements, ELEMENTS), ...low(balance.modalities, MODALITIES)];
  return [most.length ? `most weight in ${most.join(", ")}` : "evenly spread", ...lows].join("; ");
}

const placementFact = ({ planet, sign, house }: Placement) => `${planet} in ${sign}${house ? `, house ${house}` : ""}`;

const sharedFact = (shared?: PatternShared) =>
  shared ? `, all ${shared.kind === "element" ? shared.element : shared.modality}` : "";

function patternFact(pattern: AspectPattern): string {
  switch (pattern.type) {
    case "T-square":
      return `T-square: ${pattern.opposition.join(" opposite ")}, both square ${pattern.apex} (the apex)${sharedFact(pattern.shared)}`;
    case "grand cross":
      return `grand cross: ${pattern.oppositions.map((pair) => pair.join(" opposite ")).join(" and ")}, each square the other pair${sharedFact(pattern.shared)}`;
    case "grand trine":
      return `grand trine: ${pattern.planets.join(", ")}${sharedFact(pattern.shared)}`;
  }
}

/**
 * What the birth chart's At a glance panel and placement lines point out (#203, #204, #205): the chart
 * ruler, the element and modality balance, stelliums, a lopsided hemisphere, aspect patterns and
 * dignities, so the summary leans on what the page shows. Compact: a line each, only what is there.
 */
export function natalGlanceFacts(chart: ChartView): string {
  const uncertain = (...planets: Planet[]) =>
    !chart.birthTimeKnown && planets.includes("Moon") ? " (uncertain: birth time unknown)" : "";
  const lines: string[] = [];
  const ruler = chartRuler(chart);
  if (ruler) {
    lines.push(
      `- Chart ruler (ruler of the Ascendant's sign): ${placementFact(ruler.ruler)}` +
        (ruler.coRuler ? `; modern co-ruler ${placementFact(ruler.coRuler)}` : "")
    );
  }
  lines.push(`- Element and modality balance: ${balanceFact(chartBalance(chart))}`);
  for (const stellium of stelliums(chart)) {
    lines.push(
      `- Stellium in ${stellium.by === "sign" ? stellium.sign : `house ${stellium.house}`}: ${stellium.planets.join(", ")}${uncertain(...stellium.planets)}`
    );
  }
  const halves = hemispheres(chart);
  for (const half of halves?.emphasis ?? []) {
    const where = {
      above: "above the horizon",
      below: "below the horizon",
      east: "in the eastern half",
      west: "in the western half",
    };
    lines.push(`- ${halves!.counts[half]} of ${halves!.total} planets ${where[half]}`);
  }
  for (const pattern of aspectPatterns(chart)) {
    lines.push(
      `- Aspect pattern, ${patternFact(pattern)}${patternApproximate(pattern, chart) ? " (uncertain: birth time unknown)" : ""}`
    );
  }
  // As the placement lines show them: not the Moon's without a birth time, since its sign may be off.
  const dignified = chart.planets.flatMap(({ planet, longitude }) => {
    if (planet === "Moon" && !chart.birthTimeKnown) return [];
    const sign = toZodiacDegree(longitude).sign;
    const kinds = dignities(planet, sign).map(({ kind, modern }) => (modern ? `${kind}, modern rulers` : kind));
    return kinds.length ? [`${planet} in ${sign} (${kinds.join(", ")})`] : [];
  });
  if (dignified.length) lines.push(`- Dignities: ${dignified.join("; ")}`);
  return lines.join("\n");
}

/** Builds the prompt from the computed chart only, as shown with the reader's settings. */
export function buildNatalSummaryPrompt(chart: ChartView, forSelf = true): string {
  const { placements, aspects } = natalChartFacts(chart);
  return (
    `${forSelf ? "The reader's" : "This person's"} birth chart.\n\nPlacements:\n${placements}` +
    `\n\nWhat stands out:\n${natalGlanceFacts(chart)}` +
    `\n\n${ASPECTS_HEADING}:\n${aspects}` +
    `\n\nPlease write the summary of their chart.`
  );
}

export async function generateNatalSummary(
  chart: ChartView,
  deadline = geminiDeadline(),
  language: Language = "en",
  forSelf = true
): Promise<SummaryResponse> {
  return generateJson({
    prompt: buildNatalSummaryPrompt(chart, forSelf),
    systemInstruction: `${NATAL_SYSTEM_PROMPT}\n\n${wordingInstruction(forSelf)}\n\n${summaryLanguageInstruction[language]}`,
    temperature: 0.8,
    schema: summaryResponseSchema,
    deadline,
  });
}
