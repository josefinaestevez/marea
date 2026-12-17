"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button, TextField } from "@josefinaestevez/ui";
import { useLanguage } from "@/components/LanguageProvider";
import { appleSignInEnabled } from "@/lib/apple-sign-in";
import { authCopy } from "@/lib/auth-copy";
import { authCallbackUrl, returnPath } from "@/lib/safe-redirect";
import { loadAuthBrowserClient } from "@/lib/supabase/browser";
import { isConfirmed, isEmailNotConfirmed } from "@/lib/supabase/session-state";

// Inlined at build time; on once the Apple provider is set up in Supabase (docs/sign-in-with-apple.md).
const APPLE_SIGN_IN = appleSignInEnabled(process.env.NEXT_PUBLIC_APPLE_SIGN_IN);

export type SignInMode = "signIn" | "signUp" | "recover";

type AuthMessage =
  | "checkEmail"
  | "signInFailed"
  | "emailNotConfirmed"
  | "confirmationResent"
  | "resendFailed"
  | "signUpFailed"
  | "googleFailed"
  | "appleFailed"
  | "callbackFailed"
  | "resetEmail"
  | "resetRequestFailed";

/** The title and introduction of the sign-in form in `mode`, for the window or page that shows it. */
export function signInHeading(copy: (typeof authCopy)["en"], mode: SignInMode) {
  if (mode === "recover") return { title: copy.resetPassword, intro: copy.resetIntro };
  if (mode === "signUp") return { title: copy.signUp, intro: copy.signUpIntro };
  return { title: copy.welcomeBack, intro: copy.signInIntro };
}

/**
 * Google, Apple, email and password, or a password reset: the form of the sign-in window and of the sign-in page.
 * `returnTo` is the page Google, Apple and the sign-up confirmation link come back to through the auth callback (the
 * page the reader is on when left out); `onSignedIn` runs after a password sign-in, and `onLeaving` before the reader
 * leaves for Google or Apple, or once a new account's confirmation email is sent, so the page can keep what it needs
 * for when they come back (#348).
 */
