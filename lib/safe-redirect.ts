import { safeRedirectPath } from "@josefinaestevez/auth";
import { isPrivatePage, isSignInPath, signInHref } from "@/lib/private-pages";

/** Query parameters that only open the sign-in dialog; returning to them would reopen it. */
const DIALOG_PARAMS = ["auth_error", "recover"];

/**
 * Where the sign-in page sends the reader once signed in: `next` if it is a same-origin path (see
 * the auth package's safeRedirectPath), otherwise home. Never the sign-in page itself, which would loop.
 */
export function signInReturnPath(next: string | null | undefined): string {
  const safe = safeRedirectPath(next ?? null);
  return isSignInPath(safe) ? "/" : safe;
}

/**
 * Where the auth callback sends the reader when signing in failed or was cancelled. A private page, or the
 * sign-in page itself (its header window), goes back to the sign-in page with its return path, which shows the
 * error. Anywhere else goes home, where the sign-in window shows it. `next` must already be safe.
 */
export function authFailurePath(next: string): string {
  const url = new URL(next, "http://localhost");
  const signIn = isSignInPath(next)
    ? url
    : isPrivatePage(url.pathname)
      ? new URL(signInHref(`${url.pathname}${url.search}`), "http://localhost")
      : null;
  if (!signIn) return "/?auth_error=1";
  signIn.searchParams.set("auth_error", "1");
  return `${signIn.pathname}${signIn.search}`;
}

/** The page to come back to after signing in: path and query, without the sign-in dialog's own parameters. */
export function returnPath(location: { pathname: string; search: string }): string {
  const params = new URLSearchParams(location.search);
  for (const name of DIALOG_PARAMS) params.delete(name);
  const search = params.toString();
  return `${location.pathname}${search ? `?${search}` : ""}`;
}

/**
 * Google and Apple `redirectTo` and sign-up `emailRedirectTo`: the auth callback route, carrying
 * the page to return to as `next`. The path goes through safeRedirectPath here and
 * again in the callback, which never trusts the query string.
 */
export function authCallbackUrl(origin: string, returnTo: string | null): string {
  const next = safeRedirectPath(returnTo);
  const url = new URL("/auth/callback", origin);
  if (next !== "/") url.searchParams.set("next", next);
  return url.href;
}
