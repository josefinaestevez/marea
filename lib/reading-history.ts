import type { BirthData, TransitResult } from "@/types";
import type { ReturnChoice } from "./readings/solar-return";
import type { ReadingSaveAttempt, ReadingSnapshot } from "./journal";
import type { Profile } from "./profiles";
import { randomUuid } from "./uuid";

export type ReadingDraft = {
  owner: string;
  birthData: BirthData;
  name?: string;
  forSelf: boolean;
  submittedProfile: Profile | null;
  resultProfile?: string;
  /** The solar return's year and place, submitted with the details. */
  returnChoice?: ReturnChoice;
  transits?: {
    result: TransitResult;
    saveAttempt: ReadingSaveAttempt;
    /** Today's saved reading these transits were shown from, if they were. */
    savedToday?: { id: string; reading: ReadingSnapshot };
  };
};

const HISTORY_KEY = "phaseReadingEntry";
const MAX_DRAFTS = 10;
const drafts = new Map<string, ReadingDraft>();

/** The current history entry's key, if it has one. */
export function readingEntryKey(): string | undefined {
  const key: unknown = window.history.state?.[HISTORY_KEY];
  return typeof key === "string" ? key : undefined;
}

let keepingKey: History["replaceState"] | undefined;

/**
 * Next.js rewrites the current entry's state when a navigation commits again (for example once a
 * page's dynamic data arrives), and that write drops keys it doesn't own. Carry this entry's key
 * over such a write while the URL's path stays the same, so Back and Forward still find the reading.
 * Wraps the router's own patched `replaceState`, once.
 */
function keepKeyAcrossRouterWrites() {
  const { history } = window;
  if (keepingKey && history.replaceState === keepingKey) return;
  const replaceState = history.replaceState;
  keepingKey = function (...args: Parameters<History["replaceState"]>) {
    const [data, , url] = args;
    const key = readingEntryKey();
    const routerWrite = typeof data === "object" && data !== null && "__NA" in data && !(HISTORY_KEY in data);
    if (key && routerWrite && samePath(url)) args[0] = { ...data, [HISTORY_KEY]: key };
    return replaceState.apply(history, args);
  };
  history.replaceState = keepingKey;
}

function samePath(url: string | URL | null | undefined) {
  if (!url) return true;
  return new URL(url, window.location.href).pathname === window.location.pathname;
}

/** Mark the current entry without changing its URL or Next.js router state. */
export function markReadingEntry(): string {
  keepKeyAcrossRouterWrites();
  const existing = readingEntryKey();
  if (existing) return existing;
  const key = randomUuid();
  window.history.replaceState({ ...window.history.state, [HISTORY_KEY]: key }, "");
  return key;
}

/** Only the opaque key goes into history. Birth details stay in this document's memory. */
export function rememberReading(key: string, draft: ReadingDraft) {
  drafts.delete(key);
  if (drafts.size >= MAX_DRAFTS) {
    const oldest = drafts.keys().next();
    if (!oldest.done) drafts.delete(oldest.value);
  }
  drafts.set(key, draft);
}

export function readRememberedReading(owner: string) {
  const key = readingEntryKey();
  const draft = key ? drafts.get(key) : undefined;
  return draft?.owner === owner ? draft : undefined;
}

export function forgetReadingEntry(key: string) {
  drafts.delete(key);
}

export function clearRememberedReadings() {
  drafts.clear();
  screens.clear();
}

/** What one history entry of the readings pages showed: the form, or someone's results. */
export type ReadingScreen =
  | {
      kind: "form";
      /** Details as last entered there, if they differ from the picked person's. */
      initial?: BirthData;
      /** The saved person picked in the form, if any. */
      chosen?: string;
      /** The path it was opened from results on, where Cancel returns to them. */
      fromResults: string | null;
    }
  | { kind: "results"; reading: Omit<ReadingDraft, "owner"> };

/** Who a screen belongs to: the account's ID, or this for a guest. */
export const GUEST = "";
const MAX_SCREENS = 50;
const screens = new Map<string, { owner: string; screen: ReadingScreen }>();

/** Remembers what the current entry shows, in this document's memory only (like drafts). */
export function rememberScreen(owner: string, screen: ReadingScreen) {
  const key = markReadingEntry();
  screens.delete(key);
  if (screens.size >= MAX_SCREENS) {
    const oldest = screens.keys().next();
    if (!oldest.done) screens.delete(oldest.value);
  }
  screens.set(key, { owner, screen });
}

/** The reader chose not to keep what this entry showed: Back or Forward to it shows the form instead. */
export function forgetScreen(key: string) {
  screens.delete(key);
}

/** What the current entry showed, if this account (or guest) was the one who saw it. */
export function readRememberedScreen(owner: string): ReadingScreen | undefined {
  const key = readingEntryKey();
  const kept = key ? screens.get(key) : undefined;
  return kept?.owner === owner ? kept.screen : undefined;
}
