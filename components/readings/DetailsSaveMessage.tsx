"use client";

import { Alert } from "@josefinaestevez/ui";
import { useLanguage } from "@/components/LanguageProvider";
import { profilesCopy } from "@/lib/profiles-copy";
import type { DetailsSaveStatus } from "@/lib/readings/save";

/** Why "Keep these birth details" didn't save; a save that worked is a toast from `useDetailsSave` (#356). */
export default function DetailsSaveMessage({ status }: { status?: DetailsSaveStatus }) {
  const { language } = useLanguage();
  const copy = profilesCopy[language];
  if (!status || status === "saving" || status === "saved") return null;
  const text = {
    failed: copy.saveFailed,
    duplicate: copy.duplicateName,
    selfExists: copy.selfExists,
    full: copy.peopleFull,
  }[status];
  return (
    <Alert appearance="inline" className="mb-6 justify-center text-center">
      {text}
    </Alert>
  );
}
