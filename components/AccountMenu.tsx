"use client";

import { Suspense, useEffect, useId, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { accountCopy } from "@/lib/account-copy";
import { authCopy } from "@/lib/auth-copy";
import { journalCopy } from "@/lib/journal-copy";
import { SIGN_IN_PATH } from "@/lib/private-pages";
import { supabaseConfig } from "@/lib/supabase/config";
import SignInDialog from "./account/SignInDialog";
import { signOutAndReload } from "./account/signOut";
import { useLanguage } from "./LanguageProvider";
import { useAuthUser } from "./useAuthUser";

/** "Sign in", or an "Account" menu with the journal, the account page and sign-out. Shown on every page. */
export default function AccountMenu() {
  if (!supabaseConfig) return null;
  // useSearchParams needs a Suspense boundary on statically rendered pages.
  return (
    <Suspense>
      <AccountControl />
    </Suspense>
  );
}

function AccountControl() {
  const { language } = useLanguage();
  const copy = authCopy[language];
  const searchParams = useSearchParams();
  const pathname = usePathname();
  // The sign-in page shows a failed callback in its own form.
  const callbackFailed = searchParams.get("auth_error") === "1" && pathname !== SIGN_IN_PATH;
  const recovering = searchParams.get("recover") === "1";
  const [requestedOpen, setRequestedOpen] = useState(false);
  const user = useAuthUser();

  function closeDialog() {
    setRequestedOpen(false);
    if (callbackFailed || recovering) {
      const url = new URL(window.location.href);
      url.searchParams.delete("auth_error");
      url.searchParams.delete("recover");
      window.history.replaceState(null, "", url);
    }
  }

  return (
    <>
      {user ? (
        <AccountDropdown user={user} />
      ) : (
        <button
          type="button"
          aria-haspopup="dialog"
          disabled={user === undefined}
          onClick={() => setRequestedOpen(true)}
          className={TRIGGER_CLASS}
        >
          {copy.signIn}
        </button>
      )}
      {(requestedOpen || callbackFailed || recovering) && (
        <SignInDialog user={user} callbackFailed={callbackFailed} recovering={recovering} onClose={closeDialog} />
      )}
    </>
  );
}

const TRIGGER_CLASS =
  "min-h-11 cursor-pointer rounded-sm px-2 text-xs uppercase tracking-widest text-text-secondary hover:text-text focus-ring disabled:cursor-default disabled:opacity-0";
const ITEM_CLASS =
  "flex min-h-11 w-full cursor-pointer items-center rounded-lg px-3 py-2 text-left text-sm text-text hover:bg-accent/10 focus-ring";

function AccountDropdown({ user }: { user: User }) {
  const { language } = useLanguage();
  const copy = authCopy[language];
  const menuId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [signOutState, setSignOutState] = useState<"pending" | "failed">();

  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (containerRef.current?.contains(event.target as Node)) return;
      setOpen(false);
      setSignOutState(undefined);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      setSignOutState(undefined);
      triggerRef.current?.focus();
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function signOut() {
    if (signOutState === "pending") return;
    void signOutAndReload({
      onStart: () => setSignOutState("pending"),
      // Clicking the leave dialog closed the menu: open it again to show the failure.
      onFailed: () => {
        setOpen(true);
        setSignOutState("failed");
      },
    });
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => {
          setOpen(!open);
          setSignOutState(undefined);
        }}
        className={`${TRIGGER_CLASS} inline-flex items-center gap-1`}
      >
        {copy.account}
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className={`size-3 stroke-current transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
        >
          <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
        </svg>
      </button>
      {open && (
        <div
          id={menuId}
          className="absolute right-0 top-full z-20 mt-1 w-60 space-y-1 rounded-xl border border-accent/20 bg-surface p-2 text-left shadow-2xl shadow-black/50"
        >
          {user.email && <p className="break-all px-3 py-2 text-xs text-text-secondary">{user.email}</p>}
          <nav aria-label={copy.account} className="space-y-1">
            <Link href="/journal" className={ITEM_CLASS} onClick={() => setOpen(false)}>
              {journalCopy[language].title}
            </Link>
            <Link href="/account" className={ITEM_CLASS} onClick={() => setOpen(false)}>
              {accountCopy[language].title}
            </Link>
          </nav>
          <div className="border-t border-accent/15 pt-1">
            <button type="button" className={ITEM_CLASS} disabled={signOutState === "pending"} onClick={signOut}>
              {copy.signOut}
            </button>
          </div>
          {signOutState === "failed" && (
            <p role="alert" className="px-3 py-1 text-xs text-danger">
              {copy.signOutFailed}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
