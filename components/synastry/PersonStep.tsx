"use client";

import { useEffect, useEffectEvent, useId, useMemo, useRef, useState, type RefObject } from "react";
import { Card, TextField, inputVariants } from "@josefinaestevez/ui";
import BirthForm from "@/components/BirthForm";
import { useLanguage } from "@/components/LanguageProvider";
import type { BirthDateRangeError } from "@/lib/birth-date";
import { isDefaultMeName, profileBirthData, profileLabel, type Profile } from "@/lib/profiles";
import { profilesCopy } from "@/lib/profiles-copy";
import { formatDate, formatTime, parseIsoDate } from "@/lib/readings/format";
import { checkBirthDetails } from "@/lib/readings/requests";
import { synastryCopy } from "@/lib/synastry-copy";
import type { BirthData, BirthPlaceError, TransitInputField } from "@/types";

/** One of the two people compared: their details, and the name the page calls them by. */
export interface SynastryPerson {
  name: string;
  birthData: BirthData;
  /** The saved person these details came from, if any. */
  profileId?: string;
  /** Whether these are the reader's own saved details. */
  isSelf: boolean;
  /**
   * Typed in with a name (not the "Person 2" fallback) and not a saved person's details edited here:
   * saving the comparison adds them to the saved people.
   */
  keepable?: boolean;
  /** A guest's own details from the home page's "Your sky" (#374): they can give their name here (#383). */
  fromSky?: boolean;
  /** For `fromSky`: the name field as typed (the name itself is trimmed, or "Person 1" when empty). */
  typedName?: string;
}

/** Why the server turned a person's details down: the field to fix (none if the check itself failed). */
export interface Rejection {
  field?: TransitInputField;
  birthDateError?: BirthDateRangeError;
  birthPlaceError?: BirthPlaceError;
}

const NEW = "new";

/** Birth details in one line: date, time if known, and place. */
export function detailsLine(data: BirthData, locale: string): string {
  return [
    formatDate(parseIsoDate(data.birthDate), locale),
    data.birthTime && formatTime(data.birthTime, locale),
    data.birthPlace,
  ]
    .filter(Boolean)
    .join(" · ");
}

/**
 * One of the two people. With saved people to pick from, both are open at once (#282): each one's
 * dropdown, and the form for someone else. Guests go one step at a time: a summary line once chosen,
 * or the form while it's the open step.
 */
export default function PersonStep({
  index,
  person,
  other,
  editing,
  rejection,
  headingRef,
  saved,
  peopleLoading,
  onChoose,
  onReady,
  onChange,
  onRename,
}: {
  index: 0 | 1;
  person: SynastryPerson | null;
  other: SynastryPerson | null;
  editing: boolean;
  rejection: Rejection | null;
  headingRef: RefObject<HTMLHeadingElement | null>;
  saved: Profile[];
  peopleLoading: boolean;
  /** Details typed in and checked: the next step, or the comparison once both people are ready. */
  onChoose: (person: SynastryPerson) => void;
  /** With saved people: the person this one is ready to compare as it changes, or null while typing. */
  onReady: (person: SynastryPerson | null) => void;
  onChange: () => void;
  /**
   * A guest's own details (`fromSky`): the name they give, as typed. They can't be called "You" in the reading
   * ("You's Sun"), so they name themselves, as a reader with an account does once (#317), or are "Person 1" (#383).
   */
  onRename?: (name: string) => void;
}) {
  const { language, locale, copy } = useLanguage();
  const t = synastryCopy[language];
  const headingId = useId();
  const nameId = useId();
  const fallback = t.fallbackName(index);
  const picking = saved.length > 0;
  const heading = (
    <h2
      id={headingId}
      ref={headingRef}
      tabIndex={-1}
      className="font-text text-xs font-medium uppercase tracking-widest text-text-muted focus:outline-none"
    >
      {t.person(index)}
    </h2>
  );

  if (!editing && !picking) {
    return (
      <Card role="region" aria-labelledby={headingId} className="p-5 sm:p-6">
        {heading}
        {person?.fromSky ? (
          <div className="mt-3 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-x-4">
              <p className="font-text text-sm text-text-secondary">
                {t.yourDetails}: {detailsLine(person.birthData, locale)}
              </p>
              <button
                type="button"
                aria-label={t.change(t.yourDetails)}
                onClick={onChange}
                className="inline-flex min-h-11 cursor-pointer items-center rounded-sm font-text text-sm text-accent underline-offset-4 hover:underline focus-ring"
              >
                {t.changeLabel}
              </button>
            </div>
            <TextField
              id={nameId}
              label={
                <>
                  {t.yourName} <span className="text-text-muted">{copy.optional}</span>
                </>
              }
              value={person.typedName ?? (person.name === fallback ? "" : person.name)}
              maxLength={80}
              autoComplete="given-name"
              placeholder={fallback}
              onChange={(event) => onRename?.(event.target.value)}
              hint={t.yourNameGuestHint(fallback)}
            />
          </div>
        ) : person ? (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4">
            <div>
              <p className="font-display text-lg text-text">{person.name}</p>
              <p className="font-text text-xs text-text-secondary">{detailsLine(person.birthData, locale)}</p>
            </div>
            <button
              type="button"
              aria-label={t.change(person.name)}
              onClick={onChange}
              className="inline-flex min-h-11 cursor-pointer items-center rounded-sm font-text text-sm text-accent underline-offset-4 hover:underline focus-ring"
            >
              {t.changeLabel}
            </button>
          </div>
        ) : (
          <p className="mt-2 font-text text-sm text-text-muted">{t.upNext}</p>
        )}
      </Card>
    );
  }

  return (
    <Card role="region" aria-labelledby={headingId} className="p-6 sm:p-8">
      <div className="mb-5">{heading}</div>
      <PersonChoice
        index={index}
        person={person}
        other={other}
        rejection={rejection}
        saved={saved}
        loading={peopleLoading}
        onChoose={onChoose}
        onReady={onReady}
      />
    </Card>
  );
}

