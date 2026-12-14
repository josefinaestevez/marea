"use client";

import { useState, type ReactNode } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { PersonSwitcher } from "@/components/ProfileFields";
import type { Profile } from "@/lib/profiles";
import { profilesCopy } from "@/lib/profiles-copy";
import { formatDate, formatTime, parseIsoDate } from "@/lib/readings/format";
import type { BirthData } from "@/types";

/**
 * Whose readings these are, shared by Transits, Birth chart and Solar return: pick a saved person and press
 * Show; Change details goes back to the form with these details. The charts add their settings.
 */
export default function ResultsBar({
  people,
  personId,
  name,
  birthData,
  onSwitch,
  onChangeDetails,
  renderAction,
  settings,
  controlsRef,
}: {
  people: Profile[];
  personId?: string;
  /** The name typed for details that aren't saved. */
  name?: string;
  birthData: BirthData;
  onSwitch: (id: string) => void;
  onChangeDetails: () => void;
  /**
   * A control beside Change details, e.g. Save reading. It stays on one row with Change details; a
   * longer note (help, an error) goes to `noteTarget`, a full-width row below, with createPortal.
   */
  renderAction?: (noteTarget: HTMLElement | null) => ReactNode;
  /** The chart settings in use (ChartSettingsButton), on the pages whose charts use them. */
  settings?: ReactNode;
  /** A full-width row under the details, where a page puts what else sets up its chart (the solar return's year and place). */
  controlsRef?: (node: HTMLElement | null) => void;
}) {
  const { language, locale } = useLanguage();
  const [noteTarget, setNoteTarget] = useState<HTMLElement | null>(null);
  return (
    <div className="border-b border-accent/10 bg-surface/60">
      <div className="mx-auto flex max-w-2xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 font-text text-sm text-text-muted">
        {people.length > 0 ? (
          <PersonSwitcher people={people} value={personId} unsavedLabel={name} onChange={onSwitch} />
        ) : (
          name && <p className="max-w-1/2 wrap-anywhere text-text">{name}</p>
        )}
        <p className="order-last min-w-0 basis-full wrap-anywhere">
          <time dateTime={birthData.birthDate} className="whitespace-nowrap">
            {formatDate(parseIsoDate(birthData.birthDate), locale)}
          </time>
          {birthData.birthTime && <> · {formatTime(birthData.birthTime, locale)}</>} · {birthData.birthPlace}
        </p>
        {/* One group, so Save and Change details wrap together rather than onto different rows. */}
        <div className="ml-auto flex shrink-0 items-center gap-x-4">
          {renderAction?.(noteTarget)}
          <button
            type="button"
            onClick={onChangeDetails}
            className="inline-flex min-h-11 cursor-pointer items-center rounded-sm text-accent underline-offset-4 hover:underline focus-ring"
          >
            {profilesCopy[language].changeDetails}
          </button>
        </div>
        {/* What sets up the chart, on a row of its own under the details: its settings, and what else the page adds. */}
        {(settings || controlsRef) && (
          <div className="order-last flex basis-full flex-wrap items-center gap-x-6 gap-y-1">
            {settings}
            {controlsRef && <div ref={controlsRef} className="contents" />}
          </div>
        )}
        <div ref={setNoteTarget} className="order-last basis-full space-y-1 empty:hidden" />
      </div>
    </div>
  );
}
