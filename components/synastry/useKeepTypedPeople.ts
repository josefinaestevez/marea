"use client";

import { useCallback, useRef, useState } from "react";
import type { SynastryPerson } from "@/components/synastry/PersonStep";
import { profileFields, type Profile } from "@/lib/profiles";
import { typedInToKeep } from "@/lib/readings/people";
import { insertProfile } from "@/lib/supabase/profiles";

export type NotAdded = { name: string; reason: "duplicate" | "full" | "failed" };
/** How adding the people of a saved comparison (its journal row `id`) went: who was added, and who wasn't and why. */
export type KeepOutcome = { id: string; added: string[]; notAdded: NotAdded[] };

/**
 * Adds the people typed in for a comparison to the reader's saved people, once the comparison is
 * saved, so they can be picked next time. Never "me": the page can't tell who typed-in details are.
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
  const running = useRef(false);

  const keep = useCallback(
    async (id: string, people: readonly SynastryPerson[]) => {
      if (!owner || running.current) return;
      const toKeep = typedInToKeep(people, saved);
      if (toKeep.length === 0) return;
      running.current = true;
      const next: KeepOutcome = { id, added: [], notAdded: [] };
      // One at a time: the database caps how many people an account keeps.
      for (const person of toKeep) {
        const fields = profileFields(person.birthData, person.name);
        if (!fields) {
          next.notAdded.push({ name: person.name, reason: "failed" });
          continue;
        }
        const result = await insertProfile(owner, fields, false);
        if (typeof result === "object") next.added.push(fields.name);
        // A second "me" can't happen: they're never added as the reader.
        else next.notAdded.push({ name: person.name, reason: result === "selfExists" ? "failed" : result });
      }
      running.current = false;
      setOutcome(next);
      if (next.added.length > 0) onAdded();
    },
    [owner, saved, onAdded]
  );

  return { outcome, keep };
}
