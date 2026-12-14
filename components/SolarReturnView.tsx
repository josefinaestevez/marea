"use client";

import { useContext, useEffect, useId, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Button, inputVariants } from "@josefinaestevez/ui";
import ChartWheel from "@/components/ChartWheel";
import { ForSelfContext, usePersonLanguage } from "@/components/ForSelf";
import LoadingSpinner from "@/components/LoadingSpinner";
import { AnglesAndHouses, Aspects, ChartExplainContext, Planets, Terms } from "@/components/NatalChartView";
import PlaceSearch from "@/components/PlaceSearch";
import AgainstBirthChart from "@/components/readings/AgainstBirthChart";
import ReturnAtAGlance from "@/components/readings/ReturnAtAGlance";
import StartHere, { GoDeeper } from "@/components/readings/StartHere";
import { useReadingRequest } from "@/components/readings/useReadingRequest";
import { birthDetailsKey } from "@/lib/journal";
import { chartView } from "@/lib/natal/view";
import type { ReturnPlace } from "@/lib/profiles";
import { isSolarReturnReading } from "@/lib/readings/replies";
import { findSavedReturn, type SavedReturn } from "@/lib/readings/requests";
import { formatReturnMoment, returnYears, solarReturnRequest } from "@/lib/readings/solar-return";
import { solarReturnCopy } from "@/lib/solar-return-copy";
import type { SolarReturn, SolarReturnReading } from "@/lib/solar-return";
import type { BirthData, ChartSettings, SolarReturnComparison } from "@/types";

/**
 * The solar return on screen, with the place it was cast for (null: the birthplace), for saving it.
 * `saved` is its journal entry, if it already had one when it was shown.
 */
export type ShownReturn = {
  solarReturn: SolarReturn;
  placeName: string | null;
  saved: SavedReturn | null;
};

/** A text action beside a value, as Change details is in the results bar. */
const textAction =
  "inline-flex min-h-11 cursor-pointer items-center rounded-sm font-text text-sm text-accent underline-offset-4 hover:underline focus-ring";

/**
 * The solar return for the submitted birth details: the chart for the moment the Sun returns to its
 * natal longitude, in a year the reader picks (default: the current one) and a place they can change
 * (default: the place kept on the saved person, or else the birthplace). Fetched when the tab is first
 * opened, and again when year or place change.
 */
