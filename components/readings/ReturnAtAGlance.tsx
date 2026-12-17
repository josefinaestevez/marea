"use client";

import { formatOrb } from "@/lib/natal/format";
import { useContext, useMemo } from "react";
import { cardVariants } from "@josefinaestevez/ui";
import GlossaryLink from "@/components/GlossaryLink";
import { ForSelfContext, usePersonLanguage } from "@/components/ForSelf";
import ApproximateMark from "@/components/ApproximateMark";
import { BalanceBars } from "@/components/readings/AtAGlance";
import { ReflectionQuestion } from "@/components/readings/StartHere";
import { bigThreeText } from "@/lib/big-three";
import { balanceLines, chartCopy } from "@/lib/chart-copy";
import { PLANET_ROLES } from "@/lib/glossary";
import { houseTheme, ordinal } from "@/lib/natal/interpretations";
import { solarReturnCopy } from "@/lib/solar-return-copy";
import { returnGlance } from "@/lib/solar-return-glance";
import { returnOpening } from "@/lib/start-here";
import { startHereCopy } from "@/lib/start-here-copy";
import { PLANET_SYMBOLS, SIGN_SYMBOLS } from "@/lib/symbols";
import type { ChartView } from "@/types";
import { sectionTitle } from "@/components/readings/styles";

const heading = "mb-2 font-text text-xs font-medium text-text-secondary";

/**
 * The solar return's opening, the year at a glance (#207): the return Ascendant with its text read for the year, the
 * ruler of the year, the angular planets, the houses the year leans on (or, without them, the year's Moon) and its
 * element and modality balance, then on the reader's own return a question to reflect on. It took in the separate
 * Start here (#347), as the birth chart's At a glance did (#339). Worked out in the browser from the return shown, so
 * it follows the house system and saved returns get it too.
 */
