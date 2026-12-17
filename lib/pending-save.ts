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
/**
 * The query parameter that brings the reader back from that sign-in (Google, Apple, the confirmation link) with the
 * stored save's nonce: only that sign-in finishes it, never someone else's later in the same browser.
 */
export const SAVE_PARAM = "finish_save";

const storedSaveSchema = z.object({
  version: z.literal(1),
  nonce: z.string().check(z.minLength(16), z.maxLength(64)),
  storedAt: z.number(),
  calculatedFor: z.string().check(z.maxLength(64)),
  id: z.optional(z.uuid()),
  reading: z.union([solarReturnSnapshotSchema, synastrySnapshotSchema, readingSnapshotSchema]),
});
type StoredSave = z.infer<typeof storedSaveSchema>;

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** The page to come back to from a sign-in that leaves it, carrying the save's nonce. */
export function returnPathWithSave(path: string, nonce: string): string {
  const url = new URL(path, "http://localhost");
  url.searchParams.set(SAVE_PARAM, nonce);
  return `${url.pathname}${url.search}${url.hash}`;
}

/** The address without the save's nonce, once it has been used. */
export function withoutSaveParam(href: string): string {
  const url = new URL(href, "http://localhost");
  url.searchParams.delete(SAVE_PARAM);
  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * The guest is leaving the page to sign in (Google, Apple) or to confirm a new account: keep the save in this browser
 * under `nonce`, which the page they come back to carries (`returnPathWithSave`), so it can finish it
 * (`takeStoredSave`). localStorage, as the confirmation link may open in another tab. One at a time: a later save
 * replaces an earlier one.
 */
export function storeLeavingSave(save: LeavingSave, nonce: string, now = Date.now()) {
  try {
    storage()?.setItem(STORED_SAVE_KEY, JSON.stringify({ version: 1, nonce, storedAt: now, ...save }));
  } catch {
    // Storage full or blocked: the sign-in still goes ahead, and the reader saves again after it.
  }
}

/** The stored save, if it reads as one and hasn't lapsed; anything else is removed. */
function readStoredSave(now: number): StoredSave | null {
  let raw: string | null | undefined;
  try {
    raw = storage()?.getItem(STORED_SAVE_KEY);
  } catch {
    return null;
  }
  if (raw == null) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    parsed = null;
  }
  const result = storedSaveSchema.safeParse(parsed);
  if (result.success && now - result.data.storedAt <= STORED_SAVE_MS && result.data.storedAt <= now) {
    return result.data;
  }
  forgetStoredSave();
  return null;
}

/**
 * The save is finished, or no longer wanted: with `nonce`, only the save stored under it (the window that stored it
 * closed without a sign-in), so it never drops one still waiting for an earlier confirmation link.
 */
export function forgetStoredSave(nonce?: string, now = Date.now()) {
  if (nonce !== undefined && readStoredSave(now)?.nonce !== nonce) return;
  try {
    storage()?.removeItem(STORED_SAVE_KEY);
  } catch {
    // Nothing stored that can be read either.
  }
}

/** Removes a stored save that has lapsed, so a guest's reading doesn't stay in the browser. */
export function dropLapsedSave(now = Date.now()) {
  readStoredSave(now);
}

/**
 * The stored save, taken (removed) for `owner`, who came back signed in carrying `nonce`: its journal row's ID and
 * what to write there. Nothing if there is none under that nonce, it is older than STORED_SAVE_MS, or it doesn't read
 * as a save.
 */
export function takeStoredSave(
  owner: string,
  nonce: string,
  now = Date.now()
): { id: string; reading: SavedSnapshot; calculatedFor: string } | null {
  const stored = readStoredSave(now);
  if (!stored || stored.nonce !== nonce) return null;
  forgetStoredSave();
  const { calculatedFor, reading } = stored;
  const id =
    "kind" in reading
      ? reading.kind === "synastry"
        ? synastryId(owner, reading)
        : solarReturnId(owner, reading)
      : stored.id;
  return id ? { id, reading, calculatedFor } : null;
}
