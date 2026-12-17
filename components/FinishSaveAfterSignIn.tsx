"use client";

import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/LanguageProvider";
import { journalCopy } from "@/lib/journal-copy";
import { hasStoredSave, takeStoredSave } from "@/lib/pending-save";
import { upsertReading } from "@/lib/supabase/readings";

/**
 * Finishes a guest's save after a sign-in that left the page (#348): back from Google or Apple, or from a new
 * account's confirmation link, signed in, the reading they pressed Save on is saved to their journal and opened there,
 * as the page they come back to no longer has it. Only for whoever is signed in when the page loads: a guest who
 * signs in later on it does so in the window, where the page's own Save finishes it (#320). In the site header, so
 * every page the sign-in can come back to has it.
 */
export default function FinishSaveAfterSignIn({ user }: { user: User | null | undefined }) {
  const { language } = useLanguage();
  const router = useRouter();
  const [outcome, setOutcome] = useState<"full" | "failed">();
  const done = useRef(false);

  useEffect(() => {
    if (done.current || user === undefined) return;
    done.current = true;
    // A guest's save stays stored, for when they come back signed in; it lapses after a while.
    if (!user || !hasStoredSave()) return;
    const save = takeStoredSave(user.id);
    if (!save) return;
    void upsertReading({
      id: save.id,
      user_id: user.id,
      calculated_for: save.calculatedFor,
      reading: save.reading,
      profile_id: null,
    }).then((result) => {
      if (result === "saved") router.replace(`/journal/${save.id}`);
      else setOutcome(result);
    });
  }, [user, router]);

  if (!outcome) return null;
  const copy = journalCopy[language];
  return (
    <p role="alert" className="mx-auto max-w-2xl px-4 pt-4 text-sm text-danger">
      {outcome === "full" ? copy.afterSignInFull : copy.afterSignInFailed}
    </p>
  );
}
