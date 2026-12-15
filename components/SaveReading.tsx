"use client";

import { useEffect, useId, useImperativeHandle, useMemo, useRef, useState, type ReactNode, type Ref } from "react";
import { createPortal } from "react-dom";
import { SaveIcon } from "@/components/icons";
import { useLanguage } from "@/components/LanguageProvider";
import RoundButton from "@/components/readings/RoundButton";
import { journalCopy } from "@/lib/journal-copy";
import type { ReadingSaveAttempt, SavedSnapshot } from "@/lib/journal";
import type { SavedReturn } from "@/lib/readings/requests";
import { updateReading, upsertReading } from "@/lib/supabase/readings";

export type SaveReadingHandle = {
  /** Saves the reading if it isn't saved yet; resolves true once it is. */
  save: () => Promise<boolean>;
  /** Why the last save attempt failed, if it did; a save declined (already saving, disabled) isn't one. */
  failure: () => "failed" | "full" | undefined;
};

export default function SaveReading({
  ref,
  owner,
  calculatedFor,
  reading,
  saveAttempt,
  profileId,
  disabled,
  onSavedChange,
  onFullChange,
  alreadySaved = false,
  stored,
  noteTarget,
}: {
  /** Starts as saved: this exact reading is already in the journal (the saved ID is `saveAttempt`'s). */
  alreadySaved?: boolean;
  /** With `alreadySaved`, what the journal row holds: the row is updated if the screen has another person. */
  stored?: SavedReturn;
  /** Where the help and error lines go: a full-width row of the results bar. */
  noteTarget?: HTMLElement | null;
  ref?: Ref<SaveReadingHandle>;
  owner: string;
  calculatedFor: string;
  reading: SavedSnapshot;
  saveAttempt: ReadingSaveAttempt;
  /** The saved person these exact details belong to, if any. */
  profileId?: string;
  disabled?: boolean;
  /** Called with whether the reading on screen is saved in the journal. */
  onSavedChange?: (saved: boolean) => void;
  /** Called with whether the last save was refused because the journal is full. */
  onFullChange?: (full: boolean) => void;
}) {
  const { language } = useLanguage();
  const copy = journalCopy[language];
  const helpId = useId();
  // A solar return and a synastry are worded for themselves.
  const kindCopy = !("kind" in reading) ? undefined : reading.kind === "synastry" ? copy.synastry : copy.solarReturn;
  const words = kindCopy
    ? { save: kindCopy.save, saved: kindCopy.saved, help: kindCopy.saveHelp }
    : { save: copy.save, saved: copy.saved, help: copy.saveHelp };
  // What's on screen: the person being saved changes it.
  const version = useMemo(() => JSON.stringify({ reading, profileId: profileId ?? null }), [reading, profileId]);
  const [state, setState] = useState<
    | { status: "idle" | "saving" | "failed" | "full" }
    | { status: "saved"; id: string; version: string; failedVersion?: string }
  >(() => {
    if (!alreadySaved) return { status: "idle" };
    const behind = stored && profileId && profileId !== stored.profileId;
    return {
      status: "saved",
      id: saveAttempt.getId(),
      // No version matches "", so the update below runs.
      version: behind ? "" : version,
    };
  });

  const failure = useRef<"failed" | "full">(undefined);
  async function save() {
    if (state.status === "saved") return true;
    if (disabled || state.status === "saving") return false;
    failure.current = undefined;
    setState({ status: "saving" });
    // Reuse the ID so a retry after a lost response replaces that row instead of adding another.
    const id = saveAttempt.getId();
    const outcome = await upsertReading({
      id,
      reading,
      user_id: owner,
      calculated_for: calculatedFor,
      profile_id: profileId ?? null,
    });
    if (outcome === "saved") {
      setState({ status: "saved", id, version });
      return true;
    }
    failure.current = outcome;
    setState({ status: outcome });
    onFullChange?.(outcome === "full");
    return false;
  }
  useImperativeHandle(ref, () => ({ save, failure: () => failure.current }));

  const note = (node: ReactNode) => (noteTarget === undefined ? node : noteTarget && createPortal(node, noteTarget));
  const saved = state.status === "saved";
  useEffect(() => onSavedChange?.(saved), [saved, onSavedChange]);

  // Once saved, keep the journal copy in step with the page, so linking the person just saved isn't
  // lost. Updates only (a reading deleted elsewhere stays
  // deleted), one at a time, and every outcome re-renders so a newer version is never stranded.
  const syncing = useRef(false);
  useEffect(() => {
    if (state.status !== "saved" || disabled || syncing.current) return;
    if (state.version === version || state.failedVersion === version) return;
    const { id } = state;
    syncing.current = true;
    // With no person on screen the row's link is left alone: the database unlinks when it has to.
    updateReading(owner, id, { reading, ...(profileId && { profile_id: profileId }) })
      .then((outcome) => {
        if (outcome === "saved") return setState({ status: "saved", id, version });
        if (outcome === "failed") {
          return setState((current) => (current.status === "saved" ? { ...current, failedVersion: version } : current));
        }
        // Deleted from the journal meanwhile: offer to save it again as a new reading.
        saveAttempt.reset();
        setState({ status: "idle" });
      })
      .finally(() => {
        syncing.current = false;
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the update sends the same props `version` encodes.
  }, [state, version, disabled, saveAttempt]);

  // Rendered into the results bar (a wrapping flex row): the button or status sits beside Change
  // details, and the help and error lines take a row of their own below.
  return (
    <>
      {state.status === "saved" ? (
        // Announced to screen readers but not shown: a lasting note in the results bar only takes space
        // once the reading is in the journal (a passing notification can come later).
        <p role="status" className="sr-only">
          {words.saved}
        </p>
      ) : (
        <>
          <RoundButton
            primary
            label={words.save}
            icon={<SaveIcon />}
            aria-describedby={helpId}
            onClick={() => void save()}
            disabled={disabled}
            isLoading={state.status === "saving"}
          />
          {note(
            <p id={helpId} className="text-xs text-text-secondary">
              {words.help}
            </p>
          )}
        </>
      )}
      {(state.status === "failed" || state.status === "full") &&
        note(
          <p role="alert" className="text-sm text-danger">
            {state.status === "full" ? copy.journalFull : copy.saveFailed}
          </p>
        )}
      {state.status === "saved" &&
        state.failedVersion === version &&
        note(
          <p role="alert" className="text-sm text-danger">
            {copy.syncFailed}
          </p>
        )}
    </>
  );
}
