"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { SaveIcon } from "@/components/icons";
import { useLanguage } from "@/components/LanguageProvider";
import RoundButton from "@/components/readings/RoundButton";
import SignInDialog from "@/components/account/SignInDialog";
import { useAuthUser } from "@/components/useAuthUser";
import { journalCopy } from "@/lib/journal-copy";
import {
  cancelPendingSave,
  forgetStoredSave,
  requestSaveAfterSignIn,
  signedInForSave,
  storeLeavingSave,
  type LeavingSave,
} from "@/lib/pending-save";
import { profilesCopy } from "@/lib/profiles-copy";
import { supabaseConfig } from "@/lib/supabase/config";

/**
 * The Save button (the reading, or on Birth chart the birth details) for a reader who isn't signed in,
 * rendered into the results bar: it opens the sign-in window (sign in or create an account) instead
 * of saving. Once signed in, the page swaps it for the real SaveReading, which finishes the save (#320); the birth
 * details button only signs in. A sign-in that leaves the page (Google, Apple, a new account's email link) can't
 * swap anything in, so the reading itself is kept in this browser until the reader comes back signed in (#348).
 */
export default function SaveReadingGuest({
  kind = "reading",
  noteTarget,
  leavingSave,
}: {
  kind?: "reading" | "details" | "solar-return" | "synastry";
  /** What to keep for a sign-in that leaves the page: the reading as the journal would save it. */
  leavingSave?: () => LeavingSave | null;
  /** Where the help line goes: a full-width row of the results bar. */
  noteTarget?: HTMLElement | null;
}) {
  const { language } = useLanguage();
  const journal = journalCopy[language];
  const label =
    kind === "details"
      ? profilesCopy[language].saveDetails
      : kind === "solar-return"
        ? journal.solarReturn.save
        : kind === "synastry"
          ? journal.synastry.save
          : journal.save;
  const help =
    kind === "details"
      ? profilesCopy[language].saveDetailsSignIn
      : kind === "solar-return"
        ? journal.solarReturn.saveSignIn
        : kind === "synastry"
          ? journal.synastry.saveSignIn
          : journal.saveSignIn;
  const helpId = useId();
  const user = useAuthUser();
  const [open, setOpen] = useState(false);
  // Asked for on the press, so the real Save finds it however soon the page learns of the sign-in (#320).
  const asked = useRef(false);
  const signedIn = useRef(false);
  // A new account's confirmation email went out: the stored save waits for the link, even once the window closes.
  const emailSent = useRef(false);
  // Swapped out for the real Save once signed in, possibly before the window reports it.
  useEffect(
    () => () => {
      if (asked.current) signedInForSave();
    },
    []
  );
  if (!supabaseConfig) return null;

  return (
    <>
      <RoundButton
        primary
        label={label}
        icon={<SaveIcon />}
        aria-haspopup="dialog"
        aria-describedby={helpId}
        onClick={() => {
          if (kind !== "details") {
            requestSaveAfterSignIn(kind);
            asked.current = true;
          }
          signedIn.current = false;
          emailSent.current = false;
          setOpen(true);
        }}
      />
      {noteTarget &&
        createPortal(
          <p id={helpId} className="text-xs text-text-secondary">
            {help}
          </p>,
          noteTarget
        )}
      {open && (
        <SignInDialog
          user={user}
          callbackFailed={false}
          recovering={false}
          onClose={() => {
            setOpen(false);
            if (asked.current && !signedIn.current) {
              asked.current = false;
              cancelPendingSave();
              if (!emailSent.current) forgetStoredSave();
            }
          }}
          onSignedIn={() => {
            signedIn.current = true;
            if (asked.current) signedInForSave();
            // Finished here by the real Save: nothing to finish on another page.
            forgetStoredSave();
          }}
          onLeaving={(how) => {
            const save = asked.current ? leavingSave?.() : null;
            if (!save) return;
            storeLeavingSave(save);
            if (how === "email") emailSent.current = true;
          }}
        />
      )}
    </>
  );
}
