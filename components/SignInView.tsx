"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import SignInForm, { signInHeading, type SignInMode } from "@/components/account/SignInForm";
import { useLanguage } from "@/components/LanguageProvider";
import SiteHeader from "@/components/SiteHeader";
import { useAuthUser } from "@/components/useAuthUser";
import { authCopy } from "@/lib/auth-copy";
import { signInHref } from "@/lib/private-pages";
import { loadAuthBrowserClient } from "@/lib/supabase/browser";
import { sessionState } from "@/lib/supabase/session-state";

/**
 * The sign-in page: the sign-in window's form on a page of its own. Signing in here, or from the header, takes
 * the reader to `returnTo`. Google, Apple and the sign-up confirmation link come back to this page through the auth callback,
 * which passes a success on to `returnTo` (proxy.ts) and shows a failure here.
 */
export default function SignInView({
  returnTo,
  callbackFailed,
  startSignUp = false,
}: {
  returnTo: string;
  callbackFailed: boolean;
  /** Open on Create an account rather than Sign in. */
  startSignUp?: boolean;
}) {
  const { language } = useLanguage();
  const copy = authCopy[language];
  const router = useRouter();
  const user = useAuthUser();
  const [mode, setMode] = useState<SignInMode>(startSignUp ? "signUp" : "signIn");
  const heading = signInHeading(copy, mode);

  // Move on once the server accepts the session. The session the browser reports first comes from the cookie,
  // unchecked: a revoked one would bounce the reader between the private page and this one.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    loadAuthBrowserClient()
      .then(async (client) => {
        if (!client) throw new Error("The Supabase client didn't load");
        const { data, error } = await client.auth.getUser();
        if (cancelled) return;
        // Refused: forget the session here, so the form shows. Accepted, or Auth can't tell (an outage), on to
        // the page, which copes with an outage itself.
        if (sessionState({ user: data.user, error }) === "signedOut") void client.auth.signOut({ scope: "local" });
        else router.replace(returnTo);
      })
      .catch(() => {
        if (!cancelled) router.replace(returnTo);
      });
    return () => {
      cancelled = true;
    };
  }, [user, router, returnTo]);

  return (
    <div className="flex-1">
      <SiteHeader active={null} />
      <main className="mx-auto max-w-sm space-y-6 px-4 py-12">
        <header className="space-y-2">
          <h1 className="font-display text-3xl text-text">{heading.title}</h1>
          <p className="text-sm text-text-secondary">{heading.intro}</p>
        </header>
        {user === null ? (
          <SignInForm
            mode={mode}
            onModeChange={setMode}
            callbackFailed={callbackFailed}
            returnTo={signInHref(returnTo)}
            onSignedIn={() => {}}
          />
        ) : (
          <p role="status" className="text-sm text-text-secondary">
            {copy.loading}
          </p>
        )}
      </main>
    </div>
  );
}
