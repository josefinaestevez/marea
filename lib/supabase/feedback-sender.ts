import { createServerClient } from "@supabase/ssr";
import type { NextRequest } from "next/server";
import { PROFILES_TABLE } from "@/lib/profiles";
import { isSameOrigin } from "@/lib/request-origin";
import { hasAuthSessionCookie } from "./browser";
import { supabaseConfig } from "./config";
import { authCookieOptions } from "./cookie-options";
import { confirmedUser } from "./session-state";

export type RefreshedCookie = { name: string; value: string; options: Record<string, unknown> };

/** Who sent feedback, from their account: the email Supabase Auth confirmed, and the name on their own chart. */
export type AccountSender = { email: string; name?: string };

/**
 * The signed-in reader sending feedback (#442), or null for a guest. The session comes from the request's cookies
 * and is checked with Supabase Auth, so the address is the account's own, not one typed in the browser. Only the
 * site's own pages count: elsewhere the cookies ride along without the reader asking. Any failure (Supabase down,
 * no own chart) falls back to less: no name, or a guest. `refreshed` holds cookies a refreshed session needs, which
 * the response must set, since getUser() may use up the refresh token.
 */
export async function feedbackSender(
  request: NextRequest
): Promise<{ sender: AccountSender | null; refreshed: RefreshedCookie[] }> {
  let refreshed: RefreshedCookie[] = [];
  if (
    !supabaseConfig ||
    !isSameOrigin(request) ||
    !hasAuthSessionCookie(request.headers.get("cookie") ?? "", supabaseConfig.url)
  ) {
    return { sender: null, refreshed };
  }

  const supabase = createServerClient(supabaseConfig.url, supabaseConfig.publishableKey, {
    cookieOptions: authCookieOptions(request.nextUrl),
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookies) => {
        refreshed = cookies;
      },
    },
  });

  let user: { id: string; email?: string } | null;
  try {
    const { data } = await supabase.auth.getUser();
    user = confirmedUser(data.user);
  } catch {
    return { sender: null, refreshed };
  }
  if (!user?.email) return { sender: null, refreshed };

  try {
    // RLS limits the query to this account's rows.
    const { data: self } = await supabase
      .from(PROFILES_TABLE)
      .select("name")
      .eq("user_id", user.id)
      .eq("is_self", true)
      .maybeSingle();
    const name = typeof self?.name === "string" ? self.name.replace(/[\r\n]+/g, " ").trim() : "";
    if (name) return { sender: { email: user.email, name }, refreshed };
  } catch {
    // No name, then.
  }
  return { sender: { email: user.email }, refreshed };
}
