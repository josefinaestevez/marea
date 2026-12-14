"use client";

import { useMemo } from "react";
import ApproximateMark from "@/components/ApproximateMark";
import GlossaryLink from "@/components/GlossaryLink";
import { usePersonLanguage } from "@/components/ForSelf";
import Meaning from "@/components/synastry/Meaning";
import { aspectPatternsCopy } from "@/lib/aspect-patterns-copy";
import { chartApproximate } from "@/lib/explain-sections";
import { pairCoreText, pairTone } from "@/lib/interpretations/planet-pairs";
import { aspectPatterns, keyAspects, patternApproximate, patternPlanets } from "@/lib/natal/aspect-patterns";
import { ASPECT_COLORS, ASPECT_SYMBOLS } from "@/lib/symbols";
import type { ChartView, NatalAspect } from "@/types";

const subTitle = "mb-1 font-sans text-sm font-medium text-arcana-parchment";

/** One aspect within a chart: the two planets, the aspect and its orb, and what it can mean when given. */
export function AspectRow({
  chart,
  aspect: { planetA, planetB, aspect },
  meaning,
}: {
  chart: ChartView;
  aspect: NatalAspect;
  meaning?: string;
}) {
  const {
    locale,
    names,
    t: { terms },
  } = usePersonLanguage();
  return (
    <li className="flex flex-wrap items-baseline justify-between gap-x-3 py-2 font-sans text-sm">
      <span className="text-arcana-parchment/90">
        {names(planetA)}{" "}
        <span className={ASPECT_COLORS[aspect.type]}>
          <span aria-hidden>{ASPECT_SYMBOLS[aspect.type]} </span>
          {names(aspect.type)}
        </span>{" "}
        {names(planetB)}
        {chartApproximate(chart, planetA, planetB) && (
          <>
            {" "}
            <ApproximateMark />
          </>
        )}
      </span>
      <span className="text-xs text-arcana-muted">
        {aspect.orb.toLocaleString(locale)}° {terms.orb}
      </span>
      <Meaning text={meaning} toggle={false} label="" context="" />
    </li>
  );
}

/**
 * The chart's key aspects, with what each can mean, and the patterns its aspects make (#205), above the
 * full list of aspects. Nothing when the chart has neither.
 */
export default function KeyAspects({ chart, idPrefix }: { chart: ChartView; idPrefix: string }) {
  const { language } = usePersonLanguage();
  const copy = aspectPatternsCopy[language];
  const key = useMemo(() => keyAspects(chart), [chart]);
  const patterns = useMemo(() => aspectPatterns(chart), [chart]);

  return (
    <>
      {key.length > 0 && (
        <div className="mb-5">
          <h3 id={`${idPrefix}-key-aspects`} className={subTitle}>
            {copy.keyTitle}
          </h3>
          <ul className="divide-y divide-arcana-accent/10">
            {key.map((aspect) => (
              <AspectRow
                key={aspect.id}
                chart={chart}
                aspect={aspect}
                meaning={pairCoreText(
                  aspect.planetA,
                  aspect.planetB,
                  pairTone(aspect.aspect.type, aspect.planetA, aspect.planetB),
                  language
                )}
              />
            ))}
          </ul>
          <p className="mt-2 font-sans text-xs leading-relaxed text-arcana-muted">{copy.keyNote}</p>
        </div>
      )}
      {patterns.length > 0 && (
        <div className="mb-5">
          <h3 id={`${idPrefix}-aspect-patterns`} className={subTitle}>
            {copy.patternsTitle}
          </h3>
          <ul className="divide-y divide-arcana-accent/10">
            {patterns.map((pattern) => (
              <li key={`${pattern.type}-${patternPlanets(pattern).join("-")}`} className="py-2 font-sans text-sm">
                <GlossaryLink term={pattern.type} inline className="text-arcana-parchment/90">
                  {copy.name(pattern)}
                </GlossaryLink>
                {patternApproximate(pattern, chart) && (
                  <>
                    {" "}
                    <ApproximateMark />
                  </>
                )}
                <p className="mt-1 text-xs leading-relaxed text-arcana-mist">{copy.line(pattern)}</p>
                <p className="mt-1 text-xs leading-relaxed text-arcana-muted">{copy.definition(pattern)}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
      {(key.length > 0 || patterns.length > 0) && <h3 className={subTitle}>{copy.allTitle}</h3>}
    </>
  );
}
