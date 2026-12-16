"use client";

import { useRef, useState, type FormEvent } from "react";
import type { User } from "@supabase/supabase-js";
import { Button, TextField } from "@josefinaestevez/ui";
import { useLanguage } from "@/components/LanguageProvider";
import { accountCopy } from "@/lib/account-copy";
import { authCopy } from "@/lib/auth-copy";
import { profilesCopy } from "@/lib/profiles-copy";
import { signInMethods } from "@/lib/sign-in-methods";
import { loadAuthBrowserClient } from "@/lib/supabase/browser";
import { signOutAndReload } from "./signOut";

type PasswordMessage =
  "passwordChanged" | "currentPasswordWrong" | "passwordRejected" | "passwordReauthenticate" | "passwordFailed";

/** The account page's Sign-in section: the email, how the account signs in, a password change, and sign out. */
export default function SignInSettings({ user }: { user: User }) {
  const { language } = useLanguage();
  const copy = accountCopy[language];
  const auth = authCopy[language];
  const methods = signInMethods(user);
  const methodNames = new Intl.ListFormat(language, { type: "disjunction" }).format(
    methods.map((method) => copy.methods[method])
  );
  const [signOutState, setSignOutState] = useState<"pending" | "failed">();

  return (
    <div className="space-y-4">
      <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[max-content_1fr]">
        {user.email && (
          <>
            <dt className="text-text-secondary">{copy.email}</dt>
            <dd className="break-all text-text">{user.email}</dd>
          </>
        )}
        {methods.length > 0 && (
          <>
            <dt className="text-text-secondary">{copy.method}</dt>
            <dd className="text-text">
              {new Intl.ListFormat(language).format(methods.map((method) => copy.methods[method]))}
            </dd>
          </>
        )}
      </dl>
      {!methods.includes("email") && methods.length > 0 && (
        <p className="text-sm text-text-secondary">{copy.noPassword(methodNames)}</p>
      )}
      {/* Change password and Sign out side by side; the password form, once open, takes the whole row. */}
      <div className="flex flex-wrap items-start gap-3">
        {methods.includes("email") && user.email && <ChangePassword email={user.email} />}
        <div className="space-y-2">
          <Button
            variant="ghost"
            isLoading={signOutState === "pending"}
            onClick={() =>
              void signOutAndReload({
                onStart: () => setSignOutState("pending"),
                onFailed: () => setSignOutState("failed"),
              })
            }
          >
            {auth.signOut}
          </Button>
          {signOutState === "failed" && (
            <p role="alert" className="text-sm text-danger">
              {auth.signOutFailed}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

/**
 * "Change password", which opens a form for the current and the new password. The current one is checked first, so
 * an open session alone (a shared computer, say) can't take over the account.
 */
function ChangePassword({ email }: { email: string }) {
  const { language } = useLanguage();
  const copy = accountCopy[language];
  const auth = authCopy[language];
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [mismatch, setMismatch] = useState(false);
  const [message, setMessage] = useState<PasswordMessage>();
  const toggle = useRef<HTMLButtonElement>(null);

  function close(after?: PasswordMessage) {
    setOpen(false);
    setMismatch(false);
    setMessage(after);
    // The form and its buttons go away: back to the button that opened it.
    requestAnimationFrame(() => toggle.current?.focus());
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    const data = new FormData(event.currentTarget);
    const current = data.get("current");
    const password = data.get("password");
    if (typeof current !== "string" || typeof password !== "string" || password !== data.get("confirmation")) {
      setMismatch(true);
      return;
    }
    setMismatch(false);
    setMessage(undefined);
    setPending(true);
    const outcome = await changePassword(email, current, password);
    setPending(false);
    if (outcome === "passwordChanged") close(outcome);
    else setMessage(outcome);
  }

  return (
    <div className={`space-y-3 ${open || message === "passwordChanged" ? "basis-full" : ""}`}>
      {!open && (
        <Button
          ref={toggle}
          variant="ghost"
          aria-expanded={false}
          onClick={() => {
            setMessage(undefined);
            setOpen(true);
          }}
        >
          {copy.changePassword}
        </Button>
      )}
      {open && (
        <form onSubmit={submit} className="max-w-sm space-y-4" aria-label={copy.changePassword}>
          <TextField
            label={copy.currentPassword}
            type="password"
            autoComplete="current-password"
            name="current"
            required
            autoFocus
            disabled={pending}
            error={message === "currentPasswordWrong" ? copy.currentPasswordWrong : undefined}
          />
          <TextField
            label={auth.newPassword}
            type="password"
            autoComplete="new-password"
            name="password"
            required
            disabled={pending}
          />
          <TextField
            label={auth.confirmPassword}
            type="password"
            autoComplete="new-password"
            name="confirmation"
            required
            disabled={pending}
            error={mismatch ? auth.passwordsMismatch : undefined}
          />
          {message && message !== "currentPasswordWrong" && (
            <p role="alert" className="text-sm text-danger">
              {copy[message]}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="submit" isLoading={pending}>
              {auth.savePassword}
            </Button>
            <Button type="button" variant="ghost" disabled={pending} onClick={() => close()}>
              {profilesCopy[language].cancel}
            </Button>
          </div>
        </form>
      )}
      {!open && message === "passwordChanged" && (
        <p role="status" className="text-sm text-text-secondary">
          {copy.passwordChanged}
        </p>
      )}
    </div>
  );
}

/** Checks the current password, then sets the new one for the signed-in account, and says how it went. */
async function changePassword(email: string, current: string, password: string): Promise<PasswordMessage> {
  try {
    const client = await loadAuthBrowserClient();
    if (!client) return "passwordFailed";
    // Signing in again as the same account proves the current password (and refreshes the session).
    const check = await client.auth.signInWithPassword({ email, password: current });
    if (check.error) return check.error.code === "invalid_credentials" ? "currentPasswordWrong" : "passwordFailed";
    const { error } = await client.auth.updateUser({ password });
    if (!error) return "passwordChanged";
    if (error.code === "weak_password" || error.code === "same_password") return "passwordRejected";
    // With Secure password change on, Supabase wants a recent sign-in.
    if (error.code === "reauthentication_needed" || error.code === "reauth_nonce_missing")
      return "passwordReauthenticate";
    return "passwordFailed";
  } catch {
    return "passwordFailed";
  }
}
