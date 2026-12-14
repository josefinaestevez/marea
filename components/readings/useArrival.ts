"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { Profile } from "@/lib/profiles";
import { GUEST, readRememberedReading, readRememberedScreen, type ReadingScreen } from "@/lib/reading-history";
import { ownDetails } from "@/lib/readings/people";

/** How long the page waits for sign-in and saved people before showing the form without them. */
const PROFILES_WAIT_MS = 5000;
const subscribeNever = () => () => {};

/**
 * Decided once, on arrival: restore what a history entry showed (Back or Forward from another
 * page), open the reader's own results, or show the form. Signed-in readers with saved details skip the form. It waits for sign-in and saved people
 * to decide, at most PROFILES_WAIT_MS; after that the form shows and nothing replaces it
 * automatically.
 */
export function useArrival({
  owner,
  known,
  savedPeople,
  onRestore,
  onRestoreScreen,
}: {
  owner?: string;
  /** Sign-in and saved people are known. */
  known: boolean;
  savedPeople: Profile[];
  /** Called during render with the kept results: set state only. */
  onRestore: (draft: NonNullable<ReturnType<typeof readRememberedReading>>) => void;
  /** Called during render with what this entry showed when last here: set state only. */
  onRestoreScreen: (screen: ReadingScreen) => void;
}) {
  const [waitedTooLong, setWaitedTooLong] = useState(false);
  useEffect(() => {
    if (known) return;
    const timer = setTimeout(() => setWaitedTooLong(true), PROFILES_WAIT_MS);
    return () => clearTimeout(timer);
  }, [known]);

  const [arrival, setArrival] = useState<"pending" | "form" | Profile>("pending");
  const draft = useSyncExternalStore(
    subscribeNever,
    () => (arrival === "pending" && owner ? readRememberedReading(owner) : undefined),
    () => undefined
  );
  const screen = useSyncExternalStore(
    subscribeNever,
    () => (arrival === "pending" && known ? readRememberedScreen(owner ?? GUEST) : undefined),
    () => undefined
  );
  if (arrival === "pending" && (known || waitedTooLong)) {
    if (screen) {
      setArrival("form");
      onRestoreScreen(screen);
    } else if (draft) {
      setArrival("form");
      onRestore(draft);
    } else {
      const opening = known && owner ? ownDetails(savedPeople) : undefined;
      setArrival(opening ?? "form");
    }
  }

  return [arrival, setArrival] as const;
}
