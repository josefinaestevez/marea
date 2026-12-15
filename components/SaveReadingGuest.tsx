"use client";

import { useId, useState } from "react";
import { createPortal } from "react-dom";
import { SaveIcon } from "@/components/icons";
import { useLanguage } from "@/components/LanguageProvider";
import RoundButton from "@/components/readings/RoundButton";
import SignInDialog from "@/components/account/SignInDialog";
import { useAuthUser } from "@/components/useAuthUser";
import { journalCopy } from "@/lib/journal-copy";
import { requestSaveAfterSignIn } from "@/lib/pending-save";
import { profilesCopy } from "@/lib/profiles-copy";
import { supabaseConfig } from "@/lib/supabase/config";

/**
 * The Save button (the reading, or on Birth chart the birth details) for a reader who isn't signed in,
 * rendered into the results bar: it opens the sign-in window (sign in or create an account) instead
 * of saving. Once signed in, the page swaps it for the real SaveReading, which finishes the save (#320); the birth
 * details button only signs in.
 */
export default function SaveReadingGuest({
  kind = "reading",
  noteTarget,
}: {
  kind?: "reading" | "details" | "solar-return" | "synastry";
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
  if (!supabaseConfig) return null;

  return (
    <>
      <RoundButton
        primary
        label={label}
        icon={<SaveIcon />}
        aria-haspopup="dialog"
        aria-describedby={helpId}
        onClick={() => setOpen(true)}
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
          onClose={() => setOpen(false)}
          onSignedIn={() => {
            if (kind !== "details") requestSaveAfterSignIn(kind);
          }}
        />
      )}
    </>
  );
}
