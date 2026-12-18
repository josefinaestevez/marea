"use client";

import { useCallback } from "react";
import { useToast, type ToastOptions } from "@josefinaestevez/ui";

/** About a second of frames: long enough for a dialog closing after the action, short of one left open. */
const MAX_FRAMES = 60;

function modalOpen() {
  try {
    return document.querySelector("dialog:modal") !== null;
  } catch {
    // A browser without `:modal` (or jsdom): no way to tell, so don't wait.
    return false;
  }
}

/** Runs `show` once no modal dialog is open, checking each frame for up to `MAX_FRAMES`. */
function whenNoModal(show: () => void, frames = MAX_FRAMES) {
  if (frames === 0 || !modalOpen()) show();
  else requestAnimationFrame(() => whenNoModal(show, frames - 1));
}

/**
 * Confirms an action in a toast (#356). An open modal dialog makes the rest of the page, the toast area included,
 * inert, so the toast would be neither seen nor heard: when the action came from a dialog (a delete's confirm, the
 * edit dialog, the leave dialog's Save), the toast waits for it to close.
 */
export function useConfirmation() {
  const { toast } = useToast();
  return useCallback((message: string, options?: ToastOptions) => whenNoModal(() => toast(message, options)), [toast]);
}
