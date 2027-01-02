"use client";

import { useMemo } from "react";
import { Card, Disclosure } from "@josefinaestevez/ui";
import HowToRead from "@/components/HowToRead";
import TransitCard from "@/components/TransitCard";
import { usePersonLanguage } from "@/components/ForSelf";
import ApproximateMark from "@/components/ApproximateMark";
import ExplainThis from "@/components/ExplainThis";
import { TransitStartHere } from "@/components/readings/StartHere";
import TransitsAtAGlance from "@/components/readings/TransitsAtAGlance";
import TransitWheel from "@/components/readings/TransitWheel";
import { sectionTitle } from "@/components/readings/styles";
import { Terms } from "@/components/NatalChartView";
import { explainCopy } from "@/lib/explain-copy";
import { natalPositionsSection, transitsSection } from "@/lib/explain-sections";
import { transitTerms } from "@/lib/transits/terms";
import { dependsOnBirthTime } from "@/lib/readings/birth-time";
import { formatTransitDegree } from "@/lib/transits/format";
import { MAIN_THEMES } from "@/lib/transits/glance";
import { rankTransits } from "@josefinaestevez/astrology";
import { useChartSettings } from "@/components/readings/useChartSettings";
import type { HouseSystem, NatalAngles, NatalHouses, PlanetPosition, Transit } from "@/types";

/**
 * `birthTimeKnown`: false marks the results that depend on the missing time (the natal Moon) and,
 * unless `timeNoticeShown` (the page's missing birth time notice explains it), notes it at the end.
 * Undefined for sample results, which get neither.
 */
