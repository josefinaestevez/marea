import { SolarReturnIcon, SynastryIcon, TransitsIcon } from "@/components/icons";
import { journalCopy } from "@/lib/journal-copy";
import type { Language } from "@/lib/language";
import { profileLabel, shownStoredName } from "@/lib/profiles";
import { formatReturnDate } from "@/lib/readings/solar-return";
import type { LinkedProfile, ReadingKind } from "@/lib/supabase/readings";

/**
 * How a journal entry is named and shown, shared by the journal and the home page's latest readings (#366). Kept
 * apart from JournalView, so the home page doesn't load the journal's readings.
 */

export function personLabel(profile: LinkedProfile, language: Language) {
  return profile ? profileLabel(profile, language) : undefined;
}

/**
 * A reading's date: a day of transits or a synastry in the reader's time; a solar return on the date at its place.
 * `withTime` adds the time to transits and synastries, for names that must tell two saved the same day apart.
 */
export function entryDate(entry: { calculated_for: string } & ReadingKind, locale: string, withTime = false) {
  return entry.kind === "solar-return"
    ? formatReturnDate(entry.calculated_for, entry.timezone, locale)
    : new Date(entry.calculated_for).toLocaleString(locale, {
        dateStyle: "long",
        timeStyle: withTime ? "short" : undefined,
      });
}

/** What a journal entry is: transits, a solar return's year, or a synastry. */
export function entryKindLabel(entry: ReadingKind, language: Language) {
  if (entry.kind === "solar-return") return journalCopy[language].solarReturn.label(entry.year);
  if (entry.kind === "synastry") return journalCopy[language].synastry.kind;
  return journalCopy[language].transits.label;
}

/** Whom a journal entry is for: its saved person, or a synastry's two people. */
export function entryPeople(entry: { profile: LinkedProfile } & ReadingKind, language: Language) {
  if (entry.kind === "synastry")
    return journalCopy[language].synastry.people(
      shownStoredName(entry.names[0], language),
      shownStoredName(entry.names[1], language)
    );
  return personLabel(entry.profile, language);
}

/**
 * A reading as the journal names it, to open or delete it, the same way for every kind (#330): what it is (with a
 * solar return's year), whom it's for, and its date, with the time for transits and synastries, which can be saved
 * twice a day. Worked out when shown, so readings saved before a kind had a title get it too.
 */
export function readingLabel(
  entry: { calculated_for: string; profile: LinkedProfile } & ReadingKind,
  language: Language,
  locale: string
) {
  return [entryKindLabel(entry, language), entryPeople(entry, language), entryDate(entry, locale, true)]
    .filter(Boolean)
    .join(" · ");
}

/** A journal entry's kind as a small icon, beside its name. */
export function KindIcon({ kind }: { kind: ReadingKind["kind"] }) {
  const Icon = kind === "solar-return" ? SolarReturnIcon : kind === "synastry" ? SynastryIcon : TransitsIcon;
  return <Icon className="mt-0.5 shrink-0 text-accent" />;
}
