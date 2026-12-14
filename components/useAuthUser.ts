"use client";

import { useEffect, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { useRouter } from "next/navigation";
import { isSigningOut } from "@/components/account/signOut";
import { signInHref } from "@/lib/private-pages";
import { confirmedUser, sessionState } from "@/lib/supabase/session-state";
import { hasAuthSessionCookie, loadAuthBrowserClient, whenAuthBrowserClientLoads } from "@/lib/supabase/browser";
import { supabaseConfig } from "@/lib/supabase/config";
import { clearRememberedReadings } from "@/lib/reading-history";

/** For presentation only. Supabase authorizes journal queries with RLS. */
export function useAuthUser() {
  const [user, setUser] = useState<User | null | undefined>(supabaseConfig ? undefined : null);
  // Whether a (confirmed) reader was signed in: dropping an unconfirmed session also signs out, and must not clear
  // a guest's readings.
  const signedIn = useRef(false);

  useEffect(() => {
    if (!supabaseConfig) return;
    let stopped = false;
    let subscription: { unsubscribe: () => void } | undefined;

    // Follows the session once the Supabase client is loaded: here for a reader with a session, or by the sign-in
    // form for a guest who opens it.
    const stopWaiting = whenAuthBrowserClientLoads((client) => {
      if (stopped) return;
      ({
        data: { subscription },
      } = client.auth.onAuthStateChange((event, session) => {
        // An account whose email isn't confirmed is shown as signed out, as proxy.ts treats it (#189).
        const sessionUser = confirmedUser(session?.user);
        if (event === "SIGNED_OUT" && signedIn.current) clearRememberedReadings();
        signedIn.current = Boolean(sessionUser);
        setUser(sessionUser);
      }));
    });

    // Without a session cookie the visitor is a guest, and the client isn't downloaded for them (#250). If it fails
    // to download, they're shown as signed out until a retry loads it.
    const { url } = supabaseConfig;
    function loadIfSignedIn() {
      const load = hasAuthSessionCookie(document.cookie, url) ? loadAuthBrowserClient() : Promise.resolve(null);
      void load.then((client) => {
        if (!client && !stopped) setUser(null);
      });
    }
    loadIfSignedIn();

    // Back to this tab, or back online: a session cookie may have appeared (signed in in another tab), or a failed
    // download can be tried again. A tab with the client follows the session itself.
    function recheck() {
      if (document.visibilityState === "visible" && !subscription) loadIfSignedIn();
    }
    document.addEventListener("visibilitychange", recheck);
    window.addEventListener("focus", recheck);
    window.addEventListener("online", recheck);

    return () => {
      stopped = true;
      stopWaiting();
      subscription?.unsubscribe();
      document.removeEventListener("visibilitychange", recheck);
      window.removeEventListener("focus", recheck);
      window.removeEventListener("online", recheck);
    };
  }, []);

  return user;
}

/**
 * On a private page, sends a reader who signs out (in another tab, say) to the sign-in page, returning here.
 * proxy.ts sends visitors who arrive signed out; this covers the rest. Only when Supabase Auth confirms there is
 * no session: a refresh that failed in an outage, or this tab's own sign-out (which loads home), stays put.
 */
export function useSignInWhenSignedOut(user: User | null | undefined) {
  const router = useRouter();
  useEffect(() => {
    if (user !== null || isSigningOut()) return;
    let cancelled = false;
    loadAuthBrowserClient()
      .then(async (client) => {
        if (!client) return;
        const { data, error } = await client.auth.getUser();
        if (cancelled || isSigningOut() || sessionState({ user: data.user, error }) !== "signedOut") return;
        router.replace(signInHref(`${window.location.pathname}${window.location.search}`));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user, router]);
}
