"use client";

import { ConfirmDialog as SharedConfirmDialog } from "@josefinaestevez/ui";
import { useLanguage } from "@/components/LanguageProvider";
import { profilesCopy } from "@/lib/profiles-copy";

/**
 * Asks before deleting something: ui's `ConfirmDialog` with this app's Cancel label. It stays open
 * while the delete runs; the parent closes it when the delete ends.
 */
export default function ConfirmDialog({
  title,
  body,
  confirmLabel,
  busy,
  onConfirm,
  onCancel,
}: {
  title: string;
  body: string;
  confirmLabel: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const { language } = useLanguage();

  return (
    <SharedConfirmDialog
      title={title}
      body={body}
      confirmLabel={confirmLabel}
      cancelLabel={profilesCopy[language].cancel}
      busy={busy}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
