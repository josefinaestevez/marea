"use client";

import { useContext, useMemo } from "react";
import { cardVariants } from "@josefinaestevez/ui";
import GlossaryLink from "@/components/GlossaryLink";
import ApproximateMark from "@/components/ApproximateMark";
import { ForSelfContext, usePersonLanguage } from "@/components/ForSelf";
import { ReflectionQuestion } from "@/components/readings/StartHere";
import { chartOpening } from "@/lib/start-here";
import { startHereCopy } from "@/lib/start-here-copy";
import { balanceCopy } from "@/lib/balance-copy";
import { GLOSSARY } from "@/lib/glossary";
import { balanceLines, chartCopy } from "@/lib/chart-copy";
import { chartBalance, ELEMENTS, MODALITIES, type Balance } from "@/lib/natal/balance";
import { ordinal } from "@/lib/natal/interpretations";
import { bigThree, chartRuler, hemispheres, stelliums } from "@/lib/natal/overview";
import { PLANET_SYMBOLS, SIGN_SYMBOLS } from "@/lib/symbols";
import type { ChartView } from "@/types";
import { sectionTitle } from "@/components/readings/styles";

const heading = "mb-2 font-text text-xs font-medium text-text-secondary";

/**
 * The birth chart's opening and what stands out in it before the details (#203): the Big Three, each with its
 * reading (Start here's, merged in by #339), the chart ruler, the element and modality balance and any emphasis, then
 * on the reader's own chart a question to reflect on. Worked out in the browser from the chart shown, so it
 * follows the house system and needs no request.
 */
