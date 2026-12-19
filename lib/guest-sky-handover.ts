import type { GuestSky } from "@/lib/guest-sky";
import * as z from "@/lib/zod";

/**
 * A guest's sky carried through sign-up (#385). The details live in the tab's memory (`lib/guest-sky.ts`), and
 * creating an account leaves the page (the sign-in page, Google, Apple, a new account's confirmation link), so
 * "Create a free account" on Your sky keeps them in this browser under a nonce that the account page's address carries
 * back. There the add-your-details form opens filled in, and one press saves them. Josefina chose this over memory
 * only for this one step (2026-12-19): it's stored only when that button is pressed, read for at most STORED_SKY_MS,
 * and removed once used or forgotten, or by the first page of the app opened after it lapses (nothing runs to remove it
 * if the site is never opened again). The same hand-over as a guest's Save (`lib/pending-save.ts`, #348).
 */

/** Long enough to open a new account's confirmation email, as for a guest's Save. */
export const STORED_SKY_MS = 60 * 60 * 1000;
export const STORED_SKY_KEY = "pendingSky";
/** The query parameter that brings the new account back to the account page with the stored sky's nonce. */
export const SKY_PARAM = "keep_sky";

const storedSkySchema = z.object({
  version: z.literal(1),
  nonce: z.string().check(z.minLength(16), z.maxLength(64)),
  storedAt: z.number(),
  name: z.optional(z.string().check(z.maxLength(200))),
  birthData: z.object({
    birthDate: z.string().check(z.maxLength(10)),
    birthPlace: z.string().check(z.maxLength(500)),
    birthTime: z.optional(z.string().check(z.maxLength(5))),
    lat: z.optional(z.number()),
    lon: z.optional(z.number()),
  }),
});
type StoredSky = z.infer<typeof storedSkySchema>;

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/** The page to come back to once the account is made, carrying the sky's nonce. */
export function returnPathWithSky(path: string, nonce: string): string {
  const url = new URL(path, "http://localhost");
  url.searchParams.set(SKY_PARAM, nonce);
  return `${url.pathname}${url.search}${url.hash}`;
}

/** The address without the sky's nonce, once it has been used. */
export function withoutSkyParam(href: string): string {
  const url = new URL(href, "http://localhost");
  url.searchParams.delete(SKY_PARAM);
  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * The guest pressed "Create a free account": keep their sky under `nonce`. localStorage, as the confirmation link
 * may open in another tab. One at a time: a later one replaces an earlier one.
 */
export function storeSkyForSignUp(sky: GuestSky, nonce: string, now = Date.now()) {
  const { birthDate, birthPlace, birthTime, lat, lon } = sky.birthData;
  const birthData = { birthDate, birthPlace, birthTime, lat, lon };
  try {
    storage()?.setItem(
      STORED_SKY_KEY,
      JSON.stringify({ version: 1, nonce, storedAt: now, birthData, ...(sky.name ? { name: sky.name } : {}) })
    );
  } catch {
    // Storage full or blocked: the sign-up still goes ahead, and they add their details there.
  }
}

/** The stored sky, if it reads as one and hasn't lapsed; anything else is removed. */
function readStoredSky(now: number): StoredSky | null {
  let raw: string | null | undefined;
  try {
    raw = storage()?.getItem(STORED_SKY_KEY);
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
  const result = storedSkySchema.safeParse(parsed);
  if (result.success && result.data.storedAt <= now && now - result.data.storedAt <= STORED_SKY_MS) {
    return result.data;
  }
  forgetStoredSky();
  return null;
}

/** Removes the stored sky: used, or the guest forgot their details. */
export function forgetStoredSky() {
  try {
    storage()?.removeItem(STORED_SKY_KEY);
  } catch {
    // Nothing stored that can be read either.
  }
}

/** Removes a stored sky that has lapsed, so a guest's details don't stay in the browser. */
export function dropLapsedSky(now = Date.now()) {
  readStoredSky(now);
}

/**
 * The stored sky for a reader who came back signed in carrying `nonce`, left in place (`takeStoredSky` removes it).
 * Nothing if there is none under that nonce, it is older than STORED_SKY_MS, or it doesn't read as one; another nonce
 * never reads it, so a second account made in the same browser doesn't get it.
 */
export function storedSkyFor(nonce: string, now = Date.now()): GuestSky | null {
  const stored = readStoredSky(now);
  if (!stored || stored.nonce !== nonce) return null;
  const { birthDate, birthPlace, birthTime, lat, lon } = stored.birthData;
  return {
    birthData: {
      birthDate,
      birthPlace,
      ...(birthTime ? { birthTime } : {}),
      ...(lat != null && lon != null ? { lat, lon } : {}),
    },
    ...(stored.name ? { name: stored.name } : {}),
  };
}

/** The stored sky under `nonce`, taken: read as `storedSkyFor` does, then removed. Another nonce leaves it. */
export function takeStoredSky(nonce: string, now = Date.now()): GuestSky | null {
  const sky = storedSkyFor(nonce, now);
  if (sky) forgetStoredSky();
  return sky;
}
