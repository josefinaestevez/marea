"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import type { GuestSky } from "@/lib/guest-sky";
import type { Profile } from "@/lib/profiles";
import { GUEST, readRememberedReading, readRememberedScreen, type ReadingScreen } from "@/lib/reading-history";
import { ownDetails } from "@/lib/readings/people";
import { requestedPerson, withoutPerson } from "@/lib/readings/person-link";

/** How long the page waits for sign-in and saved people before showing the form without them. */
const PROFILES_WAIT_MS = 5000;
const subscribeNever = () => () => {};

/** A guest's own details from the home page (#374), opened like a signed-in reader's own. */
export type GuestArrival = { guest: GuestSky };

/**
 * Decided once, on arrival: restore what a history entry showed (Back or Forward from another
 * page), open a saved person a link asked for (`?person=`, from the account page), open the reader's own results,
 * or show the form. Signed-in readers with saved details skip the form, and so do guests who gave theirs on the home
 * page in this visit. It waits for sign-in and saved people
 * to decide, at most PROFILES_WAIT_MS; after that the form shows and nothing replaces it
 * automatically.
 */
export function useArrival({
  owner,
  known,
  savedPeople,
  guest,
  onRestore,
  onRestoreScreen,
}: {
  owner?: string;
  /** Sign-in and saved people are known. */
  known: boolean;
  savedPeople: Profile[];
  /** A guest's own details from the home page, if they gave them in this visit. */
  guest: GuestSky | null;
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

  const [arrival, setArrival] = useState<"pending" | "form" | Profile | GuestArrival>("pending");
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
  // Read once on arrival, in the browser only (the server renders the form).
  const requested = useSyncExternalStore(
    subscribeNever,
    () => (arrival === "pending" ? requestedPerson(window.location.search) : undefined),
    () => undefined
  );
  const asked = known && owner && requested ? savedPeople.find((p) => p.id === requested) : undefined;
  if (arrival === "pending" && (known || waitedTooLong)) {
    if (asked) {
      // A link to someone's reading opens it, over whatever this page showed last.
      setArrival(asked);
    } else if (screen) {
      setArrival("form");
      onRestoreScreen(screen);
    } else if (draft) {
      setArrival("form");
      onRestore(draft);
    } else {
      const opening = !known ? undefined : owner ? ownDetails(savedPeople) : guest ? { guest } : undefined;
      setArrival(opening ?? "form");
    }
  }

  // Once decided, the link has done its job: drop it from the address, keeping the history entry's state.
  useEffect(() => {
    if (arrival === "pending" || !requestedPerson(window.location.search)) return;
    const { pathname, search, hash } = window.location;
    window.history.replaceState(window.history.state, "", `${pathname}${withoutPerson(search)}${hash}`);
  }, [arrival]);

  return [arrival, setArrival] as const;
}
