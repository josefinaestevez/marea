"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SynastryPerson } from "@/components/synastry/PersonStep";
import { profileFields, type Profile } from "@/lib/profiles";
import { typedInToKeep } from "@/lib/readings/people";
import { insertProfile } from "@/lib/supabase/profiles";
import type { BirthData } from "@/types";

export type NotAdded = { name: string; reason: "duplicate" | "full" | "failed" };
/** How adding the people of a saved comparison (its journal row `id`) went: who was added, and who wasn't and why. */
export type KeepOutcome = { id: string; added: string[]; notAdded: NotAdded[] };

/**
 * Adds the people typed in for a comparison to the reader's saved people, once the comparison is
 * saved, so they can be picked next time. Never "me": the page can't tell who typed-in details are.
 * Runs one request at a time, in order, so none is dropped and the account's cap is respected.
 */
export function useKeepTypedPeople({
  owner,
  saved,
  onAdded,
}: {
  owner?: string;
  saved: Profile[];
  /** Called once anyone was added, to load the saved people again. */
  onAdded: () => void;
}) {
  const [outcome, setOutcome] = useState<KeepOutcome>();
  const queue = useRef<Promise<void>>(Promise.resolve());
  // Added from this page, so a save before the saved people reload doesn't add them again.
  const added = useRef<{ name: string; birthData: BirthData }[]>([]);
  // Read when a queued run starts, not when it was queued.
  const latest = useRef(saved);
  useEffect(() => {
    latest.current = saved;
  }, [saved]);

  const run = useCallback(
    async (id: string, people: readonly SynastryPerson[]) => {
      if (!owner) return;
      const toKeep = typedInToKeep(people, latest.current, added.current);
      if (toKeep.length === 0) return;
      const next: KeepOutcome = { id, added: [], notAdded: [] };
      for (const person of toKeep) {
        const fields = profileFields(person.birthData, person.name);
        let result: Awaited<ReturnType<typeof insertProfile>> = "failed";
        try {
          if (fields) result = await insertProfile(owner, fields, false);
        } catch {
          result = "failed";
        }
        if (typeof result === "object" && fields) {
          next.added.push(fields.name);
          added.current.push({ name: fields.name, birthData: person.birthData });
        } else {
          // A second "me" can't happen: they're never added as the reader.
          const reason = typeof result === "object" || result === "selfExists" ? "failed" : result;
          next.notAdded.push({ name: person.name, reason });
        }
      }
      // A retry for the same comparison keeps who was added the first time.
      setOutcome((previous) =>
        previous?.id === id ? { id, added: [...previous.added, ...next.added], notAdded: next.notAdded } : next
      );
      if (next.added.length > 0) onAdded();
    },
    [owner, onAdded]
  );

  const keep = useCallback(
    (id: string, people: readonly SynastryPerson[]) => {
      queue.current = queue.current.then(() => run(id, people)).catch(() => undefined);
      return queue.current;
    },
    [run]
  );

  return { outcome, keep };
}
