import { profileBirthData, sameBirthDetails, type Profile } from "@/lib/profiles";
import type { BirthData } from "@/types";

/** The form's choice to keep (or update) the birth details being submitted. */
export type KeepChoice = { keep: boolean; isMe?: boolean; name: string };

/** The reader's own saved details, if any. */
export function ownDetails(people: Profile[]): Profile | undefined {
  return people.find((p) => p.is_self);
}

/** "Mine" is only offered until the reader's own details are saved. */
export function offersMine(people: Profile[]): boolean {
  return !ownDetails(people);
}

/**
 * Whether new details in the form are the reader's own: "Mine" by default until their own details
 * are saved; after that, new details are someone else's.
 */
export function choosesMine(canBeMe: boolean, choice: Partial<KeepChoice>, defaultIsMe = true): boolean {
  return canBeMe && (choice.isMe ?? defaultIsMe);
}

/**
 * Starts the form's keep fields over (e.g. when a person is picked): only the name and the opt-in
 * reset; the reader's "Mine" / "Someone else's" choice stays.
 */
export function resetKeepChoice(choice: KeepChoice): KeepChoice {
  return { keep: false, name: "", isMe: choice.isMe };
}

/** The name typed for someone not saved yet, trimmed and capped; none when a saved person is picked. */
export function typedName(picked: Profile | null, typed: string): string | undefined {
  return picked ? undefined : typed.trim().slice(0, 80) || undefined;
}

/**
 * The saved person these details belong to. A typed name must match too: two people can share
 * birth details, and "Someone else…" named "Alex" isn't "me" just because the details are equal.
 */
export function findSavedPerson(people: Profile[], data: BirthData, name?: string): Profile | undefined {
  return people.find(
    (p) => sameBirthDetails(profileBirthData(p), data) && (!name || p.name.trim().toLowerCase() === name.toLowerCase())
  );
}

/**
 * The person a submitted reading is linked to: the picked person if the details are still theirs,
 * otherwise whoever's saved details (and name, if typed) match.
 */
export function matchingPerson(
  people: Profile[],
  data: BirthData,
  picked: Profile | null,
  name?: string
): Profile | undefined {
  return picked && sameBirthDetails(profileBirthData(picked), data) ? picked : findSavedPerson(people, data, name);
}

/**
 * Whose saved details produced the results on screen: the person linked at submit or by a save,
 * otherwise matched against saved people (for a guest who signs in after calculating).
 */
export function linkedPersonId(
  people: Profile[],
  results: {
    resultProfile?: string;
    submittedData: BirthData | null;
    submittedName?: string;
  }
): string | undefined {
  const { resultProfile, submittedData, submittedName } = results;
  return resultProfile ?? (submittedData ? findSavedPerson(people, submittedData, submittedName)?.id : undefined);
}

/**
 * The people of a saved comparison (synastry) to add to the reader's saved people: those typed in
 * with a name (`keepable`), unless someone saved, or added from this page (`added`), already has their
 * details and name. Two with the same name are both returned: the second is then refused as a
 * duplicate, and the reader told.
 */
export function typedInToKeep<P extends { name: string; birthData: BirthData; profileId?: string; keepable?: boolean }>(
  people: readonly P[],
  saved: Profile[],
  added: readonly { name: string; birthData: BirthData }[] = []
): P[] {
  const isSame = (p: P, other: { name: string; birthData: BirthData }) =>
    sameBirthDetails(other.birthData, p.birthData) && other.name.trim().toLowerCase() === p.name.trim().toLowerCase();
  return people.filter(
    (p) =>
      p.keepable &&
      !p.profileId &&
      p.name.trim() &&
      !findSavedPerson(saved, p.birthData, p.name.trim()) &&
      !added.some((other) => isSame(p, other))
  );
}
