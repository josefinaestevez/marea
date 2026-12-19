import * as z from "@/lib/zod";
import type { BirthData } from "@/types";

/**
 * A guest's own birth details, kept on their device after the home page's Start (#374), so the home page opens on
 * "Your sky" and each reading opens on their results. Josefina chose the device over the tab (2026-12-19); "Forget
 * my details" on the home page removes them. Nothing goes to the server: the details sit in localStorage, and a
 * cookie that holds no details only tells the server to render "Your sky" rather than the intro.
 */
export const GUEST_SKY_KEY = "phase-guest-sky";
export const HAS_SKY_COOKIE = "phase-has-sky";

const ONE_YEAR = 60 * 60 * 24 * 365;
/** Fired on this page when the details change; the `storage` event covers other tabs. */
const CHANGE_EVENT = "phase-guest-sky-change";

export interface GuestSky {
  birthData: BirthData;
  /** Optional: names "Your sky, Ana" and the readings. */
  name?: string;
}

const guestSkySchema = z.object({
  birthData: z.object({
    birthDate: z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/)),
    birthPlace: z.string().check(z.minLength(1), z.maxLength(300)),
    birthTime: z.optional(z.string().check(z.regex(/^\d{2}:\d{2}$/))),
    lat: z.optional(z.number().check(z.gte(-90), z.lte(90))),
    lon: z.optional(z.number().check(z.gte(-180), z.lte(180))),
  }),
  name: z.optional(z.string().check(z.maxLength(100))),
});

/** The stored details, if there are valid ones: anything else (edited by hand, an older shape) counts as none. */
export function parseGuestSky(raw: string | null): GuestSky | null {
  if (!raw) return null;
  try {
    const parsed = guestSkySchema.safeParse(JSON.parse(raw));
    if (!parsed.success) return null;
    const { birthData, name } = parsed.data;
    return { birthData, ...(name?.trim() ? { name: name.trim() } : {}) };
  } catch {
    return null;
  }
}

/** Whether a `Cookie` header says this device keeps a guest's details. */
export function hasSkyCookie(cookieHeader: string): boolean {
  return cookieHeader.split(";").some((cookie) => cookie.trim().split("=")[0] === HAS_SKY_COOKIE);
}

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    // Storage blocked (some private modes): the details last as long as the page.
    return null;
  }
}

// The last string read and what it parsed to, so useSyncExternalStore gets the same object until it changes.
let cache: { raw: string | null; sky: GuestSky | null } = { raw: null, sky: null };

export function readGuestSky(): GuestSky | null {
  const raw = storage()?.getItem(GUEST_SKY_KEY) ?? null;
  if (raw !== cache.raw) cache = { raw, sky: parseGuestSky(raw) };
  return cache.sky;
}

export function saveGuestSky(sky: GuestSky) {
  const kept: GuestSky = {
    birthData: withoutTimezone(sky.birthData),
    ...(sky.name?.trim() ? { name: sky.name.trim() } : {}),
  };
  storage()?.setItem(GUEST_SKY_KEY, JSON.stringify(kept));
  document.cookie = `${HAS_SKY_COOKIE}=1; Path=/; Max-Age=${ONE_YEAR}; SameSite=Lax`;
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export function forgetGuestSky() {
  storage()?.removeItem(GUEST_SKY_KEY);
  document.cookie = `${HAS_SKY_COOKIE}=; Path=/; Max-Age=0; SameSite=Lax`;
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** For useSyncExternalStore: changes on this page and in other tabs. */
export function subscribeGuestSky(onChange: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === GUEST_SKY_KEY) onChange();
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/** The server resolves the timezone from the place on each request; it isn't the reader's to keep. */
function withoutTimezone({ timezone: _timezone, ...data }: BirthData): BirthData {
  return data;
}
