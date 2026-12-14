import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSameOrigin } from "@/lib/request-origin";
import { createIpLimit } from "@/lib/shared-limit";
import { createAdminClient } from "@/lib/supabase/admin";
import { supabaseConfig } from "@/lib/supabase/config";
import { authCookieOptions } from "@/lib/supabase/cookie-options";
import { confirmedUser, sessionState } from "@/lib/supabase/session-state";

// Deleting is rare: 5 tries per 10 minutes per IP is plenty for retries after a failure.
const ipLimit = createIpLimit("account-delete", { windowMs: 10 * 60_000, limit: 5, unidentifiedLimit: 2 });

const NO_STORE = { "Cache-Control": "private, no-store" };

function error(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: NO_STORE });
}

/**
 * Supabase's session cookies (`sb-<ref>-auth-token`, possibly split into `.0`, `.1`…), and the PKCE verifier an
 * unfinished sign-in leaves.
 */
function isAuthCookie(name: string) {
  return /^sb-.+-auth-token(\.\d+|-code-verifier)?$/.test(name);
}

type Cookie = { name: string; value: string; options: Record<string, unknown> };

/**
 * Deletes the signed-in reader's account: the Supabase Auth user, and with it (on delete cascade) every saved
 * person and reading. App Store guideline 5.1.1(v) asks for this inside the app (#215). The session comes from the
 * request's cookies and is checked with Supabase Auth; only then does the secret key delete that one user. The Apple
 * app will need a bearer-token way in as well, since it has no cookies.
 */
export async function DELETE(request: NextRequest): Promise<NextResponse> {
  // The session rides on cookies, so only the site's own pages may ask.
  if (!isSameOrigin(request)) return error("Forbidden", 403);

  const limited = await ipLimit(request);
  if (limited) return limited;

  const admin = createAdminClient();
  if (!supabaseConfig || !admin) return error("Accounts not configured", 503);

  // getUser() may refresh an expired session, which uses up the refresh token: if the account stays, the browser
  // needs the new one, or it would be signed out later.
  let refreshed: Cookie[] = [];
  const supabase = createServerClient(supabaseConfig.url, supabaseConfig.publishableKey, {
    cookieOptions: authCookieOptions(request.nextUrl),
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookies) => {
        refreshed = cookies;
      },
    },
  });
  const kept = (response: NextResponse) => {
    for (const { name, value, options } of refreshed) response.cookies.set(name, value, options);
    return response;
  };

  let userId: string;
  try {
    const { data, error: authError } = await supabase.auth.getUser();
    const state = sessionState({ user: data.user, error: authError });
    const user = confirmedUser(data.user);
    if (state === "unknown") return kept(error("Couldn't check your session", 503));
    if (state === "signedOut" || !user) return kept(error("Not signed in", 401));
    userId = user.id;
  } catch {
    return kept(error("Couldn't check your session", 503));
  }

  try {
    const { error: deleteError } = await admin.auth.admin.deleteUser(userId);
    if (deleteError) throw deleteError;
  } catch (err) {
    console.error("Account deletion failed:", err);
    return kept(error("Couldn't delete the account", 500));
  }

  const response = NextResponse.json({ ok: true }, { headers: NO_STORE });
  // Sign this browser out too; the page also signs out locally before it reloads.
  for (const { name } of request.cookies.getAll()) {
    if (isAuthCookie(name))
      response.cookies.set(name, "", { ...authCookieOptions(request.nextUrl), path: "/", maxAge: 0 });
  }
  return response;
}
