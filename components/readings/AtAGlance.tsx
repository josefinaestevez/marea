"use client";

import { useMemo } from "react";
import { cardVariants } from "@josefinaestevez/ui";
import GlossaryLink from "@/components/GlossaryLink";
import BigThreeTexts from "@/components/readings/BigThreeTexts";
import ApproximateMark from "@/components/ApproximateMark";
import { moonAlternativeSign } from "@/lib/big-three";
import { usePersonLanguage } from "@/components/ForSelf";
import { balanceCopy } from "@/lib/balance-copy";
import { GLOSSARY } from "@/lib/glossary";
import { balanceLines, chartCopy } from "@/lib/chart-copy";
import { chartBalance, ELEMENTS, MODALITIES, type Balance } from "@/lib/natal/balance";
import { ordinal } from "@/lib/natal/interpretations";
import { bigThree, chartRuler, hemispheres, stelliums } from "@/lib/natal/overview";
import { PLANET_SYMBOLS, SIGN_SYMBOLS } from "@/lib/symbols";
import type { ChartView, ZodiacSign } from "@/types";

const sectionTitle = "mb-3 font-sans text-xs font-medium uppercase tracking-widest text-arcana-muted";
const heading = "mb-2 font-sans text-xs font-medium text-arcana-mist";

/**
 * What stands out in the birth chart before the details (#203): the Big Three, the chart ruler, the
 * element and modality balance and any emphasis. Worked out in the browser from the chart shown, so it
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
  const { big, ruler, balance, halves } = glance;
  const number = (n: number) => n.toLocaleString(locale);
  const house = (n: number | undefined) => (n === undefined ? undefined : ordinal(n, language));
  const sign = (value: ZodiacSign) => (
    <GlossaryLink term={value} inline>
      {names(value)}
    </GlossaryLink>
  );

  return (
    <section aria-labelledby="chart-at-a-glance">
      <h2 id="chart-at-a-glance" className={sectionTitle}>
        {t.title}
      </h2>
      <div
        className={cardVariants({
          variant: "muted",
          className: "space-y-5 px-5 py-4 font-sans text-sm sm:px-5 sm:py-4",
        })}
      >
        <p className="text-xs leading-relaxed text-arcana-muted">{t.intro}</p>

        <div>
          <h3 className={heading}>{t.bigThree}</h3>
          <dl className="grid gap-3 sm:grid-cols-3">
            {(
              [
                ["Sun", big.sun],
                ["Moon", big.moon],
                ["ascendant", big.ascendant],
              ] as const
            ).map(([label, value]) =>
              value ? (
                <div key={label}>
                  <dt className="text-xs text-arcana-muted">
                    {label !== "ascendant" && (
                      <span className="mr-1 text-arcana-accent" aria-hidden>
                        {PLANET_SYMBOLS[label]}
                      </span>
                    )}
                    <span className="capitalize">{names(label)}</span>
                  </dt>
                  <dd className="text-arcana-parchment/90">
                    <span className="mr-1 text-arcana-muted" aria-hidden>
                      {SIGN_SYMBOLS[value]}
                    </span>
                    {sign(value)}
                    {label === "Moon" && moonAlternativeSign(chart) && (
                      <>
                        {" "}
                        <ApproximateMark />
                      </>
                    )}
                  </dd>
                </div>
              ) : null
            )}
          </dl>
          {!big.ascendant && (
            <p className="mt-2 text-xs text-arcana-mist">{chart.birthTimeKnown ? t.needsPlace : t.needsBirthTime}</p>
          )}
          <BigThreeTexts chart={chart} big={big} />
        </div>

        {ruler && (
          <div>
            <h3 className={heading}>
              <GlossaryLink term="chart ruler" inline>
                {t.chartRuler}
              </GlossaryLink>
            </h3>
            <p className="text-arcana-parchment/90">
              <span className="mr-1 text-arcana-accent" aria-hidden>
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
              <p className="mt-1 text-xs text-arcana-mist">
                {t.coRuler(names(ruler.coRuler.planet), names(ruler.coRuler.sign), house(ruler.coRuler.house))}
              </p>
            )}
          </div>
        )}

        <div>
          <h3 className={heading}>{t.balance}</h3>
          <BalanceBars balance={balance} />
          <ul className="mt-3 space-y-1 text-arcana-parchment/90">
            {balanceLines(balance, language, locale).map((text) => (
              <li key={text}>{text}</li>
            ))}
          </ul>
          <p className="mt-2 text-xs leading-relaxed text-arcana-muted">{t.balanceNote}</p>
        </div>

        <div>
          <h3 className={heading}>{t.emphasis}</h3>
          <ul className="space-y-1 text-arcana-parchment/90">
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
              <li className="text-arcana-mist">{t.noStellium(Boolean(chart.houses))}</li>
            )}
            {halves &&
              (halves.emphasis.length ? (
                halves.emphasis.map((half) => (
                  <li key={half}>{t.hemisphere(half, number(halves.counts[half]), number(halves.total))}</li>
                ))
              ) : (
                <li className="text-arcana-mist">{t.noHemisphere}</li>
              ))}
          </ul>
          <p className="mt-2 flex flex-wrap gap-x-4 text-xs text-arcana-muted">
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
      <p className="mb-1 text-xs text-arcana-muted">
        <GlossaryLink term={term} inline>
          {title}
        </GlossaryLink>
      </p>
      <dl className="space-y-1">
        {rows.map(({ key, label, count }) => (
          <div key={key} className="flex items-center gap-2">
            <dt className="w-20 text-arcana-mist">{label}</dt>
            <dd className="flex flex-1 items-center gap-2">
              <span className="w-5 text-right tabular-nums text-arcana-parchment/90">
                {count.toLocaleString(locale)}
              </span>
              <span aria-hidden className="h-1.5 flex-1 rounded-full bg-arcana-accent/10 sm:max-w-40">
                <span
                  className="block h-full rounded-full bg-arcana-accent/60"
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
