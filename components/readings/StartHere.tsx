"use client";

import { useContext, useMemo, type ReactNode } from "react";
import { Card, Disclosure } from "@josefinaestevez/ui";
import ApproximateMark from "@/components/ApproximateMark";
import { sectionTitle } from "@/components/readings/styles";
import { ForSelfContext, usePersonLanguage } from "@/components/ForSelf";
import { chartStart, returnStart, transitStart, type StartHere as StartHereContent } from "@/lib/start-here";
import { reflectionPromptTitle } from "@/lib/reflection-prompts";
import { startHereCopy } from "@/lib/start-here-copy";
import type { ChartView, Transit } from "@/types";

/**
 * The plain-language opening of the birth chart or the solar return: two or three takeaways, each under
 * the placement it comes from, and on the reader's own chart a question to reflect on.
 */
export default function StartHere({ chart, kind }: { chart: ChartView; kind: "chart" | "year" }) {
  const { language } = usePersonLanguage();
  const forSelf = useContext(ForSelfContext);
  const t = startHereCopy[language];
  const start = useMemo(
    () => (kind === "chart" ? chartStart : returnStart)(chart, language, forSelf),
    [chart, kind, language, forSelf]
  );
  return (
    <StartHereBox
      id={`${kind === "chart" ? "chart" : "solar-return"}-start-here`}
      intro={kind === "chart" ? t.chartIntro : t.returnIntro}
      start={start}
      promptTitle={t.promptTitle}
    />
  );
}

/** Transits' opening (#290): the main transits in plain words, and on the reader's own the day's question. */
export function TransitStartHere({
  ranked,
  birthTimeKnown,
}: {
  /** Most important first (rankTransits). */
  ranked: readonly Transit[];
  birthTimeKnown: boolean;
}) {
  const { language } = usePersonLanguage();
  const forSelf = useContext(ForSelfContext);
  const start = useMemo(
    () => transitStart(ranked, birthTimeKnown, language, forSelf),
    [ranked, birthTimeKnown, language, forSelf]
  );
  return (
    <StartHereBox
      id="transits-start-here"
      intro={startHereCopy[language].dayIntro}
      start={start}
      // The day's question kept its own title when it moved in here.
      promptTitle={reflectionPromptTitle[language]}
    />
  );
}

function StartHereBox({
  id,
  intro,
  start: { takeaways, prompt },
  promptTitle,
}: {
  id: string;
  intro: string;
  start: StartHereContent;
  promptTitle: string;
}) {
  const { language } = usePersonLanguage();
  const t = startHereCopy[language];
  if (!takeaways.length && !prompt) return null;

  return (
    <section aria-labelledby={id}>
      {/* Above the box, like At a glance and the other sections' headings (#297). */}
      <h2 id={id} className={sectionTitle}>
        {t.title}
      </h2>
      <Card className="space-y-6 p-5 sm:p-6">
        {takeaways.length > 0 && (
          <div>
            <p className="mb-4 font-text text-xs leading-relaxed text-text-muted">{intro}</p>
            <ul className="space-y-4 font-text">
              {takeaways.map(({ label, text, approximate, more }) => (
                <li key={label}>
                  <p className="text-xs font-medium text-text-secondary">
                    {label}
                    {approximate && (
                      <>
                        {" "}
                        <ApproximateMark />
                      </>
                    )}
                  </p>
                  <p className="mt-0.5 text-base leading-relaxed text-text">{text}</p>
                  {more && (
                    <details className="group">
                      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-sm text-sm text-accent hover:text-text focus-ring [&::-webkit-details-marker]:hidden">
                        <span
                          aria-hidden
                          className="inline-block transition-transform group-open:rotate-90 motion-reduce:transition-none"
                        >
                          ›
                        </span>
                        {t.readMore}
                        <span className="sr-only"> ({label})</span>
                      </summary>
                      <p className="mt-1 text-sm leading-relaxed text-text/90">{more.text}</p>
                      {more.note && <p className="mt-1 text-xs leading-relaxed text-text-secondary">{more.note}</p>}
                    </details>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
        {prompt && (
          <section
            aria-labelledby={`${id}-prompt`}
            className={takeaways.length > 0 ? "border-t border-accent/10 pt-5" : undefined}
          >
            <h3
              id={`${id}-prompt`}
              className="mb-2 font-text text-xs font-medium uppercase tracking-widest text-text-muted"
            >
              {promptTitle}
            </h3>
            <p lang={language} className="font-display text-xl font-light text-text">
              {prompt}
            </p>
          </section>
        )}
      </Card>
    </section>
  );
}

/** The technical sections (planets with degrees and dignities, houses, aspects with orbs), folded away. */
export function GoDeeper({
  houses = false,
  summary,
  hint,
  children,
}: {
  houses?: boolean;
  /** In place of "Go deeper: planets, houses and aspects", and its hint (synastry, #312). */
  summary?: string;
  hint?: string;
  children: ReactNode;
}) {
  const { language } = usePersonLanguage();
  const t = startHereCopy[language];
  return (
    <Disclosure variant="card" summary={summary ?? t.deeper(houses)} data-testid="go-deeper">
      {/* Each section is plain content under its heading, not another box inside this one (#295). */}
      <div className="space-y-10 pb-2">
        <p className="font-text text-xs leading-relaxed text-text-muted">{hint ?? t.deeperHint}</p>
        {children}
      </div>
    </Disclosure>
  );
}
