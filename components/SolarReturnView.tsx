"use client";

import { useContext, useEffect, useEffectEvent, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Button, LoadingState } from "@josefinaestevez/ui";
import { ChartWheel } from "@josefinaestevez/astrology/react";
import { WheelOrTable } from "@/components/readings/ChartTable";
import { ForSelfContext, usePersonLanguage } from "@/components/ForSelf";
import {
  AnglesAndHouses,
  Aspects,
  ChartExplainContext,
  chartTargets,
  Planets,
  Terms,
} from "@/components/NatalChartView";
import JumpTo from "@/components/readings/JumpTo";
import { useChartLayout } from "@/components/readings/useChartLayout";
import AgainstBirthChart from "@/components/readings/AgainstBirthChart";
import ReturnAtAGlance from "@/components/readings/ReturnAtAGlance";
import { GoDeeper } from "@/components/readings/StartHere";
import { wheel } from "@/components/readings/styles";
import { useReadingRequest } from "@/components/readings/useReadingRequest";
import { birthDetailsKey } from "@/lib/journal";
import { chartView } from "@josefinaestevez/astrology";
import type { SolarReturn, SolarReturnReading } from "@/lib/solar-return-reading";
import type { ReturnPlace } from "@/lib/profiles";
import { isSolarReturnReading } from "@/lib/readings/replies";
import { findSavedReturn, type SavedReturn } from "@/lib/readings/requests";
import { formatReturnMoment, solarReturnRequest } from "@/lib/readings/solar-return";
import { solarReturnCopy } from "@/lib/solar-return-copy";
import type { BirthData, ChartSettings, SolarReturnComparison } from "@/types";

/**
 * The solar return on screen, with the place it was cast for (null: the birthplace), for saving it.
 * `saved` is its journal entry, if it already had one when it was shown.
 */
export type ShownReturn = {
  solarReturn: SolarReturn;
  placeName: string | null;
  /** The place it was cast for; null: the birthplace. */
  place: ReturnPlace | null;
  saved: SavedReturn | null;
};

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
  year,
  chosenPlace,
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
  /** The year picked on the form; undefined: the current solar year, which the answer then names. */
  year?: number;
  /** The place picked on the form (null: the birthplace); undefined: the place kept on the person, or the birthplace. */
  chosenPlace?: ReturnPlace | null;
  /** Where the year and place are summed up: a row of the results bar. Null while this page isn't shown. */
  controlsTarget?: HTMLElement | null;
}) {
  const { language } = usePersonLanguage();
  const t = solarReturnCopy[language];
  const [layout] = useChartLayout();
  const targets = useMemo(() => chartTargets("solar-return", layout), [layout]);
  // What the journal holds for a return, and for which account and return that was asked.
  const [lookup, setLookup] = useState<{
    owner: string;
    solarReturn: SolarReturn;
    entry: Awaited<ReturnType<typeof findSavedReturn>>;
  }>();
  // The kept place, once a return is on screen with it settled; the place picked on the form wins.
  const [settled, setSettled] = useState<ReturnPlace | null>();
  const chosen = chosenPlace !== undefined ? chosenPlace : settled;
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
    setSettled(place);
  }
  // Other details (another person, or a birth time just added) follow their own kept place again.
  const [returnFor, setReturnFor] = useState(birthData);
  if (returnFor !== birthData) {
    setReturnFor(birthData);
    setSettled(undefined);
  }
  // A place picked on the form is kept on the person for next time (#184).
  const keep = useEffectEvent((picked: ReturnPlace | null) => {
    if (placeKnown && !samePlace(picked, keptPlace ?? null)) onPlaceChange?.(picked);
  });
  // Again once the person is linked (a new person's details save after the return is cast).
  useEffect(() => {
    if (chosenPlace !== undefined) keep(chosenPlace);
  }, [chosenPlace, placeKnown, keptPlace]);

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

  const shownYear = year ?? (typeof state === "object" ? state.year : undefined);
  useEffect(() => {
    onResult?.(
      typeof state === "object" && !pending
        ? {
            solarReturn: state,
            placeName: place?.displayName ?? null,
            place,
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
        {/* Year and place in the results bar, beside the chart settings; Change details changes them. */}
        {controlsTarget &&
          createPortal(
            <p className="min-w-0 wrap-anywhere">
              {shownYear !== undefined && (
                <>
                  {t.year}: <span className="text-text">{shownYear}</span> ·{" "}
                </>
              )}
              {t.place}: <span className="text-text">{place?.displayName ?? birthData.birthPlace}</span>
              {!place && <span> ({t.birthplace})</span>}
            </p>,
            controlsTarget
          )}

        {shown === "loading" && <LoadingState label={t.loading} />}

        {shown === "error" && (
          <div className="text-center" role="alert">
            <p className="mb-6 font-text text-sm text-text-secondary">{t.error}</p>
            <Button variant="ghost" onClick={retry}>
              {t.retry}
            </Button>
          </div>
        )}

        {typeof shown === "object" && (
          <JumpTo targets={targets}>
            <SolarReturnChart solarReturn={shown} comparison={shown.comparison} settings={settings} />
          </JumpTo>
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
              {solarReturn.chart.houses ? t.approximate : t.approximateMoment}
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
            <WheelOrTable
              chart={chart}
              idPrefix="solar-return"
              wheel={
                <figure>
                  <ChartWheel
                    className={wheel}
                    chart={chart}
                    label={chart.houses ? t.wheelLabel : t.wheelLabelNoHouses}
                  />
                  <figcaption className="mt-3 font-text text-xs text-text-muted">
                    {chart.angles ? base.chart.wheelLegend : base.chart.wheelLegendNoHouses}
                  </figcaption>
                </figure>
              }
            />
            <ReturnAtAGlance chart={chart} />
          </>
        )}

        {!comparing && (
          <>
            {/* Without a birth time a place wouldn't bring them; the year at a glance says so. */}
            {!chart.houses && chart.birthTimeKnown && (
              <p
                role="note"
                className="rounded-lg border border-accent/20 bg-accent/5 px-4 py-3 font-text text-xs leading-relaxed text-text/80"
              >
                {t.noHouses(forSelf)}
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
