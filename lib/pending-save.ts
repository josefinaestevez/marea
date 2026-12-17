import {
  readingSnapshotSchema,
  solarReturnId,
  solarReturnSnapshotSchema,
  synastryId,
  synastrySnapshotSchema,
  type SavedSnapshot,
} from "@/lib/journal";
import * as z from "@/lib/zod";

/**
 * A save a signed-out reader asked for (#320): Save opens the sign-in window, and once they sign in there the page
 * swaps in the real Save, which finishes it. Asked for when Save is pressed, so it's there however soon the page
 * learns of the sign-in; dropped if the window closes without one. Kept in this document's memory: a sign-in that
 * leaves the page (Google, Apple, a new account's email link) also stores the reading itself (`storeLeavingSave`, #348).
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
  const due = signedInAt === undefined || now - signedInAt <= PENDING_SAVE_MS;
  // Saved here, the copy kept for a sign-in that left the page (#348) mustn't be saved again on the next one.
  if (due) forgetStoredSave();
  return due;
}

/**
 * What a guest's Save keeps for a sign-in that leaves the page (#348): the snapshot the journal would hold, which has no
 * raw birth details, and when it was calculated for. `id` is a transit reading's row, so a Save on the page it was
 * asked from saves the same row; a solar return's and a comparison's follow the account (solarReturnId, synastryId).
 */
export type LeavingSave = { reading: SavedSnapshot; calculatedFor: string; id?: string };

/** How long a stored save waits for the sign-in: long enough to open a new account's confirmation email. */
export const STORED_SAVE_MS = 60 * 60 * 1000;
export const STORED_SAVE_KEY = "pendingSave";

const storedSaveSchema = z.object({
  version: z.literal(1),
  storedAt: z.number(),
  calculatedFor: z.string().check(z.maxLength(64)),
  id: z.optional(z.uuid()),
  reading: z.union([solarReturnSnapshotSchema, synastrySnapshotSchema, readingSnapshotSchema]),
});

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * The guest is leaving the page to sign in (Google, Apple) or to confirm a new account: keep the save in this browser,
 * so the page they come back to signed in can finish it (`takeStoredSave`). localStorage, as the confirmation link
 * may open in another tab.
 */
export function storeLeavingSave(save: LeavingSave, now = Date.now()) {
  try {
    storage()?.setItem(STORED_SAVE_KEY, JSON.stringify({ version: 1, storedAt: now, ...save }));
  } catch {
    // Storage full or blocked: the sign-in still goes ahead, and the reader saves again after it.
  }
}

/** The save is finished, or no longer wanted (signed in on the page, or the window closed without signing in). */
export function forgetStoredSave() {
  try {
    storage()?.removeItem(STORED_SAVE_KEY);
  } catch {
    // Nothing stored that can be read either.
  }
}

/** Whether a save is waiting in this browser, without taking it: the page waits to learn who is signed in. */
export function hasStoredSave(): boolean {
  try {
    return storage()?.getItem(STORED_SAVE_KEY) != null;
  } catch {
    return false;
  }
}

/**
 * The stored save, taken (removed) for `owner`, who just signed in: its journal row's ID and what to write there.
 * Nothing if there is none, it is older than STORED_SAVE_MS, or it doesn't read as a save.
 */
export function takeStoredSave(
  owner: string,
  now = Date.now()
): { id: string; reading: SavedSnapshot; calculatedFor: string } | null {
  let raw: string | null | undefined;
  try {
    raw = storage()?.getItem(STORED_SAVE_KEY);
  } catch {
    return null;
  }
  if (raw == null) return null;
  forgetStoredSave();
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  const result = storedSaveSchema.safeParse(parsed);
  if (!result.success) return null;
  const { storedAt, calculatedFor, reading } = result.data;
  if (now - storedAt > STORED_SAVE_MS || storedAt > now) return null;
  const id =
    "kind" in reading
      ? reading.kind === "synastry"
        ? synastryId(owner, reading)
        : solarReturnId(owner, reading)
      : result.data.id;
  return id ? { id, reading, calculatedFor } : null;
}