export default function AtAGlance({ chart }: { chart: ChartView }) {
  const { language, locale, names } = usePersonLanguage();
  const t = chartCopy[language];
  const glance = useMemo(
    () => ({
      big: bigThree(chart),
      ruler: chartRuler(chart),
      balance: chartBalance(chart),
      stelliums: stelliums(chart),
      halves: hemispheres(chart),
    }),
    [chart]
  );
  const forSelf = useContext(ForSelfContext);
  const opening = useMemo(() => chartOpening(chart, language, forSelf), [chart, language, forSelf]);
  const { big, ruler, balance, halves } = glance;
  const number = (n: number) => n.toLocaleString(locale);
  const house = (n: number | undefined) => (n === undefined ? undefined : ordinal(n, language));
  return (
    <section aria-labelledby="chart-at-a-glance">
      <h2 id="chart-at-a-glance" className={sectionTitle}>
        {t.title}
      </h2>
      <div
        className={cardVariants({
          variant: "muted",
          className: "space-y-5 px-5 py-4 font-text text-sm sm:px-5 sm:py-4",
        })}
      >
        <p className="text-xs leading-relaxed text-text-muted">{t.intro}</p>

        <div>
          <h3 className={heading}>{t.bigThree}</h3>
          <ul className="space-y-4">
            {opening.bigThree.map(({ point, sign, label, text, moonMayDiffer }) => {
              // The sign's name in the label links to the glossary, as the Big Three signs did before #339.
              const signName = names(sign);
              const at = label.indexOf(signName);
              return (
                <li key={point}>
                  <p className="text-xs font-medium text-text-secondary">
                    {point !== "ascendant" && (
                      <span className="mr-1 text-accent" aria-hidden>
                        {PLANET_SYMBOLS[point]}
                      </span>
                    )}
                    {at < 0 ? (
                      label
                    ) : (
                      <>
                        {label.slice(0, at)}
                        <span className="mr-0.5 text-text-muted" aria-hidden>
                          {SIGN_SYMBOLS[sign]}
                        </span>
                        <GlossaryLink term={sign} inline>
                          {signName}
                        </GlossaryLink>
                        {label.slice(at + signName.length)}
                      </>
                    )}
                    {moonMayDiffer && (
                      <>
                        {" "}
                        <ApproximateMark />
                      </>
                    )}
                  </p>
                  <p lang={language} className="mt-1 text-base leading-relaxed text-text">
                    {text}
                  </p>
                  {moonMayDiffer && <p className="mt-1 text-xs text-text-secondary">{moonMayDiffer}</p>}
                </li>
              );
            })}
          </ul>
          {!big.ascendant && (
            <p className="mt-2 text-xs text-text-secondary">{chart.birthTimeKnown ? t.needsPlace : t.needsBirthTime}</p>
          )}
        </div>

        {ruler && (
          <div>
            <h3 className={heading}>
              <GlossaryLink term="chart ruler" inline>
                {t.chartRuler}
              </GlossaryLink>
            </h3>
            <p className="text-text/90">
              <span className="mr-1 text-accent" aria-hidden>
                {PLANET_SYMBOLS[ruler.ruler.planet]}
              </span>
              {t.ruler(
                names(ruler.ruler.planet),
                names(ruler.rising),
                names(ruler.ruler.sign),
                house(ruler.ruler.house)
              )}
            </p>
            {ruler.coRuler && (
              <p className="mt-1 text-xs text-text-secondary">
                {t.coRuler(names(ruler.coRuler.planet), names(ruler.coRuler.sign), house(ruler.coRuler.house))}
              </p>
            )}
          </div>
        )}

        <div>
          <h3 className={heading}>{t.balance}</h3>
          <BalanceBars balance={balance} />
          <ul className="mt-3 space-y-1 text-text/90">
            {balanceLines(balance, language, locale).map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
          <p className="mt-2 text-xs leading-relaxed text-text-muted">{t.balanceNote}</p>
        </div>

        <div>
          <h3 className={heading}>{t.emphasis}</h3>
          <ul className="space-y-1 text-text/90">
            {glance.stelliums.length ? (
              glance.stelliums.map((stellium) => {
                const planets = stellium.planets.map((planet) => names(planet));
                return (
                  <li key={stellium.by === "sign" ? stellium.sign : stellium.house}>
                    {stellium.by === "sign"
                      ? t.stelliumInSign(names(stellium.sign), planets)
                      : t.stelliumInHouse(ordinal(stellium.house, language), planets)}
                  </li>
                );
              })
            ) : (
              <li className="text-text-secondary">{t.noStellium(Boolean(chart.houses))}</li>
            )}
            {halves &&
              (halves.emphasis.length ? (
                halves.emphasis.map((half) => (
                  <li key={half}>{t.hemisphere(half, number(halves.counts[half]), number(halves.total))}</li>
                ))
              ) : (
                <li className="text-text-secondary">{t.noHemisphere}</li>
              ))}
          </ul>
          <p className="mt-2 flex flex-wrap gap-x-4 text-xs text-text-muted">
            <GlossaryLink term="stellium" inline>
              {GLOSSARY.stellium[language].name}
            </GlossaryLink>
            {halves && (
              <GlossaryLink term="hemispheres" inline>
                {GLOSSARY.hemispheres[language].name}
              </GlossaryLink>
            )}
          </p>
        </div>

        {opening.prompt && (
          <ReflectionQuestion
            id="chart-at-a-glance-prompt"
            title={startHereCopy[language].promptTitle}
            prompt={opening.prompt}
            className="border-t border-accent/10 pt-5"
          />
        )}
      </div>
    </section>
  );
}

/** One chart's element and modality counts, as bars of its total. Shared with the solar return's glance. */
export function BalanceBars({ balance }: { balance: Balance }) {
  const { language, locale } = usePersonLanguage();
  const t = balanceCopy[language];
  const group = (
    title: string,
    term: "elements" | "modalities",
    rows: { key: string; label: string; count: number }[]
  ) => (
    <div>
      <p className="mb-1 text-xs text-text-muted">
        <GlossaryLink term={term} inline>
          {title}
        </GlossaryLink>
      </p>
      <dl className="space-y-1">
        {rows.map(({ key, label, count }) => (
          <div key={key} className="flex items-center gap-2">
            <dt className="w-20 text-text-secondary">{label}</dt>
            <dd className="flex flex-1 items-center gap-2">
              <span className="w-5 text-right tabular-nums text-text/90">{count.toLocaleString(locale)}</span>
              <span aria-hidden className="h-1.5 flex-1 rounded-full bg-accent/10 sm:max-w-40">
                <span
                  className="block h-full rounded-full bg-accent/60"
                  style={{ width: `${balance.total ? (count / balance.total) * 100 : 0}%` }}
                />
              </span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {group(
        t.elementsHeading,
        "elements",
        ELEMENTS.map((key) => ({ key, label: t.elements[key], count: balance.elements[key] }))
      )}
      {group(
        t.modalitiesHeading,
        "modalities",
        MODALITIES.map((key) => ({ key, label: t.modalities[key], count: balance.modalities[key] }))
      )}
    </div>
  );
}
