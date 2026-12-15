/**
 * A save a signed-out reader asked for (#320): Save opens the sign-in window, and once they sign in there the page
 * swaps in the real Save, which finishes it. Asked for when Save is pressed, so it's there however soon the page
 * learns of the sign-in; dropped if the window closes without one. Kept in this document's memory only: a sign-in
 * that leaves the page (Google, Apple, an email link) starts over.
 */

/** How long after signing in the save may still be finished: the real Save mounts right away. */
export const PENDING_SAVE_MS = 10_000;

export type PendingSaveKind = "reading" | "solar-return" | "synastry";

/** `signedInAt` is unset while the sign-in window is still open. */
let pending: { kind: PendingSaveKind; signedInAt?: number } | null = null;

/** The guest pressed Save on a `kind` of reading: the sign-in window opens. */
export function requestSaveAfterSignIn(kind: PendingSaveKind) {
  pending = { kind };
}

/** The sign-in went through: the save is due now, and lapses if no Save takes it soon. */
export function signedInForSave(now = Date.now()) {
  if (pending) pending.signedInAt ??= now;
}

/** The sign-in window closed without a sign-in. */
export function cancelPendingSave() {
  pending = null;
}

/**
 * Whether a `kind` of Save mounting now should finish the asked-for save. The first Save of that kind to mount takes
 * the request whatever it decides (e.g. its reading is already saved), so it never carries over to another reading;
 * one of another kind (a page can hold Saves for several) leaves it, and it lapses soon after signing in.
 */
export function takePendingSave(kind: PendingSaveKind, now = Date.now()): boolean {
  if (!pending || pending.kind !== kind) return false;
  const { signedInAt } = pending;
  pending = null;
  return signedInAt === undefined || now - signedInAt <= PENDING_SAVE_MS;
}
