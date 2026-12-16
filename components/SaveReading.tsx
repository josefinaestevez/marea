"use client";

import { useEffect, useId, useImperativeHandle, useMemo, useRef, useState, type ReactNode, type Ref } from "react";
import { createPortal } from "react-dom";
import { SaveIcon } from "@/components/icons";
import { useLanguage } from "@/components/LanguageProvider";
import { focusChangeDetails, resultsBarOf } from "@/components/readings/ResultsBar";
import RoundButton from "@/components/readings/RoundButton";
import { authCopy } from "@/lib/auth-copy";
import { journalCopy } from "@/lib/journal-copy";
import type { ReadingSaveAttempt, SavedSnapshot } from "@/lib/journal";
import { takePendingSave } from "@/lib/pending-save";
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

  // How the reading came to be saved here, for the confirmation: pressed, or finished after signing in from the
  // guest's Save (#320). Neither when it was already in the journal.
  const [savedHere, setSavedHere] = useState<"pressed" | "afterSignIn">();
  // Saved, the button goes (#324): when it had focus, focus moves on to the bar's Change details (#302). The bar, read
  // when Save is pressed, while the button is still in it.
  const focusAfterSave = useRef<Element | null>(null);

  const failure = useRef<"failed" | "full">(undefined);
  async function save(how: "pressed" | "afterSignIn" = "pressed") {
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
      setSavedHere(how);
      return true;
    }
    failure.current = outcome;
    setState({ status: outcome });
    onFullChange?.(outcome === "full");
    return false;
  }
  useImperativeHandle(ref, () => ({ save: () => save(), failure: () => failure.current }));

  // Signed in from the guest's Save: finish that save once it can be made (#320).
  const kind = !("kind" in reading) ? "reading" : reading.kind;
  const pending = useRef<boolean>(undefined);
  useEffect(() => {
    // Taken even when this reading is already saved, so the request never carries over to another one.
    pending.current ??= takePendingSave(kind) && !alreadySaved;
    if (!pending.current || disabled) return;
    pending.current = false;
    void save("afterSignIn");
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, as soon as a save isn't held back
  }, [disabled]);

  useEffect(() => {
    if (state.status !== "saved" || !focusAfterSave.current) return;
    focusChangeDetails(focusAfterSave.current);
    focusAfterSave.current = null;
  }, [state.status]);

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

  // Rendered into the results bar (a wrapping flex row): the button sits beside Change details until the reading is
  // saved; the help and error lines take a row of their own below, and the confirmation is announced only.
  return (
    <>
      {/* The confirmation, announced, not shown: Save going is the visible sign (#324). The region is there before
          the save, empty, so screen readers announce the text when it arrives. */}
      {note(
        <div role="status" className="sr-only">
          {state.status === "saved" && (
            <>
              {savedHere === "afterSignIn" && <>{authCopy[language].signedIn} </>}
              {words.saved}
              {/* Saved straight after signing in, the reader hasn't heard what the journal keeps: say it now. */}
              {savedHere === "afterSignIn" && <> {words.help}</>}
            </>
          )}
        </div>
      )}
      {state.status !== "saved" && (
        <>
          <RoundButton
            primary
            label={words.save}
            icon={<SaveIcon />}
            aria-describedby={helpId}
            onClick={(event) => {
              focusAfterSave.current =
                event.currentTarget === document.activeElement ? resultsBarOf(event.currentTarget) : null;
              void save();
            }}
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