export default function SignInForm({
  mode,
  onModeChange: setMode,
  callbackFailed,
  returnTo,
  onSignedIn,
  onLeaving,
}: {
  mode: SignInMode;
  onModeChange: (mode: SignInMode) => void;
  callbackFailed: boolean;
  returnTo?: string;
  onSignedIn: () => void;
  onLeaving?: (how: "provider" | "email") => void;
}) {
  const { language } = useLanguage();
  const copy = authCopy[language];
  const [message, setMessage] = useState<AuthMessage | null>(callbackFailed ? "callbackFailed" : null);
  const [pending, setPending] = useState(false);
  const [email, setEmail] = useState("");
  const emailRef = useRef<HTMLInputElement>(null);
  // The address a new account's confirmation link went to: the form gives way to a "check your email" panel (#319).
  const [sentTo, setSentTo] = useState<string | null>(null);
  const sentHeading = useRef<HTMLParagraphElement>(null);
  // The address of an account waiting for its email to be confirmed, so the email can be sent again (#189).
  const [unconfirmed, setUnconfirmed] = useState<string | null>(null);
  const focusEmail = useRef(mode === "recover");
  const isRecovery = mode === "recover";

  // The Supabase client downloads once a sign-in form opens (#250), so it's there when the reader submits.
  useEffect(() => {
    void loadAuthBrowserClient();
  }, []);

  // Back from Google or Apple, the browser may restore this page as it was left, waiting on the redirect: let the
  // reader try again.
  useEffect(() => {
    function restored(event: PageTransitionEvent) {
      if (event.persisted) setPending(false);
    }
    window.addEventListener("pageshow", restored);
    return () => window.removeEventListener("pageshow", restored);
  }, []);

  useEffect(() => {
    if (focusEmail.current && emailRef.current) {
      emailRef.current.focus();
      focusEmail.current = false;
    }
  }, [mode, sentTo]);

  // On a phone the panel's top is all that shows: focus it, so it's read out and scrolled to.
  useEffect(() => {
    if (sentTo) sentHeading.current?.focus();
  }, [sentTo]);

  async function submitEmail(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const form = event.currentTarget;
    const data = new FormData(form);
    if (isRecovery) {
      setPending(true);
      setMessage(null);
      try {
        const response = await fetch("/auth/recovery", { method: "POST", body: data });
        setMessage(response.status === 202 ? "resetEmail" : "resetRequestFailed");
      } catch {
        setMessage("resetRequestFailed");
      } finally {
        setPending(false);
      }
      return;
    }

    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    setPending(true);
    setMessage(null);
    setUnconfirmed(null);

    try {
      const client = await loadAuthBrowserClient();
      if (!client) throw new Error("The Supabase client didn't load");
      const { data: result, error } =
        mode === "signUp"
          ? await client.auth.signUp({
              email,
              password,
              options: { emailRedirectTo: callbackUrl(returnTo) },
            })
          : await client.auth.signInWithPassword({ email, password });

      if (error) {
        if (mode === "signIn" && isEmailNotConfirmed(error)) {
          setMessage("emailNotConfirmed");
          setUnconfirmed(email);
        } else {
          setMessage(mode === "signUp" ? "signUpFailed" : "signInFailed");
        }
      } else if (result.session && !isConfirmed(result.user)) {
        // Only if Supabase ever gives an unconfirmed account a session: proxy.ts won't accept it, so don't keep it
        // (#189).
        await client.auth.signOut({ scope: "local" });
        if (mode === "signUp") {
          onLeaving?.("email");
          form.reset();
          setSentTo(email);
        }
        setMessage(mode === "signUp" ? "checkEmail" : "emailNotConfirmed");
        setUnconfirmed(email);
      } else {
        form.reset();
        if (mode === "signUp" && !result.session) {
          onLeaving?.("email");
          setSentTo(email);
          setMessage("checkEmail");
          setUnconfirmed(email);
        }
        if (result.session) onSignedIn();
      }
    } catch {
      setMessage(mode === "signUp" ? "signUpFailed" : "signInFailed");
    } finally {
      setPending(false);
    }
  }

  // Sends the confirmation email again, with a link back to the same page. Supabase answers the same whether or not
  // the address has an unconfirmed account (it sends nothing otherwise), and so does the message.
  async function resendConfirmation() {
    if (!unconfirmed || pending) return;

    setPending(true);
    setMessage(null);
    try {
      const client = await loadAuthBrowserClient();
      if (!client) throw new Error("The Supabase client didn't load");
      const { error } = await client.auth.resend({
        type: "signup",
        email: unconfirmed,
        options: { emailRedirectTo: callbackUrl(returnTo) },
      });
      // The link sent again comes back to this page too: keep what it needs (#348).
      if (!error) onLeaving?.("email");
      setMessage(error ? "resendFailed" : "confirmationResent");
    } catch {
      setMessage("resendFailed");
    } finally {
      setPending(false);
    }
  }

  // Google and Apple both leave the app for the provider and come back through the auth callback (#218).
  async function signInWith(provider: "google" | "apple") {
    if (pending) return;

    setPending(true);
    setMessage(null);
    setUnconfirmed(null);
    try {
      const client = await loadAuthBrowserClient();
      if (!client) throw new Error("The Supabase client didn't load");
      onLeaving?.("provider");
      const { error } = await client.auth.signInWithOAuth({
        provider,
        options: { redirectTo: callbackUrl(returnTo) },
      });
      if (!error) return; // The browser is leaving the app for the provider.
    } catch {
      // Show a localized message instead of a provider error.
    }
    setPending(false);
    setMessage(provider === "apple" ? "appleFailed" : "googleFailed");
  }

  const messageIsStatus = message === "checkEmail" || message === "resetEmail" || message === "confirmationResent";

  if (mode === "signUp" && sentTo) {
    return (
      <div className="space-y-4 text-center">
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          className="mx-auto size-10 stroke-current text-accent"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3.5 6.5 8.5 6.5 8.5-6.5" />
        </svg>
        <p ref={sentHeading} tabIndex={-1} className="font-display text-xl text-text focus:outline-none">
          {copy.checkEmail}
        </p>
        <p
          role={message === "resendFailed" ? "alert" : "status"}
          className={message === "resendFailed" ? "text-sm text-danger" : "text-sm text-text-secondary"}
        >
          {message === "confirmationResent" || message === "resendFailed" ? copy[message] : copy.sentLink(sentTo)}
        </p>
        <p className="text-xs text-text-muted">{copy.alreadyHaveAccount}</p>
        <div>
          <button
            type="button"
            disabled={pending}
            className="mx-auto block min-h-11 cursor-pointer rounded-sm px-2 text-sm text-accent underline underline-offset-4 focus-ring disabled:cursor-default"
            onClick={resendConfirmation}
          >
            {copy.resendConfirmation}
          </button>
          <button
            type="button"
            disabled={pending}
            className="mx-auto block min-h-11 cursor-pointer rounded-sm px-2 text-sm text-accent underline underline-offset-4 focus-ring disabled:cursor-default"
            onClick={() => {
              setEmail(sentTo);
              focusEmail.current = true;
              setSentTo(null);
              setMode("signIn");
              setMessage(null);
              setUnconfirmed(null);
            }}
          >
            {copy.signInInstead}
          </button>
          <button
            type="button"
            disabled={pending}
            className="mx-auto block min-h-11 cursor-pointer rounded-sm px-2 text-sm text-accent underline underline-offset-4 focus-ring disabled:cursor-default"
            onClick={() => {
              setEmail("");
              focusEmail.current = true;
              setSentTo(null);
              setMessage(null);
              setUnconfirmed(null);
            }}
          >
            {copy.useAnotherEmail}
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      {!isRecovery && (
        <>
          <button
            type="button"
            className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-3 rounded-xl border border-accent/20 px-3 text-sm text-text hover:border-accent/60 focus-ring disabled:cursor-default disabled:opacity-50"
            disabled={pending}
            onClick={() => signInWith("google")}
          >
            <GoogleIcon />
            {copy.google}
          </button>
          {/* Apple's button guidelines: white on a dark background, Apple's logo and "Continue with Apple", the same
            size as the other sign-in buttons. */}
          {APPLE_SIGN_IN && (
            <button
              type="button"
              className="flex min-h-11 w-full cursor-pointer items-center justify-center gap-3 rounded-xl bg-white px-3 text-sm font-medium text-black hover:bg-white/90 focus-ring disabled:cursor-default disabled:opacity-50"
              disabled={pending}
              onClick={() => signInWith("apple")}
            >
              <AppleIcon />
              {copy.apple}
            </button>
          )}
          <p className="flex items-center gap-3 text-xs text-text-secondary before:flex-1 before:border-t before:border-accent/20 after:flex-1 after:border-t after:border-accent/20">
            {copy.orEmail}
          </p>
          <div className="grid grid-cols-2 rounded-xl border border-accent/20">
            {(["signUp", "signIn"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={mode === option}
                disabled={pending}
                className="min-h-11 cursor-pointer px-2 py-2 text-xs font-medium uppercase tracking-wide text-text-secondary first:rounded-l-[11px] last:rounded-r-[11px] hover:text-text focus-ring focus-visible:z-10 disabled:cursor-default aria-pressed:bg-accent/15 aria-pressed:text-accent"
                onClick={() => {
                  if (mode === option) return;
                  setMode(option);
                  setMessage(null);
                  setUnconfirmed(null);
                  setSentTo(null);
                  setEmail("");
                }}
              >
                {option === "signUp" ? copy.signUpTab : copy.signIn}
              </button>
            ))}
          </div>
        </>
      )}
      <form
        key={mode}
        method="post"
        onSubmit={submitEmail}
        // The email can only be sent again to the address it was asked for: typing another hides the button.
        onInput={(event) => {
          const field = event.target as HTMLInputElement;
          if (field.name === "email" && unconfirmed && field.value.trim() !== unconfirmed) setUnconfirmed(null);
        }}
        className="space-y-3"
      >
        {/* The labels are hidden (the placeholders repeat them), and so is their required mark. */}
        <p className="text-xs text-text-muted">{copy.allRequired}</p>
        <TextField
          ref={emailRef}
          label={copy.email}
          hideLabel
          name="email"
          type="email"
          placeholder={copy.email}
          autoComplete="email"
          defaultValue={email}
          required
          disabled={pending}
        />
        {!isRecovery && (
          <TextField
            label={copy.password}
            hideLabel
            name="password"
            type="password"
            placeholder={copy.password}
            autoComplete={mode === "signUp" ? "new-password" : "current-password"}
            required
            disabled={pending}
          />
        )}
        <Button className="min-h-11 w-full cursor-pointer" type="submit" isLoading={pending}>
          {mode === "recover" ? copy.sendResetLink : copy[mode]}
        </Button>
        {mode !== "signUp" && (
          <button
            type="button"
            disabled={pending}
            className="mx-auto block min-h-11 cursor-pointer rounded-sm px-2 text-sm text-accent underline underline-offset-4 focus-ring disabled:cursor-default"
            onClick={() => {
              setEmail(emailRef.current?.value ?? "");
              focusEmail.current = true;
              setMode(isRecovery ? "signIn" : "recover");
              setMessage(null);
              setUnconfirmed(null);
            }}
          >
            {isRecovery ? copy.backToSignIn : copy.forgotPassword}
          </button>
        )}
      </form>
      {message && (
        <p
          role={messageIsStatus ? "status" : "alert"}
          className={messageIsStatus ? "text-sm text-accent" : "text-sm text-danger"}
        >
          {copy[message]}
        </p>
      )}
      {unconfirmed && !isRecovery && (
        <button
          type="button"
          disabled={pending}
          className="mx-auto block min-h-11 cursor-pointer rounded-sm px-2 text-sm text-accent underline underline-offset-4 focus-ring disabled:cursor-default"
          onClick={resendConfirmation}
        >
          {copy.resendConfirmation}
        </button>
      )}
    </>
  );
}

/** The auth callback, returning to `returnTo` or the page the reader is on. */
function callbackUrl(returnTo: string | undefined) {
  return authCallbackUrl(window.location.origin, returnTo ?? returnPath(window.location));
}

function GoogleIcon() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" className="shrink-0">
      <path
        d="M15.68 8.18c0-.57-.05-1.11-.14-1.64H8v3.1h4.31a3.68 3.68 0 0 1-1.6 2.42v2h2.59c1.52-1.4 2.4-3.46 2.4-5.88Z"
        fill="#4285F4"
      />
      <path
        d="M8 16c2.16 0 3.97-.72 5.3-1.94l-2.59-2a4.8 4.8 0 0 1-7.15-2.52H.94v2.07A8 8 0 0 0 8 16Z"
        fill="#34A853"
      />
      <path
        d="M3.56 9.54A4.82 4.82 0 0 1 3.3 8c0-.54.09-1.06.26-1.54V4.39H.94A8 8 0 0 0 0 8c0 1.29.31 2.51.94 3.61l2.62-2.07Z"
        fill="#FBBC05"
      />
      <path
        d="M8 3.18c1.22 0 2.3.42 3.16 1.24l2.37-2.37A8 8 0 0 0 .94 4.39L3.56 6.46A4.77 4.77 0 0 1 8 3.18Z"
        fill="#EA4335"
      />
    </svg>
  );
}

