"use client";

import { useEffect, useState, type RefObject } from "react";
import { createReadingSaveAttempt, type ReadingSnapshot } from "@/lib/journal";
import { findSavedToday, isSavedToday, requestTransits } from "@/lib/readings/requests";
import type { ReadingDraft } from "@/lib/reading-history";
import type { BirthData, TransitInputField, TransitResult } from "@/types";

/** Today's transits for the submitted details, or today's saved reading for them. */
export function useTransits({
  owner,
  submission,
  onLoaded,
  onInvalid,
  onFailed,
}: {
  owner?: string;
  /** Changes on every submit and reset: late answers are ignored. */
  submission: RefObject<number>;
  onLoaded: () => void;
  onInvalid: (field: TransitInputField) => void;
  onFailed: () => void;
}) {
  const [result, setResult] = useState<TransitResult | null>(null);
  const [saveAttempt, setSaveAttempt] = useState(createReadingSaveAttempt);
  // Transits failed on the chart page: the chart still shows, the transits view offers a retry.
  // "invalid": the details were rejected (retrying can't help); "error": anything else.
  const [failed, setFailed] = useState<false | "invalid" | "error">(false);
  // A reading this person already saved today: shown as it was saved, not recalculated.
  const [savedToday, setSavedToday] = useState<{ id: string; reading: ReadingSnapshot }>();

  /** Calculates transits for `data`. */
  async function fetchTransits(data: BirthData, token: number) {
    const outcome = await requestTransits(data);
    if (submission.current !== token) return;
    if (outcome.status === "ok") {
      setResult(outcome.result);
      onLoaded();
    } else if (outcome.status === "invalid") {
      setFailed("invalid");
      onInvalid(outcome.field);
    } else {
      setFailed("error");
      onFailed();
    }
  }

  /**
   * Today's saved reading for this person, if calculated for these details, shown as saved (the same
   * transits); otherwise newly calculated transits.
   */
  async function load(data: BirthData, profileId: string | undefined, token: number) {
    const saved = profileId && owner ? await findSavedToday(owner, profileId, data) : null;
    if (submission.current !== token) return;
    if (!saved) return fetchTransits(data, token);
    setSavedToday({ id: saved.id, reading: saved.reading });
    // Its own journal ID: if it's ever offered to save again, that replaces the row instead of adding one.
    setSaveAttempt(createReadingSaveAttempt(saved.id));
    setResult({
      transits: saved.reading.transits,
      natalPositions: saved.reading.natalPositions,
      currentPositions: saved.reading.currentPositions ?? [],
      calculatedFor: saved.calculatedFor,
      ...(saved.reading.natalHouses && { natalHouses: saved.reading.natalHouses }),
      ...(saved.reading.natalAngles && { natalAngles: saved.reading.natalAngles }),
    });
    onLoaded();
  }

  function retry(data: BirthData) {
    setFailed(false);
    void fetchTransits(data, submission.current);
  }

  function clear() {
    setResult(null);
    setSavedToday(undefined);
    setRecheck(undefined);
    setFailed(false);
  }

  /** Clears everything for a new submission, which also gets its own journal ID. */
  function startOver() {
    clear();
    setSaveAttempt(createReadingSaveAttempt());
  }

  /** Brings back results kept for a history entry. */
  function restore(kept: NonNullable<ReadingDraft["transits"]>) {
    setResult(kept.result);
    setSaveAttempt(kept.saveAttempt);
    // Still shown as today's saved reading, once the journal confirms it is (see below).
    setSavedToday(kept.savedToday);
    setRecheck(kept.savedToday?.id);
  }

  // Today's saved reading brought back from history may since have been deleted, or the day may have
  // changed: then it's offered to save again (under the same ID, so never as a second row).
  const [recheck, setRecheck] = useState<string>();
  useEffect(() => {
    if (!recheck || !owner) return;
    let current = true;
    void isSavedToday(owner, recheck).then((still) => {
      if (current && !still) setSavedToday((shown) => (shown?.id === recheck ? undefined : shown));
    });
    return () => {
      current = false;
    };
  }, [recheck, owner]);

  return {
    result,
    saveAttempt,
    failed,
    savedToday,
    load,
    retry,
    clear,
    startOver,
    restore,
  };
}
