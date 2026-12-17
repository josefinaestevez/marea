"use client";

import { useRef, useState } from "react";
import { Button, Dialog } from "@josefinaestevez/ui";
import type { User } from "@supabase/supabase-js";
import { useLanguage } from "@/components/LanguageProvider";
import { authCopy } from "@/lib/auth-copy";
import SignInForm, { signInHeading, type SignInMode } from "./SignInForm";
import { signOutAndReload } from "./signOut";

/** The sign-in window: Google, Apple, email and password, or a password reset; signed in, the account. */
export default function SignInDialog({
  user,
  callbackFailed,
  recovering,
  onClose,
  onSignedIn,
  onLeaving,
  returnTo,
}: {
  user: User | null | undefined;
  callbackFailed: boolean;
  recovering: boolean;
  onClose: () => void;
  /** Runs when a sign-in in the window succeeds without leaving the page (email and password), before it closes. */
  onSignedIn?: () => void;
  /** Runs before a sign-in that leaves the page: Google, Apple, or a new account's confirmation email (#348). */
  onLeaving?: (how: "provider" | "email") => void;
  /** The page Google, Apple and a new account's confirmation link come back to: the page it's on when left out. */
  returnTo?: string;
}) {
  // Closes once: a sign-in or sign-out finishing after the reader already closed the window
  // (Escape, backdrop) must not close it a second time.
  const closed = useRef(false);
  const close = () => {
    if (closed.current) return;
    closed.current = true;
    onClose();
  };
  const { language } = useLanguage();
  const copy = authCopy[language];
  const [mode, setMode] = useState<SignInMode>(recovering ? "recover" : "signIn");
  const [pending, setPending] = useState(false);
  const [signOutFailed, setSignOutFailed] = useState(false);

  function signOut() {
    if (pending) return;
    void signOutAndReload({
      onStart: () => {
        setPending(true);
        setSignOutFailed(false);
      },
      onFailed: () => {
        setPending(false);
        setSignOutFailed(true);
      },
    });
  }

  const showForm = user === null || (mode === "recover" && user !== undefined);
  const heading = signInHeading(copy, mode);

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
      title={showForm ? heading.title : copy.account}
      description={showForm ? heading.intro : undefined}
      closeLabel={copy.close}
      className="max-w-sm"
    >
      <div className="space-y-6">
        {user === undefined && (
          <p role="status" className="text-center text-sm text-text-secondary">
            {copy.loading}
          </p>
        )}
        {showForm && (
          <SignInForm
            mode={mode}
            onModeChange={setMode}
            callbackFailed={callbackFailed}
            onLeaving={onLeaving}
            returnTo={returnTo}
            onSignedIn={() => {
              if (!closed.current) onSignedIn?.();
              close();
            }}
          />
        )}
        {user && !showForm && (
          <div className="space-y-3 text-center text-sm">
            <p>{copy.signedIn}</p>
            {user.email && <p className="break-all text-sm text-text-secondary">{user.email}</p>}
            <Button variant="ghost" className="min-h-11 w-full cursor-pointer" isLoading={pending} onClick={signOut}>
              {copy.signOut}
            </Button>
          </div>
        )}
        {/* The form shows a failed callback itself; signed in, it shows here. */}
        {callbackFailed && user && !showForm && (
          <p role="alert" className="text-sm text-danger">
            {copy.callbackFailed}
          </p>
        )}
        {signOutFailed && (
          <p role="alert" className="text-sm text-danger">
            {copy.signOutFailed}
          </p>
        )}
      </div>
    </Dialog>
  );
}
