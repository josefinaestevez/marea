"use client";

import { useContext, useMemo } from "react";
import { cardVariants } from "@josefinaestevez/ui";
import GlossaryLink from "@/components/GlossaryLink";
import { ForSelfContext, usePersonLanguage } from "@/components/ForSelf";
import { BalanceBars } from "@/components/readings/AtAGlance";
import { bigThreeText } from "@/lib/big-three";
import { balanceLines, chartCopy } from "@/lib/chart-copy";
import { PLANET_ROLES } from "@/lib/glossary";
import { houseTheme, ordinal } from "@/lib/natal/interpretations";
import { solarReturnCopy } from "@/lib/solar-return-copy";
import { returnGlance } from "@/lib/solar-return-glance";
import { PLANET_SYMBOLS, SIGN_SYMBOLS } from "@/lib/symbols";
import type { ChartView } from "@/types";

const sectionTitle = "mb-3 font-sans text-xs font-medium uppercase tracking-widest text-arcana-muted";
const heading = "mb-2 font-sans text-xs font-medium text-arcana-mist";

/**
 * The solar return's year at a glance (#207): the return Ascendant with its text read for the year, the
 * ruler of the year, the angular planets, the houses the year leans on and its element and modality
 * balance. Worked out in the browser from the return shown, so it follows the house system and saved
 * returns get it too.
 */
export default function ReturnAtAGlance({ chart }: { chart: ChartView }) {
  const { language, locale, names } = usePersonLanguage();
  const forSelf = useContext(ForSelfContext);
  const t = solarReturnCopy[language].glance;
  const glance = useMemo(() => returnGlance(chart), [chart]);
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
          className: "space-y-5 px-5 py-4 font-sans text-sm sm:px-5 sm:py-4",
        })}
      >
        <p className="text-xs leading-relaxed text-arcana-muted">{t.intro}</p>

        {glance.missing && (
          <p role="note" className="text-xs leading-relaxed text-arcana-mist">
            {glance.missing === "place" ? t.needsPlace : t.needsBirthTime}
          </p>
        )}

        {ascendant && (
          <div>
            <h3 className={heading}>{t.ascendant}</h3>
            <h4 className="font-serif text-lg text-arcana-parchment">
              <span className="mr-1.5 text-arcana-muted" aria-hidden>
                {SIGN_SYMBOLS[ascendant]}
              </span>
              {t.ascendantHeading(names(ascendant))}
            </h4>
            <p className="mt-1 text-xs leading-relaxed text-arcana-mist">{t.ascendantLead(forSelf)}</p>
            <p className="mt-2 leading-relaxed text-arcana-parchment/90">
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
            <p className="text-arcana-parchment/90">
              <span className="mr-1 text-arcana-accent" aria-hidden>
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
              <p className="mt-1 text-xs text-arcana-mist">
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
              <ul className="space-y-1 text-arcana-parchment/90">
                {angular.map(({ planet, house: n, near }) => (
                  <li key={planet}>
                    <span className="mr-1.5 text-arcana-accent" aria-hidden>
                      {PLANET_SYMBOLS[planet]}
                    </span>
                    {t.angularText(
                      names(planet),
                      house(n),
                      PLANET_ROLES[planet][language],
                      near && { angle: t.angles[near.angle], orb: near.orb.toLocaleString(locale) }
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-arcana-mist">{t.noAngular}</p>
            )}
            <p className="mt-2 text-xs leading-relaxed text-arcana-muted">{t.angularNote}</p>
          </div>
        )}

        {sunHouse !== null && moonHouse !== null && (
          <div>
            <h3 className={heading}>{t.houses}</h3>
            <ul className="space-y-1 text-arcana-parchment/90">
              {sunHouse === moonHouse ? (
                <li>{t.sunMoonHouse(house(sunHouse), theme(sunHouse))}</li>
              ) : (
                <>
                  <li>
                    <span className="mr-1.5 text-arcana-accent" aria-hidden>
                      {PLANET_SYMBOLS.Sun}
                    </span>
                    {t.sunHouse(house(sunHouse), theme(sunHouse))}
                  </li>
                  <li>
                    <span className="mr-1.5 text-arcana-accent" aria-hidden>
                      {PLANET_SYMBOLS.Moon}
                    </span>
                    {t.moonHouse(house(moonHouse), theme(moonHouse))}
                  </li>
                </>
              )}
              {emphasised.map(({ house: n, planets }) => (
                <li key={n}>
                  {t.emphasised(
                    planets.map((planet) => names(planet)),
                    house(n),
                    theme(n)
                  )}
                </li>
              ))}
            </ul>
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
          <p className="mt-2 text-xs leading-relaxed text-arcana-muted">{chartCopy[language].balanceNote}</p>
        </div>
      </div>
    </section>
  );
}
