"use client";

import { Suspense, useEffect, useId, useRef, useState } from "react";
import { Alert, NavLink } from "@josefinaestevez/ui";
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

/**
 * "Sign in", or an "Account" menu with the journal, the account page and sign-out. Shown on every page; on a phone
 * the signed-in menu is hidden, and its links are in the header's menu instead (`AccountMenuSection`, #332).
 * `user` is `useAuthUser()`'s, from the header.
 */
export default function AccountMenu({ user }: { user: User | null | undefined }) {
  if (!supabaseConfig) return null;
  // useSearchParams needs a Suspense boundary on statically rendered pages.
  return (
    <Suspense>
      <AccountControl user={user} />
    </Suspense>
  );
}

function AccountControl({ user }: { user: User | null | undefined }) {
  const { language } = useLanguage();
  const copy = authCopy[language];
  const searchParams = useSearchParams();
  const pathname = usePathname();
  // The sign-in page shows a failed callback in its own form.
  const callbackFailed = searchParams.get("auth_error") === "1" && pathname !== SIGN_IN_PATH;
  const recovering = searchParams.get("recover") === "1";
  const [requestedOpen, setRequestedOpen] = useState(false);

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

/** Signing out from a menu: `onFailed` runs if the reader is still signed in, after `state` turns "failed". */
function useSignOut(onFailed?: () => void) {
  const [state, setState] = useState<"pending" | "failed">();
  function signOut() {
    if (state === "pending") return;
    void signOutAndReload({
      onStart: () => setState("pending"),
      onFailed: () => {
        onFailed?.();
        setState("failed");
      },
    });
  }
  return { state, setState, signOut };
}

/**
 * The account part of the header's phone menu (#332): the email, then the journal, the account page and Sign out,
 * styled like the menu's links above it. Wider screens use the Account dropdown instead.
 */
export function AccountMenuSection({ user }: { user: User }) {
  const { language } = useLanguage();
  const copy = authCopy[language];
  const pathname = usePathname();
  const sectionRef = useRef<HTMLDivElement>(null);
  // The leave dialog closes the header's menu (focus leaves it): open it again to show the failure.
  const { state, signOut } = useSignOut(() => {
    const header = sectionRef.current?.closest("header");
    header?.querySelector<HTMLButtonElement>('button[aria-controls][aria-expanded="false"]')?.click();
  });
  const itemClass = "w-full";
  return (
    <div ref={sectionRef}>
      {user.email && <p className="break-all py-2 text-sm text-text-secondary">{user.email}</p>}
      <ul aria-label={copy.account}>
        <li>
          <NavLink href="/journal" linkComponent={Link} className={itemClass} active={pathname.startsWith("/journal")}>
            {journalCopy[language].title}
          </NavLink>
        </li>
        <li>
          <NavLink href="/account" linkComponent={Link} className={itemClass} active={pathname === "/account"}>
            {accountCopy[language].title}
          </NavLink>
        </li>
        <li>
          <button
            type="button"
            disabled={state === "pending"}
            onClick={signOut}
            className="inline-flex min-h-11 w-full cursor-pointer items-center rounded-sm font-text text-xs uppercase tracking-widest text-text-muted transition-colors hover:text-text-secondary focus-ring disabled:cursor-default"
          >
            {copy.signOut}
          </button>
        </li>
      </ul>
      {state === "failed" && (
        <Alert appearance="inline" className="py-1 text-xs">
          {copy.signOutFailed}
        </Alert>
      )}
    </div>
  );
}

function AccountDropdown({ user }: { user: User }) {
  const { language } = useLanguage();
  const copy = authCopy[language];
  const menuId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  // Clicking the leave dialog closed the menu: open it again to show the failure.
  const { state: signOutState, setState: setSignOutState, signOut } = useSignOut(() => setOpen(true));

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
  }, [open, setSignOutState]);

  return (
    // Hidden on a phone, where the header's menu has the same links (AccountMenuSection).
    <div ref={containerRef} className="relative hidden sm:block">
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
            <Alert appearance="inline" className="px-3 py-1 text-xs">
              {copy.signOutFailed}
            </Alert>
          )}
        </div>
      )}
    </div>
  );
}
