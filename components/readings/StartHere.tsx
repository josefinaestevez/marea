"use client";

import { useContext, useMemo, type ReactNode } from "react";
import { Card, Disclosure } from "@josefinaestevez/ui";
import ApproximateMark from "@/components/ApproximateMark";
import { ForSelfContext, usePersonLanguage } from "@/components/ForSelf";
import { chartStart, returnStart } from "@/lib/start-here";
import { startHereCopy } from "@/lib/start-here-copy";
import type { ChartView } from "@/types";

/**
 * The plain-language opening of the birth chart or the solar return: two or three takeaways, each under
 * the placement it comes from, and on the reader's own chart a question to reflect on.
 */
export default function StartHere({ chart, kind }: { chart: ChartView; kind: "chart" | "year" }) {
  const { language } = usePersonLanguage();
  const forSelf = useContext(ForSelfContext);
  const t = startHereCopy[language];
  const { takeaways, prompt } = useMemo(
    () => (kind === "chart" ? chartStart : returnStart)(chart, language, forSelf),
    [chart, kind, language, forSelf]
  );
  const id = `${kind === "chart" ? "chart" : "solar-return"}-start-here`;

  return (
    <Card className="space-y-6 p-5 sm:p-6">
      <section aria-labelledby={id}>
        <h2 id={id} className="mb-1 font-text text-xs font-medium uppercase tracking-widest text-accent">
          {t.title}
        </h2>
        <p className="mb-4 font-text text-xs leading-relaxed text-text-muted">
          {kind === "chart" ? t.chartIntro : t.returnIntro}
        </p>
        <ul className="space-y-4 font-text">
          {takeaways.map(({ label, text, approximate }) => (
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
            </li>
          ))}
        </ul>
      </section>
      {prompt && (
        <section aria-labelledby={`${id}-prompt`} className="border-t border-accent/10 pt-5">
          <h3
            id={`${id}-prompt`}
            className="mb-2 font-text text-xs font-medium uppercase tracking-widest text-text-muted"
          >
            {t.promptTitle}
          </h3>
          <p lang={language} className="font-display text-xl font-light text-text">
            {prompt}
          </p>
        </section>
      )}
    </Card>
  );
}

/** The technical sections (planets with degrees and dignities, houses, aspects with orbs), folded away. */
export function GoDeeper({ houses, children }: { houses: boolean; children: ReactNode }) {
  const { language } = usePersonLanguage();
  const t = startHereCopy[language];
  return (
    <Disclosure variant="card" summary={t.deeper(houses)} data-testid="go-deeper">
      <div className="space-y-10 px-2 pb-4 sm:px-5 sm:pb-5">
        <p className="px-3 font-text text-xs leading-relaxed text-text-muted sm:px-0">{t.deeperHint}</p>
        {children}
      </div>
    </Disclosure>
  );
}
