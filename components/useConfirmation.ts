"use client";

import { useCallback } from "react";
import { useToast, type ToastOptions } from "@josefinaestevez/ui";

/**
 * Confirms an action in a toast (#356). When the action closes a modal dialog, the toast waits a frame for it to go:
 * an open modal makes the rest of the page, the toast area included, inert, so the toast wouldn't be seen or heard.
 */
export function useConfirmation() {
  const { toast } = useToast();
  return useCallback(
    (message: string, options?: ToastOptions & { afterDialog?: boolean }) => {
      const { afterDialog, ...rest } = options ?? {};
      if (afterDialog) requestAnimationFrame(() => toast(message, rest));
      else toast(message, rest);
    },
    [toast]
  );
}
