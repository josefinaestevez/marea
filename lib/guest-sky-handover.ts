import type { GuestSky } from "@/lib/guest-sky";
import { createHandover } from "@/lib/handover";
import * as z from "@/lib/zod";

/**
 * A guest's sky carried through sign-up (#385). The details live in the tab's memory (`lib/guest-sky.ts`), and
 * creating an account leaves the page (the sign-in page, Google, Apple, a new account's confirmation link), so
 * "Create a free account" on Your sky keeps them in this browser under a nonce that the account page's address carries
 * back. There the add-your-details form opens filled in, and one press saves them. Josefina chose this over memory
 * only for this one step (2026-12-19): it's stored only when that button is pressed, read for at most STORED_SKY_MS,
 * and removed once used or forgotten, or by the first page of the app opened after it lapses (nothing runs to remove it
 * if the site is never opened again). The same hand-over as a guest's Save (`lib/pending-save.ts`, #348), both built on
 * `lib/handover.ts`.
 */

/** Long enough to open a new account's confirmation email, as for a guest's Save. */
export const STORED_SKY_MS = 60 * 60 * 1000;
export const STORED_SKY_KEY = "pendingSky";
/** The query parameter that brings the new account back to the account page with the stored sky's nonce. */
export const SKY_PARAM = "keep_sky";

const sky = createHandover({
  key: STORED_SKY_KEY,
  param: SKY_PARAM,
  ttlMs: STORED_SKY_MS,
  payload: z.object({
    name: z.optional(z.string().check(z.maxLength(200))),
    birthData: z.object({
      birthDate: z.string().check(z.maxLength(10)),
      birthPlace: z.string().check(z.maxLength(500)),
      birthTime: z.optional(z.string().check(z.maxLength(5))),
      lat: z.optional(z.number()),
      lon: z.optional(z.number()),
    }),
  }),
});

/** The page to come back to once the account is made, carrying the sky's nonce. */
export const returnPathWithSky = sky.returnPath;

/** The address without the sky's nonce, once it has been used. */
export const withoutSkyParam = sky.withoutParam;

/**
 * The guest pressed "Create a free account": keep their sky under `nonce`. Storage full or blocked: the sign-up still
 * goes ahead, and they add their details there.
 */
export function storeSkyForSignUp(guest: GuestSky, nonce: string, now = Date.now()) {
  const { birthDate, birthPlace, birthTime, lat, lon } = guest.birthData;
  sky.store(
    { birthData: { birthDate, birthPlace, birthTime, lat, lon }, ...(guest.name ? { name: guest.name } : {}) },
    nonce,
    now
  );
}

/** Removes the stored sky: used, or the guest forgot their details. */
export function forgetStoredSky() {
  sky.forget();
}

/** Removes a stored sky that has lapsed, so a guest's details don't stay in the browser. */
export const dropLapsedSky = sky.dropLapsed;

/**
 * The stored sky for a reader who came back signed in carrying `nonce`, left in place (`takeStoredSky` removes it).
 * Nothing if there is none under that nonce, it is older than STORED_SKY_MS, or it doesn't read as one; another nonce
 * never reads it, so a second account made in the same browser doesn't get it.
 */
export function storedSkyFor(nonce: string, now = Date.now()): GuestSky | null {
  const stored = sky.readFor(nonce, now);
  if (!stored) return null;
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
  const found = storedSkyFor(nonce, now);
  if (found) forgetStoredSky();
  return found;
}
