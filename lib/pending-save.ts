/**
 * A save a signed-out reader asked for (#320): Save opens the sign-in window, and once they sign in there the page
 * swaps in the real Save, which finishes it. Kept in this document's memory only, and briefly, so a save is never
 * made long after the press or on another reading; a sign-in that leaves the page (Google, Apple, an email link)
 * starts over.
 */
export type PendingSaveKind = "reading" | "solar-return" | "synastry";

/** How long after signing in the save may still be finished. */
export const PENDING_SAVE_MS = 30_000;

let pending: { kind: PendingSaveKind; at: number } | null = null;

/** Remembers that the reader signed in from Save on a `kind` of reading. */
export function requestSaveAfterSignIn(kind: PendingSaveKind, now = Date.now()) {
  pending = { kind, at: now };
}

/** Whether a `kind` of reading has a save to finish; true once only. */
export function takePendingSave(kind: PendingSaveKind, now = Date.now()): boolean {
  if (!pending) return false;
  const due = pending.kind === kind && now - pending.at <= PENDING_SAVE_MS;
  if (due || now - pending.at > PENDING_SAVE_MS) pending = null;
  return due;
}
