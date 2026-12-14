"use client";

import { cardVariants } from "@josefinaestevez/ui";
import ApproximateMark from "@/components/ApproximateMark";
import ChartWheel from "@/components/ChartWheel";
import Meaning from "@/components/readings/Meaning";
import { usePersonLanguage } from "@/components/ForSelf";
import { QUADRANT_SYSTEMS } from "@/lib/composite";
import { compositeCopy } from "@/lib/composite-copy";
import { chartApproximate } from "@/lib/explain-sections";
import { define, PLANET_ROLES } from "@/lib/glossary";
import { pairCoreText, pairTone } from "@/lib/interpretations/planet-pairs";
import { formatDegree, toZodiacDegree } from "@/lib/natal/format";
import { houseTheme, ordinal } from "@/lib/natal/interpretations";
import { synastryCopy } from "@/lib/synastry-copy";
import { ASPECT_COLORS, ASPECT_SYMBOLS, PLANET_SYMBOLS, SIGN_SYMBOLS } from "@/lib/symbols";
import type { ChartView } from "@/types";

const sectionTitle = "mb-3 font-text text-xs font-medium uppercase tracking-widest text-text-muted";
const panel = cardVariants({ variant: "muted", className: "px-5 py-4 sm:px-5 sm:py-4" });
const subTitle = "mb-1 font-text text-sm text-text";

/**
 * The composite chart (#201): the relationship read as one chart, from the midpoints of the two
 * (lib/composite.ts). Its wheel, each planet's sign (and house, with both birth times) with what that
 * planet brings, and the aspects within it.
 */
export default function CompositeChart({ composite }: { composite: ChartView }) {
  const { copy, language, locale, names, t: base } = usePersonLanguage();
  const t = compositeCopy[language];
  const { houses } = composite;

  return (
    <section aria-labelledby="synastry-composite">
      <h3 id="synastry-composite" className={sectionTitle}>
        {t.title}
      </h3>
      <div className={`${panel} space-y-5`}>
        <p className="font-text text-sm leading-relaxed text-text-secondary">{define("composite", language)}</p>

        <figure>
          <ChartWheel chart={composite} label={t.wheelLabel} nodes={false} />
          <figcaption className="mt-3 text-center font-text text-xs text-text-muted">
            {composite.angles ? t.wheelLegend : t.wheelLegendNoHouses}
          </figcaption>
        </figure>

        <div>
          <h4 className={subTitle}>{t.positionsTitle}</h4>
          <ul className="divide-y divide-accent/10 font-text text-sm">
            {composite.planets.map(({ planet, longitude, house }) => {
              const position = toZodiacDegree(longitude);
              return (
                <li key={planet} className="py-2">
                  <span className="text-text/90">
                    <span className="mr-1.5 text-accent" aria-hidden>
                      {PLANET_SYMBOLS[planet]}
                    </span>
                    {names(planet)}
                    {" · "}
                    <span className="mr-1 text-text-muted" aria-hidden>
                      {SIGN_SYMBOLS[position.sign]}
                    </span>
                    {names(position.sign)} {formatDegree(position)}
                    {house && (
                      <span className="text-text-secondary"> · {copy.houseLabel(ordinal(house, language))}</span>
                    )}
                    {chartApproximate(composite, planet) && (
                      <>
                        {" "}
                        <ApproximateMark />
                      </>
                    )}
                  </span>
                  <span className="block text-xs text-text-muted">
                    {PLANET_ROLES[planet][language]}
                    {house && ` · ${houseTheme(house, language, false)}`}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>

        <div>
          <h4 className={subTitle}>{t.aspectsTitle}</h4>
          {composite.aspects.length === 0 ? (
            <p className="font-text text-sm text-text-secondary">{t.noAspects}</p>
          ) : (
            <ul className="divide-y divide-accent/10">
              {composite.aspects.map(({ id, planetA, planetB, aspect }) => (
                <li key={id} className="flex flex-wrap items-baseline justify-between gap-x-3 py-2 font-text text-sm">
                  <span className="text-text/90">
                    {names(planetA)}{" "}
                    <span className={ASPECT_COLORS[aspect.type]}>
                      <span aria-hidden>{ASPECT_SYMBOLS[aspect.type]} </span>
                      {names(aspect.type)}
                    </span>{" "}
                    {names(planetB)}
                    {chartApproximate(composite, planetA, planetB) && (
                      <>
                        {" "}
                        <ApproximateMark />
                      </>
                    )}
                  </span>
                  <span className="text-xs text-text-muted">
                    {aspect.orb.toLocaleString(locale)}° {base.terms.orb}
                  </span>
                  <Meaning
                    text={pairCoreText(planetA, planetB, pairTone(aspect.type, planetA, planetB), language)}
                    toggle
                    label={synastryCopy[language].meaningToggle}
                    context={`${names(planetA)} ${names(aspect.type)} ${names(planetB)}`}
                  />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="space-y-1 font-text text-xs leading-relaxed text-text-muted">
          <p>{t.note}</p>
          {houses ? (
            <p>
              {QUADRANT_SYSTEMS.includes(houses.system) ? t.housesNote : t.housesFromAscendant}
              {houses.fallback && ` ${t.wholeSignFallback}`}
            </p>
          ) : (
            // The composite's birth time counts as known only when both charts' does.
            <p role="note">{t.noHouses(composite.birthTimeKnown)}</p>
          )}
        </div>
      </div>
    </section>
  );
}
