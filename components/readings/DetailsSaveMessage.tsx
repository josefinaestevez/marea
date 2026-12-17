"use client";

import { useEffect } from "react";
import { Alert } from "@josefinaestevez/ui";
import { useLanguage } from "@/components/LanguageProvider";
import { useConfirmation } from "@/components/useConfirmation";
import { profilesCopy } from "@/lib/profiles-copy";
import type { DetailsSaveStatus } from "@/lib/readings/save";

/** The outcome of "Keep these birth details" ticked in the form: a toast when saved (#356), a line when not. */
export default function DetailsSaveMessage({ status }: { status?: DetailsSaveStatus }) {
  const { language } = useLanguage();
  const copy = profilesCopy[language];
  const confirm = useConfirmation();
  useEffect(() => {
    if (status === "saved") confirm(copy.saved);
  }, [status, confirm, copy.saved]);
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