export default function ReturnAtAGlance({ chart }: { chart: ChartView }) {
  const { language, locale, names } = usePersonLanguage();
  const forSelf = useContext(ForSelfContext);
  const t = solarReturnCopy[language].glance;
  const glance = useMemo(() => returnGlance(chart), [chart]);
  const opening = useMemo(() => returnOpening(chart, language, forSelf), [chart, language, forSelf]);
  const { ascendant, ruler, angular, sunHouse, moonHouse, emphasised, balance } = glance;
  const house = (n: number) => ordinal(n, language);
  const theme = (n: number) => houseTheme(n, language, forSelf);

  return (
    <section aria-labelledby="solar-return-at-a-glance">
      <h2 id="solar-return-at-a-glance" className={sectionTitle}>
        {t.title}
      </h2>
      <div
        className={cardVariants({
          variant: "muted",
          className: "space-y-5 px-5 py-4 font-text text-sm sm:px-5 sm:py-4",
        })}
      >
        <p className="text-xs leading-relaxed text-text-muted">{t.intro}</p>

        {glance.missing && (
          <p role="note" className="text-xs leading-relaxed text-text-secondary">
            {glance.missing === "place" ? t.needsPlace : t.needsBirthTime}
          </p>
        )}

        {ascendant && (
          <div>
            <h3 className={heading}>{t.ascendant}</h3>
            <h4 className="font-display text-lg text-text">
              <span className="mr-1.5 text-text-muted" aria-hidden>
                {SIGN_SYMBOLS[ascendant]}
              </span>
              {t.ascendantHeading(names(ascendant))}
            </h4>
            <p className="mt-1 text-xs leading-relaxed text-text-secondary">{t.ascendantLead(forSelf)}</p>
            <p className="mt-2 leading-relaxed text-text/90">
              {bigThreeText("ascendant", ascendant, language, forSelf)}
            </p>
          </div>
        )}

        {ruler && ruler.ruler.house !== undefined && (
          <div>
            <h3 className={heading}>
              <GlossaryLink term="chart ruler" inline>
                {t.ruler}
              </GlossaryLink>
            </h3>
            <p className="text-text/90">
              <span className="mr-1 text-accent" aria-hidden>
                {PLANET_SYMBOLS[ruler.ruler.planet]}
              </span>
              {t.rulerText(
                names(ruler.ruler.planet),
                names(ruler.rising),
                names(ruler.ruler.sign),
                house(ruler.ruler.house),
                theme(ruler.ruler.house)
              )}
            </p>
            {ruler.coRuler && (
              <p className="mt-1 text-xs text-text-secondary">
                {chartCopy[language].coRuler(
                  names(ruler.coRuler.planet),
                  names(ruler.coRuler.sign),
                  ruler.coRuler.house === undefined ? undefined : house(ruler.coRuler.house)
                )}
              </p>
            )}
          </div>
        )}

        {!glance.missing && (
          <div>
            <h3 className={heading}>
              <GlossaryLink term="angular" inline>
                {t.angular}
              </GlossaryLink>
            </h3>
            {angular.length ? (
              <ul className="space-y-1 text-text/90">
                {angular.map(({ planet, house: n, near }) => (
                  <li key={planet}>
                    <span className="mr-1.5 text-accent" aria-hidden>
                      {PLANET_SYMBOLS[planet]}
                    </span>
                    {t.angularText(
                      names(planet),
                      house(n),
                      PLANET_ROLES[planet][language],
                      near && { angle: t.angles[near.angle], orb: formatOrb(near.orb, locale) }
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-text-secondary">{t.noAngular}</p>
            )}
            <p className="mt-2 text-xs leading-relaxed text-text-muted">{t.angularNote}</p>
          </div>
        )}

        {sunHouse !== null && moonHouse !== null && (
          <div>
            <h3 className={heading}>{t.houses}</h3>
            <ul className="space-y-1 text-text/90">
              {sunHouse === moonHouse ? (
                <li>{t.sunMoonHouse(house(sunHouse), theme(sunHouse))}</li>
              ) : (
                <>
                  <li>
                    <span className="mr-1.5 text-accent" aria-hidden>
                      {PLANET_SYMBOLS.Sun}
                    </span>
                    {t.sunHouse(house(sunHouse), theme(sunHouse))}
                  </li>
                  <li>
                    <span className="mr-1.5 text-accent" aria-hidden>
                      {PLANET_SYMBOLS.Moon}
                    </span>
                    {t.moonHouse(house(moonHouse), theme(moonHouse))}
                  </li>
                </>
              )}
              {emphasised.map(({ house: n, planets }) => {
                // The Sun or Moon line above already names this house: add only the other planets.
                const named = planets.filter(
                  (planet) => (planet === "Sun" && n === sunHouse) || (planet === "Moon" && n === moonHouse)
                );
                const others = planets.filter((planet) => !named.includes(planet));
                return (
                  <li key={n}>
                    {named.length > 0
                      ? t.alsoEmphasised(
                          others.map((planet) => names(planet)),
                          house(n)
                        )
                      : t.emphasised(
                          planets.map((planet) => names(planet)),
                          house(n),
                          theme(n)
                        )}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {opening.moon && (
          <div>
            <h3 className={heading}>
              {opening.moon.label}
              {opening.moon.approximate && (
                <>
                  {" "}
                  <ApproximateMark />
                </>
              )}
            </h3>
            <p lang={language} className="text-base leading-relaxed text-text">
              {opening.moon.text}
            </p>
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
          <p className="mt-2 text-xs leading-relaxed text-text-muted">{chartCopy[language].balanceNote}</p>
        </div>

        {opening.prompt && (
          <ReflectionQuestion
            id="solar-return-at-a-glance-prompt"
            title={startHereCopy[language].promptTitle}
            prompt={opening.prompt}
            className="border-t border-accent/10 pt-5"
          />
        )}
      </div>
    </section>
  );
}
