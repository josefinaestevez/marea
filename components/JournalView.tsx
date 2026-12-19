"use client";

import { useRef } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import SiteHeader from "@/components/SiteHeader";
import { useAuthUser, useSignInWhenSignedOut } from "@/components/useAuthUser";
import { journalCopy } from "@/lib/journal-copy";
import { supabaseConfig } from "@/lib/supabase/config";
import ReadingList from "@/components/journal/ReadingList";
import SavedReading from "@/components/journal/SavedReading";

/** The journal: the list of saved readings, or one of them (`readingId`). */
export default function JournalView({ readingId }: { readingId?: string }) {
  const { language } = useLanguage();
  const journal = journalCopy[language];
  const user = useAuthUser();
  useSignInWhenSignedOut(user);
  const heading = useRef<HTMLHeadingElement>(null);

  return (
    <div className="flex-1">
      <SiteHeader active={null} />
      <main className="mx-auto max-w-2xl space-y-6 px-4 py-12">
        <h1 ref={heading} tabIndex={-1} className="font-display text-3xl text-text outline-hidden">
          {journal.title}
        </h1>
        {!supabaseConfig && <p className="text-text-secondary">{journal.unavailable}</p>}
        {supabaseConfig && !user && (
          <p role="status" className="text-text-secondary">
            {journal.loading}
          </p>
        )}
        {user &&
          (readingId ? (
            <SavedReading key={`${user.id}:${readingId}`} owner={user.id} id={readingId} heading={heading} />
          ) : (
            <ReadingList key={user.id} owner={user.id} heading={heading} />
          ))}
      </main>
    </div>
  );
}
