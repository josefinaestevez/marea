"use client";

import { useMemo } from "react";
import { Button } from "@josefinaestevez/ui";
import BiWheel from "@/components/BiWheel";
import { usePersonLanguage } from "@/components/ForSelf";
import { ChartExplainContext, Terms } from "@/components/NatalChartView";
import { GoDeeper } from "@/components/readings/StartHere";
import AngleList from "@/components/synastry/AngleList";
import AspectList from "@/components/synastry/AspectList";
import BalanceTable from "@/components/synastry/BalanceTable";
import CompositeChart from "@/components/synastry/CompositeChart";
import HouseList from "@/components/synastry/HouseList";
import { balanceCopy } from "@/lib/balance-copy";
import { synastryCopy } from "@/lib/synastry-copy";
import { SYNASTRY_THEMES, synastryOverlay } from "@/lib/synastry-overlay";
import type { ChartSettings, SynastryReading } from "@/types";
import { sectionTitle, panel } from "@/components/readings/styles";

/**
 * Two charts compared, on screen or opened from the journal: the key contacts, the wheel and the balance, then
 * under Go deeper the aspects by theme, each person's planets in the other's houses and the composite, for the
 * settings chosen. No calculation beyond the overlay.
 */
export default function SynastryCharts({
  names,
  reading,
  settings,
  onSwap,
}: {
  names: [string, string];
  reading: SynastryReading;
  settings: ChartSettings;
  /** Swaps inside and outside; not offered on a saved comparison. */
  onSwap?: () => void;
}) {
  const { language } = usePersonLanguage();
  const t = synastryCopy[language];
  const overlay = useMemo(() => synastryOverlay(reading, settings), [reading, settings]);
  const [nameA, nameB] = names;
  const a = { name: nameA };
  const b = { name: nameB };

  return (
    <ChartExplainContext.Provider value={false}>
      {/* Wraps long names here too, for the journal, which shows these charts outside the form (#253). */}
      <div className="space-y-10 wrap-anywhere">
        {overlay.keyContacts.length > 0 && (
          <section aria-labelledby="synastry-key-contacts">
            <h3 id="synastry-key-contacts" className={sectionTitle}>
              {t.keyContactsTitle}
            </h3>
            <div className={panel}>
              <AspectList
                aspects={overlay.keyContacts}
                a={a}
                b={b}
                chartA={overlay.a}
                chartB={overlay.b}
                showTheme
                meanings="shown"
              />
              <p className="mt-2 font-text text-xs leading-relaxed text-text-muted">{t.keyContactsNote}</p>
              <details className="group">
                <summary className="inline-flex min-h-11 cursor-pointer list-none items-center rounded-sm font-text text-xs text-accent focus-ring [&::-webkit-details-marker]:hidden">
                  <span
                    aria-hidden
                    className="mr-1 inline-block transition-transform group-open:rotate-90 motion-reduce:transition-none"
                  >
                    ›
                  </span>
                  {t.keyContactsMethodToggle}
                </summary>
                <p className="font-text text-xs leading-relaxed text-text-muted">{t.keyContactsMethod}</p>
              </details>
            </div>
          </section>
        )}

        <figure>
          <BiWheel
            inner={overlay.a}
            outer={overlay.b}
            aspects={overlay.aspects.map(({ id, planetA, planetB, aspect }) => ({
              id,
              inner: planetA,
              outer: planetB,
              aspect,
            }))}
            label={t.wheelLabel(nameA, nameB)}
          />
          <figcaption className="mt-3 text-center font-text text-xs text-text-muted">
            {overlay.a.angles
              ? t.wheelLegend(nameA, nameB)
              : overlay.b.angles
                ? t.wheelLegendOuterAngles(nameA, nameB)
                : t.wheelLegendNoHouses(nameA, nameB)}
          </figcaption>
          {onSwap && (
            <div className="mt-2 text-center">
              <Button variant="ghost" size="sm" shape="pill" className="min-h-11" onClick={onSwap}>
                {t.swap}
              </Button>
            </div>
          )}
        </figure>

        <section aria-labelledby="synastry-balance">
          <h3 id="synastry-balance" className={sectionTitle}>
            {balanceCopy[language].title}
          </h3>
          <div className={panel}>
            <BalanceTable names={names} balance={overlay.balance} />
          </div>
        </section>

        {/* The full comparison folds away, as Go deeper does on the other readings (#312). */}
        <GoDeeper summary={t.deeper} hint={t.deeperHint}>
          <section aria-labelledby="synastry-themes">
            <h3 id="synastry-themes" className={sectionTitle}>
              {t.themesTitle}
            </h3>
            {overlay.aspects.length === 0 ? (
              <p className={`${panel} font-text text-sm text-text-secondary`}>{t.noAspects}</p>
            ) : (
              <div className="space-y-4">
                {SYNASTRY_THEMES.map((theme) => {
                  const aspects = overlay.themes.find((group) => group.theme === theme)?.aspects ?? [];
                  return (
                    <section key={theme} aria-labelledby={`synastry-theme-${theme}`} className={panel}>
                      <h4 id={`synastry-theme-${theme}`} className="font-display text-lg text-text">
                        {t.themes[theme].title}
                      </h4>
                      <p className="mb-2 font-text text-xs leading-relaxed text-text-muted">
                        {t.themes[theme].description}
                      </p>
                      {aspects.length === 0 ? (
                        <p className="font-text text-sm text-text-secondary">{t.noneInTheme}</p>
                      ) : (
                        <AspectList
                          aspects={aspects}
                          a={a}
                          b={b}
                          chartA={overlay.a}
                          chartB={overlay.b}
                          meanings="toggle"
                        />
                      )}
                    </section>
                  );
                })}
                <p className="font-text text-xs text-text-muted">{t.themesNote}</p>
              </div>
            )}
          </section>

          <section aria-labelledby="synastry-houses">
            <h3 id="synastry-houses" className={sectionTitle}>
              {t.housesTitle}
            </h3>
            <div className={`${panel} space-y-5`}>
              <p className="font-text text-xs leading-relaxed text-text-muted">{t.housesNote}</p>
              <HouseList from={a} fromChart={overlay.a} to={b} toChart={overlay.b} placed={overlay.aInB} />
              <HouseList from={b} fromChart={overlay.b} to={a} toChart={overlay.a} placed={overlay.bInA} />
              <AngleList from={a} to={b} contacts={overlay.aOnB} a={a} b={b} chartA={overlay.a} chartB={overlay.b} />
              <AngleList from={b} to={a} contacts={overlay.bOnA} a={a} b={b} chartA={overlay.a} chartB={overlay.b} />
            </div>
          </section>

          <CompositeChart composite={overlay.composite} />
        </GoDeeper>

        <Terms />
        {(!overlay.a.birthTimeKnown || !overlay.b.birthTimeKnown) && (
          <p className="font-text text-xs text-text-muted">
            <span aria-hidden>≈</span> {t.approximate}
          </p>
        )}
      </div>
    </ChartExplainContext.Provider>
  );
}
