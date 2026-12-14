"use client";

import { useContext, useMemo } from "react";
import { Disclosure, cardVariants } from "@josefinaestevez/ui";
import ApproximateMark from "@/components/ApproximateMark";
import BiWheel from "@/components/BiWheel";
import { ForSelfContext, usePersonLanguage } from "@/components/ForSelf";
import ReturnContactList from "@/components/readings/ReturnContactList";
import Tag from "@/components/readings/Tag";
import { chartApproximate } from "@/lib/explain-sections";
import { ANGLE_ROLES, PLANET_ROLES } from "@/lib/glossary";
import { houseTheme, ordinal } from "@/lib/natal/interpretations";
import { PLANET_SYMBOLS } from "@/lib/symbols";
import { solarReturnCopy } from "@/lib/solar-return-copy";
import { returnOverlay } from "@/lib/solar-return-overlay";
import type { ChartSettings, ChartView, SolarReturnComparison } from "@/types";

const sectionTitle = "mb-3 font-text text-xs font-medium uppercase tracking-widest text-text-muted";
const groupTitle = "font-display text-xl text-text";
const panel = cardVariants({ variant: "muted", className: "px-5 py-4 sm:px-5 sm:py-4" });

/**
 * The return read against the birth chart (#22, #208): the two-chart wheel, then the highlights (the
 * year's focus, where its Ascendant falls, the themes that repeat and the key contacts), the year's
 * planets on the birth angles, the year grouped by birth house with what each placement brings, and
 * every aspect folded away.
 */
