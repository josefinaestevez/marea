import { hasAuthSessionCookie } from "@/lib/supabase/browser";

/**
 * The home page opens on an intro and one Start button for a guest's first visit on a device, and on the readings
 * after that (#366). A cookie remembers it, so the server renders the right view and nothing flashes. It holds no
 * data: only that the intro was seen.
 */
export const INTRO_SEEN_COOKIE = "phase-intro-seen";

const ONE_YEAR = 60 * 60 * 24 * 365;

/** The address Start links to: the readings without the intro, for a click before the page's script runs and for
 * crawlers, which then find the four reading pages. With the script, Start shows them in place instead. */
export const START_PARAM = "start";

/** Whether a `Cookie` header (or `document.cookie`) says the intro was seen. */
export function introWasSeen(cookieHeader: string): boolean {
  return cookieHeader.split(";").some((cookie) => cookie.trim().split("=")[0] === INTRO_SEEN_COOKIE);
}

/** The `document.cookie` assignment that remembers the intro was seen, for a year. */
export const introSeenCookie = `${INTRO_SEEN_COOKIE}=1; Path=/; Max-Age=${ONE_YEAR}; SameSite=Lax`;

/**
 * Whether the home page opens on its intro, from the request's `Cookie` header: not once the intro was seen, and
 * not for a reader with a session cookie, who has an account and so knows the app. `supabaseUrl` is null without
 * Supabase, where there are no accounts.
 */
export function showsHomeIntro(cookieHeader: string, supabaseUrl: string | null): boolean {
  if (introWasSeen(cookieHeader)) return false;
  return !(supabaseUrl && hasAuthSessionCookie(cookieHeader, supabaseUrl));
}
