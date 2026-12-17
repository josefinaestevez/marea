"use client";

import { useRef, useState, type RefObject } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { useConfirmation } from "@/components/useConfirmation";
import { profilesCopy } from "@/lib/profiles-copy";
import { profileFields, type Profile } from "@/lib/profiles";
import type { DetailsChoice, DetailsSaveStatus } from "@/lib/readings/save";
import { insertProfile, updateProfile } from "@/lib/supabase/profiles";
import type { BirthData } from "@/types";

/** Saves or updates the details shown in the results, at the reader's request. */
export function useDetailsSave({
  owner,
  submission,
  onSaved,
}: {
  owner?: string;
  /** Changes on every submit and reset: a save that finishes later must not touch that page. */
  submission: RefObject<number>;
  /** `current` is false when the page has moved on since the save started. */
  onSaved: (saved: { id: string; added: boolean; current: boolean }) => void;
}) {
  const [status, setStatus] = useState<DetailsSaveStatus>();
  // Saves run one after another: changes to a saved person are kept without asking (#281), so a
  // second save started while one is running waits for it rather than being dropped.
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const { language } = useLanguage();
  const confirm = useConfirmation();

  /** Updates `active`, or adds a new person, after any save still running. True once saved. */
  function save(choice: DetailsChoice, data: BirthData | null, active: Profile | null): Promise<boolean> {
    const run = queue.current.then(() => saveNow(choice, data, active));
    queue.current = run.catch(() => undefined);
    return run;
  }

  async function saveNow(choice: DetailsChoice, data: BirthData | null, active: Profile | null): Promise<boolean> {
    if (!owner || !data) return false;
    const fields = profileFields(data, choice.name);
    if (!fields) {
      setStatus("failed");
      return false;
    }
    const token = submission.current;
    const current = () => submission.current === token;
    setStatus("saving");

    let outcome: Awaited<ReturnType<typeof insertProfile>>;
    if (active) {
      outcome = (await updateProfile(owner, active.id, fields)) === "saved" ? { id: active.id } : "failed";
    } else {
      outcome = await insertProfile(owner, fields, choice.isSelf);
    }
    if (typeof outcome === "string") {
      if (current()) setStatus(outcome);
      return false;
    }
    onSaved({ id: outcome.id, added: !active, current: current() });
    if (current()) {
      setStatus("saved");
      // Confirmed here, once per save, rather than from the status, which outlives it (#356).
      confirm(profilesCopy[language].saved);
    }
    return true;
  }

  return { status, setStatus, save };
}
