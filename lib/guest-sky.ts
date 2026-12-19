import type { BirthData } from "@/types";

/**
 * A guest's own birth details, entered once after the home page's Start (#374), so the home page shows "Your sky"
 * and each reading opens on their results. Josefina chose memory only (2026-12-19): like the readings' drafts
 * (`lib/reading-history.ts`), the details live in this document and nowhere else, not in the URL, a cookie or
 * browser storage, so a reload clears them. "Your sky" invites the guest to create an account to keep them.
 */
export interface GuestSky {
  birthData: BirthData;
  /** Optional: names "Your sky, Ana" and the readings. */
  name?: string;
}

let current: GuestSky | null = null;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

/** For useSyncExternalStore: the same object until the details change. */
export function readGuestSky(): GuestSky | null {
  return current;
}

/** The server always renders without details: they only exist in the browser's memory. */
export function readServerGuestSky(): GuestSky | null {
  return null;
}

export function saveGuestSky(sky: GuestSky) {
  const name = sky.name?.trim();
  current = { birthData: withoutTimezone(sky.birthData), ...(name ? { name } : {}) };
  notify();
}

export function forgetGuestSky() {
  if (!current) return;
  current = null;
  notify();
}

export function subscribeGuestSky(onChange: () => void) {
  listeners.add(onChange);
  return () => {
    listeners.delete(onChange);
  };
}

/** The server resolves the timezone from the place on each request; it isn't the reader's to keep. */
function withoutTimezone({ timezone: _timezone, ...data }: BirthData): BirthData {
  return data;
}

/**
 * Whole days from `today` (the reader's local date) to the next birthday of `birthDate` (YYYY-MM-DD); 0 on the day.
 * A 29 February birthday falls on 1 March in other years.
 */
export function daysToBirthday(birthDate: string, today: Date): number {
  const [, month, day] = birthDate.split("-").map(Number);
  const start = Date.UTC(today.getFullYear(), today.getMonth(), today.getDate());
  const on = (year: number) => {
    const date = new Date(Date.UTC(year, month - 1, day));
    // Date rolls 29 February over to 1 March in years without it.
    return date.getTime();
  };
  let next = on(today.getFullYear());
  if (next < start) next = on(today.getFullYear() + 1);
  return Math.round((next - start) / 86_400_000);
}
