import { createHash } from "node:crypto";
import { authCookieOptions } from "@josefinaestevez/auth";
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { requestOrigin as recoveryOrigin } from "@/lib/request-origin";
import { supabaseConfig } from "./config";

export const RECOVERY_PATH = "/auth/recovery";
export const RECOVERY_FORM_HEADER = "X-Marea-Recovery-Form";
const STORAGE_KEY = "marea-recovery-session";
const VERIFIER_KEY = `${STORAGE_KEY}-code-verifier`;
// The name before the rename to Marea (#224). Its cookies last an hour at most, so links and forms from before
// the deploy still work; remove this after 2026-12-28.
const LEGACY_STORAGE_KEY = "phase-recovery-session";
const FORM_LIFETIME = 15 * 60;

function recoveryCookieOptions(url: URL) {
  // Keep the recovery session separate from the site's usual sign-in session.
  return { ...authCookieOptions(url), path: RECOVERY_PATH, httpOnly: true, sameSite: "lax" as const };
}

export function recoveryResponse(status: number) {
  return new NextResponse(null, {
    status,
    headers: { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" },
  });
}

export { isSameOrigin, requestOrigin as recoveryOrigin } from "@/lib/request-origin";

export function createRecoveryClient(request: NextRequest, response: NextResponse) {
  if (!supabaseConfig) return null;
  return createServerClient(supabaseConfig.url, supabaseConfig.publishableKey, {
    cookieOptions: { ...recoveryCookieOptions(recoveryOrigin(request)), name: STORAGE_KEY },
    cookies: {
      getAll: () => withLegacyNamesMoved(request.cookies.getAll()),
      setAll(cookies) {
        // Cookies under the old name are read as the new ones: once the new ones are written, retire the old.
        for (const { name } of request.cookies.getAll()) {
          if (name.startsWith(LEGACY_STORAGE_KEY)) {
            response.cookies.set(name, "", { ...recoveryCookieOptions(recoveryOrigin(request)), maxAge: 0 });
          }
        }
        for (const { name, value, options } of cookies) {
          // SSR defaults to persistent cookies. Limit the verifier to the default
          // email link lifetime, and the exchanged session to the form lifetime.
          const lifetime = name === VERIFIER_KEY ? 60 * 60 : FORM_LIFETIME;
          response.cookies.set(name, value, {
            ...options,
            maxAge: value ? lifetime : 0,
          });
        }
      },
    },
  });
}

/** Cookies set under the name before the rename, read as if under the new one (which wins when both exist). */
function withLegacyNamesMoved(cookies: { name: string; value: string }[]) {
  const current = cookies.filter(({ name }) => !name.startsWith(LEGACY_STORAGE_KEY));
  if (current.some(({ name }) => name.startsWith(STORAGE_KEY))) return current;
  return cookies.map((cookie) =>
    cookie.name.startsWith(LEGACY_STORAGE_KEY)
      ? { ...cookie, name: STORAGE_KEY + cookie.name.slice(LEGACY_STORAGE_KEY.length) }
      : cookie
  );
}

function isSessionCookie(name: string) {
  return [STORAGE_KEY, LEGACY_STORAGE_KEY].some((key) => name === key || name.startsWith(`${key}.`));
}

export function recoveryFormId(cookies: { name: string; value: string }[]) {
  // Bind an open form to the exact recovery session that rendered it. A link
  // opened for another account in a different tab can't retarget the old form.
  // A session under the old name (#224) counts only while none under the new name exists, and keeps its own
  // name, so a form rendered before the rename still matches.
  const present = cookies.filter(({ name, value }) => value && isSessionCookie(name));
  const current = present.filter(({ name }) => !name.startsWith(LEGACY_STORAGE_KEY));
  const sessionCookies = (current.length ? current : present)
    .map(({ name, value }) => `${name}=${value}`).sort();
  return sessionCookies.length
    ? createHash("sha256").update(sessionCookies.join("\n")).digest("hex")
    : undefined;
}

export function clearRecoverySession(request: NextRequest, response: NextResponse) {
  const options = { ...recoveryCookieOptions(recoveryOrigin(request)), maxAge: 0 };
  for (const { name } of [...request.cookies.getAll(), ...response.cookies.getAll()]) {
    if (isSessionCookie(name)) {
      response.cookies.set(name, "", options);
    }
  }
}