export default function TransitReading({
  transits,
  natalPositions,
  birthTimeKnown,
  timeNoticeShown = false,
  onOpenChart,
  calculatedFor,
  natalHouses,
  currentPositions,
  natalAngles,
  howToRead = true,
}: {
  transits: Transit[];
  natalPositions: PlanetPosition[];
  birthTimeKnown?: boolean;
  timeNoticeShown?: boolean;
  onOpenChart?: () => void;
  /** When the reading was calculated, which the cards' timing reads from. */
  calculatedFor?: string;
  /** The birth houses, with a birth time: each card says which one its transit is in (#290). */
  natalHouses?: Record<HouseSystem, NatalHouses>;
  /** Where every planet is at `calculatedFor`, for the wheel (#290); absent or empty in readings saved before it. */
  currentPositions?: PlanetPosition[];
  natalAngles?: NatalAngles;
  /** "What are transits?" on top; off on the transits page, where it sits under the page title (#340). */
  howToRead?: boolean;
}) {
  const { copy, t, language, locale, names } = usePersonLanguage();
  const approximate = birthTimeKnown === false;
  // In the house system the reader picked for every chart, so the cards agree with the birth chart.
  const [{ houseSystem }] = useChartSettings();
  const houses = natalHouses?.[houseSystem];
  const cusps = houses?.cusps;
  // Most important first, also for readings saved before the server ranked them this way.
  const ranked = useMemo(() => rankTransits(transits, birthTimeKnown !== false), [transits, birthTimeKnown]);
  // The main themes lead; the rest wait behind one toggle, unless that would hide a single card.
  const grouped = ranked.length > MAIN_THEMES + 1;
  const main = grouped ? ranked.slice(0, MAIN_THEMES) : ranked;
  const more = grouped ? ranked.slice(MAIN_THEMES) : [];
  const terms = useMemo(() => transitTerms(ranked, Boolean(cusps)), [ranked, cusps]);
  const card = (transit: Transit) => (
    <TransitCard
      key={transit.id}
      transit={transit}
      approximate={approximate && dependsOnBirthTime(transit.natalPlanet)}
      calculatedFor={calculatedFor}
      cusps={cusps}
    />
  );

  const wheel = currentPositions && currentPositions.length > 0 && (
    <TransitWheel
      transits={ranked}
      natalPositions={natalPositions}
      currentPositions={currentPositions}
      houses={houses}
      angles={natalAngles}
      approximate={approximate}
    />
  );

  return (
    // Like the birth chart (#339): what transits are, the wheel, then one day at a glance, ending on the day's
    // question, and the cards (#361). The main cards say the main transits in full, so no Start here repeats them.
    <div className="space-y-10">
      {transits.length === 0 ? (
        <>
          {/* Only the day's question, when there is one. */}
          <TransitStartHere ranked={ranked} birthTimeKnown={birthTimeKnown !== false} />
          {wheel}
          <Card className="p-8 text-center sm:p-8">
            <p className="font-text text-text-secondary">{copy.noTransits}</p>
          </Card>
        </>
      ) : (
        <>
          {howToRead && <HowToRead />}
          {/* The ids here are where the jump-to bar goes, on the Transits page (#313). */}
          {wheel && <div id="transits-wheel">{wheel}</div>}
          <TransitsAtAGlance ranked={ranked} birthTimeKnown={birthTimeKnown !== false} calculatedFor={calculatedFor} />
          <div>
            <div className="mb-4 flex items-center justify-between">
              <p className="font-text text-xs text-text-muted">
                {copy.transitCount(transits.length.toLocaleString(locale), transits.length === 1)}
              </p>
              <p className="font-text text-xs text-text-muted">{copy.sort}</p>
            </div>
            {/* The cards' h3 titles sit under these headings, not straight under the page's h1. */}
            <h2 id="transits-list" className={sectionTitle}>
              {grouped ? copy.mainThemes : t.transitList.title}
            </h2>
            {/* How to read a card, once above them all, as the birth chart does for its lists (#362). */}
            <ExplainThis
              className="mb-3"
              section={transitsSection(ranked, Boolean(cusps), birthTimeKnown)}
              toggle={explainCopy[language].readTransits}
            />
            <div className="space-y-3">{main.map(card)}</div>
            {more.length > 0 && (
              <Disclosure
                variant="card"
                className="mt-3"
                summary={copy.moreTransits(more.length.toLocaleString(locale), more.length === 1)}
              >
                <h2 className="sr-only">{copy.moreTitle}</h2>
                <div className="space-y-3">{more.map(card)}</div>
              </Disclosure>
            )}
          </div>
        </>
      )}

      <section>
        <h2 id="transits-natal-positions" className={sectionTitle}>
          {copy.natalPositions}
        </h2>
        <Card variant="muted" className="px-5 py-4 sm:px-5 sm:py-4">
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3 sm:gap-x-6">
            {natalPositions.map((position) => (
              // A value too long for its column moves under the name whole, rather than breaking (#313).
              <div key={position.planet} className="flex flex-wrap items-baseline gap-x-1.5">
                <span className="w-14 shrink-0 font-text text-xs text-text-muted sm:w-16">
                  {names(position.planet)}
                </span>
                <span className="whitespace-nowrap font-text text-xs font-medium text-text/70">
                  {names(position.sign)} {formatTransitDegree(position.degreeInSign, locale)}
                  {approximate && dependsOnBirthTime(position.planet) && (
                    <>
                      {" "}
                      <ApproximateMark />
                    </>
                  )}
                </span>
              </div>
            ))}
          </div>
          <ExplainThis
            className="mt-2"
            section={natalPositionsSection(transits, natalPositions, birthTimeKnown)}
            toggle={explainCopy[language].readList}
          />
        </Card>
        {onOpenChart && (
          <button
            type="button"
            onClick={onOpenChart}
            className="mt-1 inline-flex min-h-11 cursor-pointer items-center rounded-sm font-text text-sm text-accent underline-offset-4 hover:underline focus-ring"
          >
            {t.chart.openChart} →
          </button>
        )}
      </section>

      {/* The words the cards use, defined once at the end, like the birth chart (#362). */}
      {terms.length > 0 && <Terms terms={terms} />}

      {birthTimeKnown !== undefined && !(approximate && timeNoticeShown) && (
        <p className="text-center font-text text-xs text-text-muted">
          {birthTimeKnown ? copy.precise : copy.approximate}
        </p>
      )}
    </div>
  );
}