/**
 * The person a step opens on: the one already chosen, or else, worked out for both steps together so
 * they never start on the same person, the reader (or the first saved) first, and someone else
 * second, other than the reader if possible (or Someone else when no one is left).
 */
export function defaultChoice(index: 0 | 1, person: SynastryPerson | null, saved: Profile[]) {
  if (person) return person.profileId ?? NEW;
  const first = saved.find((p) => p.is_self) ?? saved[0];
  if (index === 0) return first?.id ?? NEW;
  const rest = saved.filter((p) => p !== first);
  return (rest.find((p) => !p.is_self) ?? rest[0])?.id ?? NEW;
}

function PersonChoice({
  index,
  person,
  other,
  rejection,
  saved,
  loading,
  onChoose,
  onReady,
}: {
  index: 0 | 1;
  person: SynastryPerson | null;
  other: SynastryPerson | null;
  rejection: Rejection | null;
  saved: Profile[];
  loading: boolean;
  onChoose: (person: SynastryPerson) => void;
  onReady: (person: SynastryPerson | null) => void;
}) {
  const { language, locale, copy } = useLanguage();
  const t = synastryCopy[language];
  const selectId = useId();
  const picking = saved.length > 0;
  // Undefined until the reader picks: follows the saved people as they load. Turned-down details open
  // in the form, saved or not, so the field to fix shows.
  const [picked, setPicked] = useState<string | undefined>(rejection ? NEW : undefined);
  const choice = picked ?? defaultChoice(index, person, saved);
  // Turned-down saved details, as they were when this opened: once reported as not ready, `person`
  // is gone, but the fix still stays out of the saved people and the note still names them.
  const [rejectedSaved] = useState(rejection && person?.profileId ? person.name : null);
  const profile = saved.find((p) => p.id === choice);
  // With saved people, details typed in for someone else show as a line once used (Change reopens them).
  const [typed, setTyped] = useState(person && !person.profileId && !rejection ? person : null);
  const [retyping, setRetyping] = useState(false);
  // Change on the typed details opens their form: focus goes to its first field.
  const nameInput = useRef<HTMLInputElement>(null);
  const focusName = useRef(false);
  useEffect(() => {
    if (retyping && focusName.current) nameInput.current?.focus();
    focusName.current = false;
  }, [retyping]);
  const showTyped = picking && !profile && typed && !retyping;
  const [name, setName] = useState(person && (rejection || !person.profileId) ? person.name : "");
  // The reader's own details saved without a name are stored as "Me", which the reading would use as a name
  // ("Me's Sun"): they name themselves here, or are "Person 1" like anyone else compared without a name (#317).
  const unnamedSelf = Boolean(profile?.is_self && isDefaultMeName(profile.name));
  const fallback = t.fallbackName(index);
  const [selfName, setSelfName] = useState(
    person?.isSelf && person.profileId && person.name !== fallback && !isDefaultMeName(person.name) ? person.name : ""
  );
  const selfNameId = useId();

  // Who this one is ready to compare as: the saved person picked, or someone else's details once used.
  const savedPerson = useMemo<SynastryPerson | null>(
    () =>
      profile
        ? {
            name: unnamedSelf ? selfName.trim() || fallback : profile.name,
            birthData: profileBirthData(profile),
            profileId: profile.id,
            isSelf: profile.is_self,
          }
        : null,
    [profile, unnamedSelf, selfName, fallback]
  );
  const ready = savedPerson ?? (showTyped ? typed : null);
  const report = useEffectEvent((person: SynastryPerson | null) => {
    if (picking && !loading) onReady(person);
  });
  useEffect(() => report(ready), [ready]);
  const [checking, setChecking] = useState(false);
  const [invalid, setInvalid] = useState<{
    field: TransitInputField;
    birthDateError?: BirthDateRangeError;
    birthPlaceError?: BirthPlaceError;
  } | null>(rejection?.field ? { ...rejection, field: rejection.field } : null);
  const [checkFailed, setCheckFailed] = useState(Boolean(rejection && !rejection.field));

  async function submit(data: BirthData) {
    setChecking(true);
    setCheckFailed(false);
    const check = await checkBirthDetails(data, language);
    setChecking(false);
    if (check.status === "invalid") return setInvalid(check);
    if (check.status === "failed") return setCheckFailed(true);
    // A saved person's turned-down details, fixed here, stay out of the saved people (savedRejected says so).
    const fromSaved = Boolean(rejectedSaved);
    const chosen = {
      name: name.trim() || t.fallbackName(index),
      birthData: data,
      isSelf: false,
      keepable: Boolean(name.trim()) && !fromSaved,
    };
    setTyped(chosen);
    setRetyping(false);
    onChoose(chosen);
  }

  if (loading) {
    return (
      <p role="status" className="text-center text-sm text-text-secondary">
        {profilesCopy[language].loading}
      </p>
    );
  }

  return (
    <div className="space-y-5">
      {saved.length > 0 && (
        <div className="flex flex-col gap-2">
          <label htmlFor={selectId} className="font-text text-sm text-text-secondary">
            {profilesCopy[language].whose}
          </label>
          <div className="relative">
            <select
              id={selectId}
              className={inputVariants({ className: "min-h-11 cursor-pointer appearance-none pr-11" })}
              value={choice}
              onChange={(event) => setPicked(event.target.value)}
            >
              {saved.map((p) => (
                <option key={p.id} value={p.id}>
                  {profileLabel(p, language)}
                </option>
              ))}
              <option value={NEW}>{profilesCopy[language].someoneElse}</option>
            </select>
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="none"
              className="pointer-events-none absolute right-4 top-1/2 size-4 -translate-y-1/2 stroke-current text-text-secondary"
            >
              <path d="m4 6 4 4 4-4" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" />
            </svg>
          </div>
        </div>
      )}

      {rejectedSaved && choice === NEW && (
        <p role="note" className="font-text text-xs leading-relaxed text-text-secondary">
          {t.savedRejected(rejectedSaved)}
        </p>
      )}
      {profile ? (
        <>
          <p className="font-text text-sm text-text-secondary">{detailsLine(profileBirthData(profile), locale)}</p>
          {unnamedSelf && (
            <TextField
              id={selfNameId}
              label={
                <>
                  {t.yourName} <span className="text-text-muted">{copy.optional}</span>
                </>
              }
              value={selfName}
              maxLength={80}
              autoComplete="given-name"
              placeholder={fallback}
              onChange={(event) => setSelfName(event.target.value)}
              hint={t.yourNameHint(fallback)}
            />
          )}
        </>
      ) : showTyped ? (
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <div>
            <p className="font-display text-lg text-text">{typed.name}</p>
            <p className="font-text text-xs text-text-secondary">{detailsLine(typed.birthData, locale)}</p>
          </div>
          <button
            type="button"
            aria-label={t.change(typed.name)}
            onClick={() => {
              focusName.current = true;
              setRetyping(true);
            }}
            className="inline-flex min-h-11 cursor-pointer items-center rounded-sm font-text text-sm text-accent underline-offset-4 hover:underline focus-ring"
          >
            {t.changeLabel}
          </button>
        </div>
      ) : (
        <BirthForm
          initial={typed?.birthData ?? (person && (rejection || !person.profileId) ? person.birthData : undefined)}
          // With saved people, the second set of details ready compares straight away.
          submitLabel={picking && other ? t.compare : t.continue}
          // Both people's forms can be open at once.
          idPrefix={index === 1 ? "second-" : ""}
          onSubmit={(data) => void submit(data)}
          isLoading={checking}
          invalidField={invalid?.field ?? null}
          birthDateError={invalid?.birthDateError}
          birthPlaceError={invalid?.birthPlaceError}
          checkFailed={checkFailed}
          onEdit={(field) => {
            if (invalid?.field === field) setInvalid(null);
            setCheckFailed(false);
          }}
          onInvalid={(field, birthDateError, birthPlaceError) => setInvalid({ field, birthDateError, birthPlaceError })}
          leading={
            <TextField
              ref={nameInput}
              id={index === 1 ? "second-synastry-name" : "synastry-name"}
              label={
                <>
                  {t.name} <span className="text-text-muted">{copy.optional}</span>
                </>
              }
              value={name}
              maxLength={80}
              autoComplete="off"
              placeholder={t.fallbackName(index)}
              onChange={(event) => setName(event.target.value)}
              hint={t.nameHint}
            />
          }
        />
      )}
    </div>
  );
}