export default function AgainstBirthChart({
  chart,
  comparison,
  settings,
}: {
  chart: ChartView;
  comparison: SolarReturnComparison;
  settings: ChartSettings;
}) {
  const { copy, language, names, t: base } = usePersonLanguage();
  const forSelf = useContext(ForSelfContext);
  const t = solarReturnCopy[language].compare;
  const overlay = useMemo(() => returnOverlay(chart, comparison, settings), [chart, comparison, settings]);
  const { natal } = overlay;
  const theme = (n: number) => houseTheme(n, language, forSelf);
  const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

  // The year's angles and planets by the birth house they fall in, in house order, each with what it brings.
  const byHouse = useMemo(() => {
    if (!overlay.planetsInNatal) return null;
    const groups = new Map<number, { key: string; label: string; role: string; approximate: boolean }[]>();
    const add = (house: number, entry: { key: string; label: string; role: string; approximate: boolean }) =>
      groups.set(house, [...(groups.get(house) ?? []), entry]);
    if (overlay.anglesInNatal) {
      for (const angle of ["ascendant", "midheaven"] as const) {
        add(overlay.anglesInNatal[angle], {
          key: angle,
          label: t.returnPlanet(t[angle]),
          role: ANGLE_ROLES[angle][language],
          approximate: false,
        });
      }
    }
    for (const { planet, house } of overlay.planetsInNatal) {
      add(house, {
        key: planet,
        label: t.returnPlanet(names(planet)),
        role: PLANET_ROLES[planet][language],
        approximate: chartApproximate(chart, planet),
      });
    }
    return [...groups.entries()].sort(([a], [b]) => a - b);
  }, [overlay, names, t, language, chart]);
  const emphasized = new Set(overlay.emphasizedHouses);

  return (
    <section aria-labelledby="solar-return-compare" className="space-y-8">
      <div>
        <h2 id="solar-return-compare" className={groupTitle}>
          {t.title}
        </h2>
        <p className="mt-2 font-text text-sm leading-relaxed text-text-secondary">{t.intro(forSelf)}</p>
      </div>

      <figure>
        <BiWheel
          inner={natal}
          outer={chart}
          aspects={overlay.aspects.map(({ id, returnPlanet, natalPlanet, aspect }) => ({
            id,
            outer: returnPlanet,
            inner: natalPlanet,
            aspect,
          }))}
          label={t.wheelLabel}
        />
        <figcaption className="mt-3 text-center font-text text-xs text-text-muted">
          {natal.angles ? t.wheelLegend : chart.angles ? t.wheelLegendReturnAngles : t.wheelLegendNoHouses}
        </figcaption>
      </figure>

      <section aria-labelledby="solar-return-highlights">
        <h3 id="solar-return-highlights" className={sectionTitle}>
          {t.highlights}
        </h3>
        <div className={`${panel} space-y-4 font-text text-sm leading-relaxed text-text/90`}>
          {overlay.focusHouse && (
            <p>
              <span className="mr-1.5 text-accent" aria-hidden>
                {PLANET_SYMBOLS.Sun}
              </span>
              {t.focusText(ordinal(overlay.focusHouse, language), theme(overlay.focusHouse))}
              {!chart.birthTimeKnown && (
                <>
                  {" "}
                  <ApproximateMark />
                  <span className="mt-1 block text-xs text-text-muted">{t.focusApproximate}</span>
                </>
              )}
            </p>
          )}
          {overlay.anglesInNatal && (
            <p>
              <span className="mr-1.5 font-medium text-accent" aria-hidden>
                AC
              </span>
              {t.ascendantIn(
                ordinal(overlay.anglesInNatal.ascendant, language),
                theme(overlay.anglesInNatal.ascendant)
              )}
            </p>
          )}
          {overlay.ruler && (
            <section aria-labelledby="solar-return-themes">
              <h4 id="solar-return-themes" className="mb-1 text-xs text-text-muted">
                {t.themes}
              </h4>
              {overlay.repeatedThemes.length > 0 ? (
                <ul className="space-y-1">
                  {overlay.repeatedThemes.map(({ house, sources }) => (
                    <li key={house}>
                      {t.themeLine(
                        capitalize(copy.houseLabel(ordinal(house, language))),
                        theme(house),
                        sources.map((source) =>
                          source === "ruler"
                            ? t.themeSources.ruler(names(overlay.ruler!.planet))
                            : t.themeSources[source]
                        )
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-text-secondary">{t.noThemes}</p>
              )}
              <p className="mt-1 text-xs text-text-muted">{t.themesNote}</p>
            </section>
          )}
          <section aria-labelledby="solar-return-key-contacts">
            <h4 id="solar-return-key-contacts" className="mb-1 text-xs text-text-muted">
              {t.keyContacts}
            </h4>
            {overlay.keyContacts.length === 0 ? (
              <p className="text-text-secondary">{t.noAspects}</p>
            ) : (
              <>
                <ReturnContactList
                  contacts={overlay.keyContacts}
                  chart={chart}
                  natal={natal}
                  showAngleTag
                  meanings="shown"
                />
                <p className="mt-1 text-xs text-text-muted">{t.keyContactsNote}</p>
              </>
            )}
          </section>
        </div>
      </section>

      {overlay.angleContacts && (
        <section aria-labelledby="solar-return-birth-angles">
          <h3 id="solar-return-birth-angles" className={sectionTitle}>
            {t.onAngles}
          </h3>
          <div className={panel}>
            <p className="mb-2 font-text text-xs leading-relaxed text-text-muted">{t.onAnglesNote}</p>
            {overlay.angleContacts.length > 0 ? (
              <ReturnContactList contacts={overlay.angleContacts} chart={chart} natal={natal} />
            ) : (
              <p className="font-text text-sm text-text-secondary">{t.noAngleContacts}</p>
            )}
          </div>
        </section>
      )}

      <section aria-labelledby="solar-return-natal-houses">
        <h3 id="solar-return-natal-houses" className={sectionTitle}>
          {t.inNatalHouses}
        </h3>
        <div className={panel}>
          {byHouse ? (
            <>
              <p className="mb-2 font-text text-xs leading-relaxed text-text-muted">
                {t.inNatalHousesNote}
                {natal.houses?.fallback &&
                  ` ${base.chart.fallbackNote.replace("{system}", base.chart.houseSystems[natal.houses.requested].label)}`}
              </p>
              <ul className="divide-y divide-accent/10 font-text text-sm">
                {byHouse.map(([house, bodies]) => (
                  <li key={house} className="py-2">
                    <span className="text-text-secondary">{copy.houseLabel(ordinal(house, language))}</span>
                    <span className="text-xs text-text-muted"> · {theme(house)}</span>
                    {emphasized.has(house) && (
                      <span className="ml-2 inline-flex align-middle">
                        <Tag>{t.emphasisTag}</Tag>
                      </span>
                    )}
                    <ul className="mt-1 space-y-0.5">
                      {bodies.map(({ key, label: body, role, approximate }) => (
                        <li key={key} className="text-text/90">
                          {body}
                          {approximate && (
                            <>
                              {" "}
                              <ApproximateMark />
                            </>
                          )}
                          <span className="text-xs text-text-muted">: {role}</span>
                        </li>
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p role="note" className="font-text text-sm leading-relaxed text-text-secondary">
              {t.noNatalHouses(natal.birthTimeKnown)}
            </p>
          )}
        </div>
      </section>

      {overlay.aspects.length > 0 && (
        <Disclosure variant="card" summary={t.allAspects(overlay.aspects.length)}>
          <ReturnContactList contacts={overlay.aspects} chart={chart} natal={natal} meanings="toggle" />
          <p className="mt-3 font-text text-xs text-text-muted">{t.aspectsNote}</p>
        </Disclosure>
      )}
    </section>
  );
}
