"use client";

import { useEffect, useEffectEvent } from "react";
import { pathWithoutLanguage } from "@/lib/localized-href";
import { GUEST, readRememberedScreen, rememberScreen, type ReadingScreen } from "@/lib/reading-history";

export type { ReadingScreen };

/**
 * Gives the form and each person's results their own history entry, so the browser's Back and
 * Forward step between them instead of leaving the page (or showing one person's results on
 * another's entry). Only the entry's opaque key goes into history; what it showed stays in this
 * document's memory (lib/reading-history.ts), which also brings it back after leaving the page.
 */
export function useScreenHistory({
  owner,
  current,
  path,
  onRestore,
}: {
  owner?: string;
  /** What the page shows now; null while it's in between (checking details, waiting to open). */
  current: ReadingScreen | null;
  /** The page's path: a tab switch is a new entry that shows the same thing. */
  path: string;
  /**
   * Back or Forward reached an entry whose screen is known: show it. An entry on this same page
   * whose screen isn't known (added before a reload, or results the reader chose not to keep) shows
   * an empty form, so the press still does something.
   */
  onRestore: (screen: ReadingScreen) => void;
}) {
  const account = owner ?? GUEST;
  useEffect(() => {
    if (current) rememberScreen(account, current);
  }, [account, current, path]);

  const restore = useEffectEvent(() => {
    const screen = readRememberedScreen(account);
    if (screen) onRestore(screen);
    // `path` is still the page shown before this Back or Forward; another page keeps what's shown.
    else if (pathWithoutLanguage(window.location.pathname) === path) {
      onRestore({ kind: "form", fromResults: null });
    }
  });
  useEffect(() => {
    // Next.js has already made the entry current when this runs, so its state is the one reached.
    const onPopState = () => restore();
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  return {
    /** A new entry, at the same address, for the screen about to show. Next.js keeps its own state on it. */
    push() {
      window.history.pushState({}, "");
    },
    /** Back to the entry before, which showed results (Cancel on a form opened from them). */
    back() {
      window.history.back();
    },
  };
}