function AppleIcon() {
  return (
    <svg aria-hidden="true" width="16" height="16" viewBox="0 0 814 1000" className="shrink-0">
      <path
        d="M788.1 340.9c-5.8 4.5-108.2 62.2-108.2 190.5 0 148.4 130.3 200.9 134.2 202.2-.6 3.2-20.7 71.9-68.7 141.9-42.8 61.6-87.5 123.1-155.5 123.1s-85.5-39.5-164-39.5c-76.5 0-103.7 40.8-165.9 40.8s-105.6-57-155.5-127C46.7 790.7 0 663 0 541.8c0-194.4 126.4-297.5 250.8-297.5 66.1 0 121.2 43.4 162.7 43.4 39.5 0 101.1-46 176.3-46 28.5 0 130.9 2.6 198.3 99.2zm-234-181.5c31.1-36.9 53.1-88.1 53.1-139.3 0-7.1-.6-14.3-1.9-20.1-50.6 1.9-110.8 33.7-147.1 75.8-28.5 32.4-55.1 83.6-55.1 135.5 0 7.8 1.3 15.6 1.9 18.1 3.2.6 8.4 1.3 13.6 1.3 45.4 0 102.5-30.4 135.5-71.3z"
        fill="#000"
      />
    </svg>
  );
}
