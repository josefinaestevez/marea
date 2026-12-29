import { authCookieOptions } from "@josefinaestevez/auth";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseConfig } from "./config";

let clientPromise: Promise<SupabaseClient | null> | undefined;
let loadedClient: SupabaseClient | undefined;
const loadListeners = new Set<(client: SupabaseClient) => void>();

/**
 * The browser's Supabase client, downloaded on first use so guests never load it (#250): a dynamic import, then one
 * client for the page. null when Supabase isn't configured, or when the download failed (offline, a new deploy);
 * the next call tries again.
 */
export function loadAuthBrowserClient(): Promise<SupabaseClient | null> {
  if (!supabaseConfig) return Promise.resolve(null);
  const { url, publishableKey } = supabaseConfig;
  clientPromise ??= import("@supabase/ssr")
    .then(({ createBrowserClient }) => {
      const client = createBrowserClient(url, publishableKey, {
        // Google, Apple and email confirmation all finish in the server callback.
        auth: { detectSessionInUrl: false },
        cookieOptions: authCookieOptions(window.location),
      });
      loadedClient = client;
      for (const listener of loadListeners) {
        try {
          listener(client);
        } catch {
          // One listener's failure mustn't keep the client from the others.
        }
      }
      loadListeners.clear();
      return client;
    })
    .catch(() => {
      clientPromise = undefined;
      return null;
    });
  return clientPromise;
}

/**
 * Calls `listener` with the client once something loads it (now, if it has), without loading it. Returns a function
 * that cancels the wait.
 */
export function whenAuthBrowserClientLoads(listener: (client: SupabaseClient) => void): () => void {
  if (loadedClient) {
    listener(loadedClient);
    return () => {};
  }
  loadListeners.add(listener);
  return () => loadListeners.delete(listener);
}

/**
 * Whether this browser holds a Supabase session cookie (`sb-<project>-auth-token`, or its chunks `.0`, `.1`…), so a
 * visitor without one is a guest without downloading the client. Only a hint: the client still checks the session.
 */
export function hasAuthSessionCookie(cookieHeader: string, supabaseUrl: string): boolean {
  const name = `sb-${new URL(supabaseUrl).hostname.split(".")[0]}-auth-token`;
  return cookieHeader.split(";").some((cookie) => {
    const cookieName = cookie.trim().split("=")[0];
    return cookieName.startsWith(name) && /^(\.\d+)?$/.test(cookieName.slice(name.length));
  });
}
