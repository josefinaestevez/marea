import { hasAuthSessionCookie } from "@/lib/supabase/browser";

/**
 * Whether the home page opens on its intro, from the request's `Cookie` header: on every guest visit (#366, #372),
 * not for a reader with a session cookie, who has an account and so knows the app. `supabaseUrl` is null without
 * Supabase, where there are no accounts. Read on the server, so the first paint is the right view.
 */
export function showsHomeIntro(cookieHeader: string, supabaseUrl: string | null): boolean {
  return !(supabaseUrl && hasAuthSessionCookie(cookieHeader, supabaseUrl));
}
