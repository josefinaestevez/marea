"use client";

import { useContext, useMemo } from "react";
import ApproximateMark from "@/components/ApproximateMark";
import GlossaryLink from "@/components/GlossaryLink";
import { ForSelfContext, usePersonLanguage } from "@/components/ForSelf";
import Meaning from "@/components/readings/Meaning";
import { aspectPatternsCopy } from "@/lib/aspect-patterns-copy";
import { chartApproximate } from "@/lib/explain-sections";
import { MEANING_TOGGLE, type ChartContext } from "@/lib/aspect-meaning-copy";
import { chartPairText } from "@/lib/interpretations/chart-pairs";
import { aspectPatterns, keyAspects, patternApproximate, patternPlanets } from "@/lib/natal/aspect-patterns";
import { ASPECT_COLORS, ASPECT_SYMBOLS } from "@/lib/symbols";
import type { ChartView, NatalAspect } from "@/types";

const subTitle = "mb-1 font-sans text-sm font-medium text-arcana-parchment";

/**
 * One aspect within a chart: the two planets, the aspect and its orb, and what it can mean (#209), shown
 * under it or, with `toggle`, behind a "What this can mean" toggle.
 */
export function AspectRow({
  chart,
  aspect: { planetA, planetB, aspect },
  context,
  toggle = false,
}: {
  chart: ChartView;
  aspect: NatalAspect;
  context: ChartContext;
  toggle?: boolean;
}) {
  const {
    language,
    locale,
    names,
    t: { terms },
  } = usePersonLanguage();
  const forSelf = useContext(ForSelfContext);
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
      <Meaning
        text={chartPairText(planetA, planetB, aspect.type, context, language, forSelf)}
        toggle={toggle}
        label={MEANING_TOGGLE[language]}
        context={`${names(planetA)} ${names(aspect.type)} ${names(planetB)}`}
      />
    </li>
  );
}

/**
 * The chart's key aspects, with what each can mean, and the patterns its aspects make (#205), above the
 * full list of aspects. Nothing when the chart has neither.
 */
export default function KeyAspects({
  chart,
  idPrefix,
  context,
}: {
  chart: ChartView;
  idPrefix: string;
  context: ChartContext;
}) {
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
              <AspectRow key={aspect.id} chart={chart} aspect={aspect} context={context} />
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