export default function SolarReturnView({
  owner,
  birthData,
  settings,
  onResult,
  keptPlace,
  placeKnown = true,
  onPlaceChange,
  onPick,
  controlsTarget,
}: {
  /** The signed-in account, whose journal may already hold the return shown. */
  owner?: string;
  birthData: BirthData;
  settings: ChartSettings;
  /** Told what's on screen (null while it loads or after a failure), so the page can save it. */
  onResult?: (shown: ShownReturn | null) => void;
  /** Where the saved person's return was last cast (null: the birthplace), to open there. */
  keptPlace?: ReturnPlace | null;
  /** Whether `keptPlace` is settled (who is signed in and their people are known). */
  placeKnown?: boolean;
  /** The reader picked another place (null: the birthplace), to keep it for next time. */
  onPlaceChange?: (place: ReturnPlace | null) => void;
  /** The reader picked another year or place. */
  onPick?: () => void;
  /**
   * Where the year and place go: a row of the results bar, so everything that sets up the chart is in
   * one place. Null while the solar return isn't the page shown.
   */
  controlsTarget?: HTMLElement | null;
}) {
  const { language } = usePersonLanguage();
  const forSelf = useContext(ForSelfContext);
  const t = solarReturnCopy[language];
  const yearId = useId();
  // What the journal holds for a return, and for which account and return that was asked.
  const [lookup, setLookup] = useState<{
    owner: string;
    solarReturn: SolarReturn;
    entry: Awaited<ReturnType<typeof findSavedReturn>>;
  }>();
  // Undefined year: the current solar year, which the answer then names. Null place: the birthplace.
  const [year, setYear] = useState<number>();
  // The place picked here; undefined until the reader picks one, so the page opens on the kept place.
  const [chosen, setChosen] = useState<ReturnPlace | null>();
  const wanted = chosen !== undefined ? chosen : (keptPlace ?? null);
  const [place, setPlace] = useState<ReturnPlace | null>(wanted);
  // Other details, year or place cast again, showing the spinner from the render they change in.
  const { state, retry } = useReadingRequest(
    "/api/solar-return",
    solarReturnRequest(birthData, year, place),
    [birthData, year, place],
    isSolarReturnReading
  );
  // Another place to cast for: picked, or kept on the person once they're known (by value, so loading
  // the people again doesn't cast it twice).
  if (!samePlace(place, wanted)) {
    setPlace(wanted);
  } else if (chosen === undefined && placeKnown && typeof state === "object") {
    // Once a return is on screen with the kept place settled, it stays: signing in or out, or the
    // people loading again, never swaps it for another place. New details follow
    // the kept one again.
    setChosen(place);
  }
  const [changingPlace, setChangingPlace] = useState(false);
  // The place search lives in the results bar, which shows it only on this page: leaving closes it.
  if (!controlsTarget && changingPlace) setChangingPlace(false);
  // Other details (another person, or a birth time just added) start over.
  const [returnFor, setReturnFor] = useState(birthData);
  if (returnFor !== birthData) {
    setReturnFor(birthData);
    setYear(undefined);
    setChosen(undefined);
    setChangingPlace(false);
  }

  // Apart from the calculation, so signing in with a return on screen only asks the journal.
  useEffect(() => {
    if (!owner || typeof state !== "object") return;
    let active = true;
    const shownFor = {
      detailsKey: birthDetailsKey(birthData),
      year: state.year,
      placeName: place?.displayName ?? null,
    };
    findSavedReturn(owner, shownFor).then((entry) => {
      if (active) setLookup({ owner, solarReturn: state, entry });
    });
    return () => {
      active = false;
    };
  }, [owner, state, birthData, place]);
  // The return last seen signed out: signing in leaves it on screen.
  const [guestReturn, setGuestReturn] = useState<SolarReturnReading>();
  if (!owner && typeof state === "object" && guestReturn !== state) setGuestReturn(state);
  // Otherwise shown only once the journal has answered, so Save never offers what it has.
  const looked = lookup && lookup.owner === owner && lookup.solarReturn === state ? lookup : undefined;
  const pending = Boolean(owner) && !looked;
  const shown = pending && typeof state === "object" && guestReturn !== state ? "loading" : state;
  const saved = looked?.entry ?? null;

  const chooseYear = (next: number) => {
    setYear(next);
    onPick?.();
  };
  const choosePlace = (next: ReturnPlace | null) => {
    const picked = next && { displayName: next.displayName, lat: next.lat, lon: next.lon };
    setChosen(picked);
    setChangingPlace(false);
    onPick?.();
    if (!samePlace(picked, place)) onPlaceChange?.(picked);
  };

  const shownYear = year ?? (typeof state === "object" ? state.year : undefined);
  const years = useMemo(() => {
    const listed = returnYears(birthData.birthDate);
    // The default year always shows, even where the list wouldn't have it (someone born this year).
    return shownYear === undefined || listed.includes(shownYear)
      ? listed
      : [...listed, shownYear].sort((a, b) => b - a);
  }, [birthData.birthDate, shownYear]);
  useEffect(() => {
    onResult?.(
      typeof state === "object" && !pending
        ? {
            solarReturn: state,
            placeName: place?.displayName ?? null,
            saved,
          }
        : null
    );
    // Nothing is shown once this goes (another person's details, or back to the form), so nothing can be saved.
    return () => onResult?.(null);
  }, [state, pending, place, saved, onResult]);

  return (
    <ChartExplainContext.Provider value={false}>
      <div className="space-y-10">
        <p className="font-text text-sm leading-relaxed text-text-secondary">{t.intro(forSelf)}</p>

        {/* Year and place sit in the results bar, with the other things that set up the chart. */}
        {controlsTarget &&
          createPortal(
            <>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <div className="flex items-center gap-2">
                  <label htmlFor={yearId}>{t.year}</label>
                  <div className="relative w-28">
                    <select
                      id={yearId}
                      // The native arrow ignores the dark theme, so it's replaced by the chevron below.
                      className={inputVariants({
                        className: "min-h-11 cursor-pointer appearance-none py-2 pr-10 text-sm",
                      })}
                      value={shownYear ?? ""}
                      disabled={shownYear === undefined && state === "loading"}
                      onChange={(event) => chooseYear(Number(event.target.value))}
                    >
                      {shownYear === undefined && <option value="" />}
                      {years.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 16 16"
                      fill="none"
                      className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 stroke-current text-text-secondary"
                    >
                      <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
                    </svg>
                  </div>
                </div>
                <p className="min-w-0 wrap-anywhere">
                  {t.place}: <span className="text-text">{place?.displayName ?? birthData.birthPlace}</span>
                  {!place && <span> ({t.birthplace})</span>}
                </p>
                <div className="flex flex-wrap items-center gap-x-4">
                  <button
                    type="button"
                    aria-expanded={changingPlace}
                    onClick={() => setChangingPlace((open) => !open)}
                    className={textAction}
                  >
                    {t.changePlace}
                  </button>
                  {place && (
                    <button type="button" onClick={() => choosePlace(null)} className={textAction}>
                      {t.useBirthplace}
                    </button>
                  )}
                </div>
              </div>
              {changingPlace && (
                <div className="flex basis-full flex-col gap-2 pb-2">
                  {/* A visible label: a placeholder alone disappears once the reader types (axe label-title-only). */}
                  <label htmlFor="solar-return-place" className="font-text text-sm text-text-secondary">
                    {t.placeLabel}
                  </label>
                  <PlaceSearch
                    id="solar-return-place"
                    describedBy="solar-return-place-help"
                    onSelect={choosePlace}
                    onClear={() => {}}
                  />
                  <p id="solar-return-place-help" className="font-text text-xs text-text-muted">
                    {t.placeHelp}
                  </p>
                </div>
              )}
            </>,
            controlsTarget
          )}

        {shown === "loading" && <LoadingSpinner label={t.loading} />}

        {shown === "error" && (
          <div className="text-center" role="alert">
            <p className="mb-6 font-text text-sm text-text-secondary">{t.error}</p>
            <Button variant="ghost" shape="pill" onClick={retry}>
              {t.retry}
            </Button>
          </div>
        )}

        {typeof shown === "object" && (
          <SolarReturnChart solarReturn={shown} comparison={shown.comparison} settings={settings} />
        )}
      </div>
    </ChartExplainContext.Provider>
  );
}

/**
 * A solar return on screen, or opened from the journal: its moment, wheel and positions. With the
 * comparison (on screen; the journal keeps no birth details) a switch also shows it against the
 * birth chart, one wheel at a time.
 */
export function SolarReturnChart({
  solarReturn,
  comparison,
  settings,
}: {
  solarReturn: SolarReturn;
  comparison?: SolarReturnComparison;
  settings: ChartSettings;
}) {
  const { language, locale, t: base } = usePersonLanguage();
  const forSelf = useContext(ForSelfContext);
  const t = solarReturnCopy[language];
  const chart = useMemo(() => chartView(solarReturn.chart, settings), [solarReturn, settings]);
  // Kept across years and places, so the reader can compare them in the view they chose.
  const [mode, setMode] = useState<"year" | "compare">("year");
  const comparing = Boolean(comparison) && mode === "compare";
  return (
    <ChartExplainContext.Provider value={false}>
      <div className="space-y-10">
        <div>
          <h2 className="mb-1 font-text text-xs font-medium uppercase tracking-widest text-text-muted">
            {t.momentLabel}
          </h2>
          <p className="font-display text-lg text-text">
            {formatReturnMoment(solarReturn.moment, solarReturn.timezone, locale)}
          </p>
          {solarReturn.approximate && (
            <p
              role="note"
              className="mt-3 rounded-lg border border-accent/20 bg-accent/5 px-4 py-3 font-text text-xs leading-relaxed text-text/80"
            >
              {t.approximate}
            </p>
          )}
        </div>

        {comparison && (
          <div
            role="group"
            aria-label={t.compare.view}
            className="mx-auto grid max-w-md grid-cols-2 rounded-xl border border-accent/20"
          >
            {(["year", "compare"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={mode === option}
                onClick={() => setMode(option)}
                className="min-h-11 cursor-pointer px-2 py-2 font-text text-xs font-medium uppercase tracking-wide text-text-secondary first:rounded-l-[11px] last:rounded-r-[11px] hover:text-text focus-ring focus-visible:z-10 aria-pressed:bg-accent/15 aria-pressed:text-accent"
              >
                {option === "year" ? t.compare.thisYear : t.compare.against(forSelf)}
              </button>
            ))}
          </div>
        )}

        {comparing && comparison ? (
          <AgainstBirthChart chart={chart} comparison={comparison} settings={settings} />
        ) : (
          <>
            <StartHere chart={chart} kind="year" />
            <ReturnAtAGlance chart={chart} />
            <figure>
              <ChartWheel chart={chart} label={chart.houses ? t.wheelLabel : t.wheelLabelNoHouses} />
              <figcaption className="mt-3 text-center font-text text-xs text-text-muted">
                {chart.angles ? base.chart.wheelLegend : base.chart.wheelLegendNoHouses}
              </figcaption>
            </figure>
          </>
        )}

        {!comparing && (
          <>
            {!chart.houses && (
              <p
                role="note"
                className="rounded-lg border border-accent/20 bg-accent/5 px-4 py-3 font-text text-xs leading-relaxed text-text/80"
              >
                {t.noHouses}
              </p>
            )}
            <GoDeeper houses={Boolean(chart.angles && chart.houses)}>
              <Planets chart={chart} idPrefix="solar-return" placements="year" />
              {chart.angles && chart.houses && <AnglesAndHouses chart={chart} idPrefix="solar-return" />}
              <Aspects chart={chart} idPrefix="solar-return" context="year" />
            </GoDeeper>
          </>
        )}
        <Terms />
      </div>
    </ChartExplainContext.Provider>
  );
}

function samePlace(a: ReturnPlace | null, b: ReturnPlace | null): boolean {
  return a === b || (a !== null && b !== null && a.lat === b.lat && a.lon === b.lon && a.displayName === b.displayName);
}
