"use client";

import { useEffect, useRef, useState } from "react";
import { Alert } from "@josefinaestevez/ui";
import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/LanguageProvider";
import { journalCopy } from "@/lib/journal-copy";
import { dropLapsedSky } from "@/lib/guest-sky-handover";
import { SAVE_PARAM, dropLapsedSave, takeStoredSave, withoutSaveParam } from "@/lib/pending-save";
import { upsertReading } from "@/lib/supabase/readings";

/**
 * Finishes a guest's save after a sign-in that left the page (#348): back from Google or Apple, or from a new
 * account's confirmation link, signed in, the reading they pressed Save on is saved to their journal and opened there,
 * as the page they come back to no longer has it. Only when the address carries that save's nonce, so a sign-in by
 * anyone else in the same browser never takes it. A reading already in the journal (the same solar return or
 * comparison) is opened as it is. In the site header, so every page the sign-in can come back to has it.
 */
export default function FinishSaveAfterSignIn({ user }: { user: User | null | undefined }) {
  const { language } = useLanguage();
  const router = useRouter();
  const [outcome, setOutcome] = useState<"full" | "failed">();
  const done = useRef(false);

  useEffect(() => {
    if (done.current || user === undefined) return;
    done.current = true;
    // A guest's sky kept for sign-up (#385) doesn't outstay its hour either; the account page takes it.
    dropLapsedSky();
    const nonce = new URLSearchParams(window.location.search).get(SAVE_PARAM);
    if (!nonce) return dropLapsedSave();
    const clean = withoutSaveParam(`${window.location.pathname}${window.location.search}${window.location.hash}`);
    // Signed out (the sign-in failed): the save stays stored until it lapses.
    const save = user && takeStoredSave(user.id, nonce);
    if (!save) return router.replace(clean, { scroll: false });
    void upsertReading(
      { id: save.id, user_id: user.id, calculated_for: save.calculatedFor, reading: save.reading, profile_id: null },
      { keepExisting: true }
    ).then((result) => {
      if (result === "saved") return router.replace(`/journal/${save.id}`);
      setOutcome(result);
      router.replace(clean, { scroll: false });
    });
  }, [user, router]);

  if (!outcome) return null;
  const copy = journalCopy[language];
  return (
    <Alert appearance="inline" className="mx-auto max-w-2xl px-4 pt-4">
      {outcome === "full" ? copy.afterSignInFull : copy.afterSignInFailed}
    </Alert>
  );
}
