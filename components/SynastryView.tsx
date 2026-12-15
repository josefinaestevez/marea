"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Button } from "@josefinaestevez/ui";
import { ForSelfContext, usePersonLanguage } from "@/components/ForSelf";
import { EditIcon } from "@/components/icons";
import { useLanguage } from "@/components/LanguageProvider";
import LoadingSpinner from "@/components/LoadingSpinner";
import SiteHeader from "@/components/SiteHeader";
import SaveReading from "@/components/SaveReading";
import SaveReadingGuest from "@/components/SaveReadingGuest";
import ReadingAbout from "@/components/readings/ReadingAbout";
import ReadingIntro from "@/components/readings/ReadingIntro";
import RoundButton from "@/components/readings/RoundButton";
import { useReadingRequest } from "@/components/readings/useReadingRequest";
import PersonStep, { detailsLine, type Rejection, type SynastryPerson } from "@/components/synastry/PersonStep";
import SynastryCharts from "@/components/synastry/SynastryCharts";
import { useKeepTypedPeople } from "@/components/synastry/useKeepTypedPeople";
import { useAuthUser } from "@/components/useAuthUser";
import { useProfiles } from "@/components/useProfiles";
import { GLOSSARY } from "@/lib/glossary";
import { createReadingSaveAttempt, synastryId, synastrySnapshot } from "@/lib/journal";
import { isDefaultMeName, profileBirthData, profileFields, type Profile } from "@/lib/profiles";
import { isSynastryReading, isSynastryRejection } from "@/lib/readings/replies";
import { updateProfile } from "@/lib/supabase/profiles";
import { synastryCopy } from "@/lib/synastry-copy";
import type { ChartSettings } from "@/types";
import { ChartSettingsButton, ChartSettingsLine } from "@/components/readings/ChartSettings";
import { useChartSettings } from "@/components/readings/useChartSettings";

type Pair = [SynastryPerson | null, SynastryPerson | null];

/**
 * The Synastry page (#21): pick two people, saved or typed in, then see their charts on one wheel,
 * the aspects between them grouped by theme and each one's planets in the other's houses. Nothing is stored
 * until a signed-in reader saves the comparison, which also adds anyone typed in to their saved people.
 */
export default function SynastryView() {
  const user = useAuthUser();
  const id = user === undefined ? undefined : (user?.id ?? null);
  const [session, setSession] = useState<{ id: string | null | undefined; generation: number }>({ id, generation: 0 });
  if (id !== undefined && id !== session.id) {
    // Signing out or switching account clears both people, so the next person sees none of them;
    // a guest who signs in keeps what they entered.
    const wasSignedIn = typeof session.id === "string";
    setSession({ id, generation: wasSignedIn ? session.generation + 1 : session.generation });
  }
  return (
    <div className="flex-1">
      <SiteHeader active="synastry" />
      <Synastry key={session.generation} owner={user?.id} authKnown={user !== undefined} />
    </div>
  );
}

function Synastry({
  owner,
  authKnown,
}: {
  owner?: string;
  /** Whether it's known who is signed in: until then the saved people can't be offered. */
  authKnown: boolean;
}) {
  const { language } = useLanguage();
  const t = synastryCopy[language];
  const { profiles, reload: reloadProfiles } = useProfiles(owner);
  const saved = useMemo(() => (Array.isArray(profiles) ? profiles : []), [profiles]);
  const [people, setPeople] = useState<Pair>([null, null]);
  // The step being filled in (with saved people, both are open, and this is the one focus goes to);
  // null once both people are chosen and the comparison shows.
  const [editing, setEditing] = useState<0 | 1 | null>(0);
  // Details the comparison turned down, per person, until they are chosen again.
  const [rejections, setRejections] = useState<[Rejection | null, Rejection | null]>([null, null]);
  const [settings] = useChartSettings();
  const headings = [useRef<HTMLHeadingElement>(null), useRef<HTMLHeadingElement>(null)] as const;
  const resultsHeading = useRef<HTMLHeadingElement>(null);
  // Where the results put Save and its note, in the results bar.
  const [saveSlot, setSaveSlot] = useState<HTMLElement | null>(null);
  const [noteSlot, setNoteSlot] = useState<HTMLElement | null>(null);
  // Focus follows the step that opens, or the results, when the reader moves on (not on the first
  // render, nor when a picked person changes under them).
  const [moves, setMoves] = useState(0);
  useEffect(() => {
    if (moves === 0) return;
    // A turned-down birth date: the form focuses that field itself, so the heading doesn't take it.
    if (editing !== null && rejections[editing]?.field === "birthDate") return;
    (editing === null ? resultsHeading : headings[editing]).current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs on each move; the refs are stable
  }, [moves]);
  const move = () => setMoves((n) => n + 1);

  function choose(index: 0 | 1, person: SynastryPerson) {
    move();
    const next: Pair = index === 0 ? [person, people[1]] : [people[0], person];
    setPeople(next);
    setRejections(index === 0 ? [null, rejections[1]] : [rejections[0], null]);
    const missing = next.findIndex((p) => p === null);
    setEditing(missing === -1 ? null : (missing as 0 | 1));
  }

  /** With saved people: who each one is ready to compare as, as the dropdowns change. */
  function ready(index: 0 | 1, person: SynastryPerson | null) {
    setPeople((pair) => (index === 0 ? [person, pair[1]] : [pair[0], person]));
    // Someone picked instead of turned-down details: the rejection no longer applies.
    if (person) setRejections((pair) => (index === 0 ? [null, pair[1]] : [pair[0], null]));
  }

  function change(index: 0 | 1) {
    move();
    setEditing(index);
  }

  function compare() {
    move();
    setEditing(null);
    void nameSelf();
  }

  /**
   * The reader's own details saved without a name ("Me") keep the name given here, so it's asked once (#317). Left
   * empty, the reading says "Person 1" and nothing is saved; a failed save only means it's asked again next time.
   */
  async function nameSelf() {
    if (!owner) return;
    for (const [index, person] of people.entries()) {
      const profile = person?.isSelf ? saved.find((p) => p.id === person.profileId) : undefined;
      if (!person || !profile || !isDefaultMeName(profile.name) || person.name === t.fallbackName(index)) continue;
      const fields = profileFields(profileBirthData(profile), person.name);
      if (fields && (await updateProfile(owner, profile.id, fields)) === "saved") reloadProfiles();
    }
  }

  function swap() {
    move();
    setPeople([people[1], people[0]]);
    setRejections([rejections[1], rejections[0]]);
  }

  const [a, b] = people;
  const comparing = editing === null && a !== null && b !== null;
  return (
    // Names are free text: one long word wraps instead of widening the page on a phone (#253).
    <main className="wrap-anywhere">
      {/* With the comparison shown, the two people move to a results bar, as on the other readings. */}
      {comparing && (
        <SynastryBar people={[a, b]} onChange={change} saveSlotRef={setSaveSlot} noteSlotRef={setNoteSlot} />
      )}
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="mb-8 text-center">
          <h1 className="mb-2 font-display font-light text-3xl text-text">{t.title}</h1>
          {/* With results shown, the intro folds away as on the other readings (#312). */}
          {!comparing && (
            <p className="font-text text-text-secondary">
              {GLOSSARY.synastry[language].definition} {t.intro}
            </p>
          )}
        </div>
        {comparing && (
          <ReadingIntro summary={t.introTitle}>
            <p className="font-text text-sm leading-relaxed text-text-secondary">
              {GLOSSARY.synastry[language].definition} {t.intro}
            </p>
          </ReadingIntro>
        )}

        {!comparing && (
          <div className="space-y-4">
            {([0, 1] as const).map((index) => (
              <PersonStep
                key={index}
                index={index}
                person={people[index]}
                other={people[index === 0 ? 1 : 0]}
                editing={editing === index}
                rejection={rejections[index]}
                headingRef={headings[index]}
                saved={saved}
                // Until both who is signed in and their people are known, so the form isn't swapped for
                // the saved people while the reader types.
                peopleLoading={!authKnown || (Boolean(owner) && profiles === "loading")}
                onChoose={(person) => choose(index, person)}
                onReady={(person) => ready(index, person)}
                onChange={() => change(index)}
              />
            ))}
            {/* The charts' settings, in one line; synastry shows no nodes. */}
            <ChartSettingsLine nodes={false} idPrefix="synastry-form" />
            {/* With saved people, both are picked at once; details typed in compare from their own form. */}
            {saved.length > 0 && a && b && (
              <Button shape="pill" className="w-full" onClick={compare}>
                {t.compare}
              </Button>
            )}
          </div>
        )}
        {/* Stays in view while comparing: Save also adds the people typed in. */}
        <p className="mt-4 text-center font-text text-xs text-text-muted">{t.privacy}</p>
        {!comparing && <ReadingAbout page="synastry" />}

        {comparing && (
          // Worded for the reader when the first person is them.
          <ForSelfContext.Provider value={a.isSelf}>
            <SynastryResults
              a={a}
              b={b}
              owner={owner}
              saved={saved}
              onPeopleAdded={reloadProfiles}
              headingRef={resultsHeading}
              saveSlot={saveSlot}
              noteSlot={noteSlot}
              settings={settings}
              onSwap={swap}
              onRejected={(person, rejection) => {
                const index = person === "a" ? 0 : 1;
                setRejections(index === 0 ? [rejection, rejections[1]] : [rejections[0], rejection]);
                change(index);
              }}
            />
          </ForSelfContext.Provider>
        )}
      </div>
    </main>
  );
}

/** The comparison of the two people, cast when both are chosen and again when either changes. */
function SynastryResults({
  a,
  b,
  owner,
  saved,
  onPeopleAdded,
  headingRef,
  saveSlot,
  noteSlot,
  settings,
  onSwap,
  onRejected,
}: {
  a: SynastryPerson;
  b: SynastryPerson;
  /** The signed-in account, which can save the comparison to its journal. */
  owner?: string;
  /** The reader's saved people, so saving doesn't add someone again. */
  saved: Profile[];
  onPeopleAdded: () => void;
  headingRef: RefObject<HTMLHeadingElement | null>;
  /** Where Save goes in the results bar, and its help or error below. */
  saveSlot: HTMLElement | null;
  noteSlot: HTMLElement | null;
  settings: ChartSettings;
  onSwap: () => void;
  onRejected: (person: "a" | "b", rejection: Rejection) => void;
}) {
  const { language } = usePersonLanguage();
  const t = synastryCopy[language];
  const [castAt, setCastAt] = useState("");
  // Comparisons saved from this page, by journal row, so coming back to one shows it as saved.
  const [savedIds, setSavedIds] = useState<string[]>([]);
  // Language only words the errors, so switching it doesn't cast again.
  const { state, retry } = useReadingRequest(
    "/api/synastry",
    { a: a.birthData, b: b.birthData, language },
    [a, b],
    isSynastryReading,
    {
      rejection: ({ status, body }) => {
        if (status !== 400 || !isSynastryRejection(body)) return undefined;
        const { person, field, birthDateError, birthPlaceError } = body;
        return { rejected: person, rejection: { field, birthDateError, birthPlaceError } };
      },
      // The journal dates a saved comparison by when it was cast.
      onData: () => setCastAt(new Date().toISOString()),
    }
  );

  const reading = typeof state === "object" && !("rejected" in state) ? state : null;
  const snapshot = useMemo(() => reading && synastrySnapshot(reading, [a, b]), [reading, a, b]);
  const names: [string, string] = [a.name, b.name];
  const savedId = owner && snapshot ? synastryId(owner, snapshot) : undefined;
  const saveAttempt = useMemo(() => createReadingSaveAttempt(savedId), [savedId]);
  const people = useKeepTypedPeople({ owner, saved, onAdded: onPeopleAdded });
  const { keep } = people;
  // Comparisons whose typed-in people were added (or tried) from here, so coming back to one doesn't
  // add them again.
  const kept = useRef(new Set<string>());
  const markSaved = useCallback(
    (isSaved: boolean) => {
      if (!savedId) return;
      setSavedIds((ids) =>
        isSaved ? (ids.includes(savedId) ? ids : [...ids, savedId]) : ids.filter((id) => id !== savedId)
      );
      // Saving the comparison keeps the people typed in for it, so they can be picked next time.
      if (isSaved && !kept.current.has(savedId)) {
        kept.current.add(savedId);
        void keep(savedId, [a, b]);
      }
    },
    [savedId, keep, a, b]
  );
  const keepOutcome = people.outcome?.id === savedId ? people.outcome : undefined;
  const notAdded = keepOutcome?.notAdded ?? [];

  return (
    <section aria-labelledby="synastry-results" className="mt-12 space-y-10">
      <div className="text-center">
        <h2
          id="synastry-results"
          ref={headingRef}
          tabIndex={-1}
          className="font-display font-light text-2xl text-text focus:outline-none"
        >
          {t.resultsTitle(a.name, b.name)}
        </h2>
      </div>

      {snapshot &&
        saveSlot &&
        createPortal(
          owner ? (
            <SaveReading
              // Other people, names or order are another comparison: a new row, not an update.
              key={savedId}
              alreadySaved={Boolean(savedId && savedIds.includes(savedId))}
              onSavedChange={markSaved}
              owner={owner}
              calculatedFor={castAt}
              reading={snapshot}
              saveAttempt={saveAttempt}
              noteTarget={noteSlot}
            />
          ) : (
            <SaveReadingGuest kind="synastry" noteTarget={noteSlot} />
          ),
          saveSlot
        )}
      {keepOutcome &&
        noteSlot &&
        createPortal(
          <>
            {keepOutcome.added.length > 0 && (
              <p role="status" className="text-xs text-text-secondary">
                {t.peopleAdded(keepOutcome.added)}
              </p>
            )}
            {notAdded.map(({ name, reason }) => (
              <p key={name} role="alert" className="text-sm text-danger">
                {t.personNotAdded(name, reason)}
              </p>
            ))}
            {notAdded.some(({ reason }) => reason === "failed") && savedId && (
              <Button
                variant="ghost"
                size="sm"
                shape="rounded"
                className="min-h-11"
                onClick={() => {
                  const failed = notAdded.filter(({ reason }) => reason === "failed").map(({ name }) => name);
                  void keep(
                    savedId,
                    [a, b].filter((p) => failed.includes(p.name))
                  );
                }}
              >
                {t.retryAdd}
              </Button>
            )}
          </>,
          noteSlot
        )}

      {state === "loading" && <LoadingSpinner label={t.loading} />}

      {state === "error" && (
        <div className="text-center" role="alert">
          <p className="mb-6 font-text text-sm text-text-secondary">{t.error}</p>
          <Button variant="ghost" shape="pill" onClick={retry}>
            {t.retry}
          </Button>
        </div>
      )}

      {typeof state === "object" && "rejected" in state && (
        <div className="text-center" role="alert">
          <p className="mb-6 font-text text-sm text-text-secondary">
            {t.rejected(state.rejected === "a" ? a.name : b.name)}
          </p>
          <Button variant="ghost" shape="pill" onClick={() => onRejected(state.rejected, state.rejection)}>
            {t.change(state.rejected === "a" ? a.name : b.name)}
          </Button>
        </div>
      )}

      {reading && <SynastryCharts names={names} reading={reading} settings={settings} onSwap={onSwap} />}
    </section>
  );
}

/**
 * The results bar, as on the other readings (components/readings/ResultsBar.tsx): the two people,
 * each with Change (a pencil), and Save (put here by the results) with its help or error on a row below.
 */
function SynastryBar({
  people,
  onChange,
  saveSlotRef,
  noteSlotRef,
}: {
  people: [SynastryPerson, SynastryPerson];
  onChange: (index: 0 | 1) => void;
  saveSlotRef: (node: HTMLElement | null) => void;
  noteSlotRef: (node: HTMLElement | null) => void;
}) {
  const { language, locale } = useLanguage();
  const t = synastryCopy[language];
  return (
    <div className="border-b border-accent/10 bg-surface/60">
      <div className="mx-auto flex max-w-2xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 font-text text-sm text-text-muted">
        <ul aria-label={t.comparing} className="min-w-0 flex-1">
          {([0, 1] as const).map((index) => (
            <li key={index} className="flex flex-wrap items-center gap-x-3">
              <span className="min-w-0 wrap-anywhere">
                <span className="text-text">{people[index].name}</span> · {detailsLine(people[index].birthData, locale)}
              </span>
              <RoundButton
                label={t.change(people[index].name)}
                icon={<EditIcon />}
                tooltipAlign="start"
                onClick={() => onChange(index)}
              />
            </li>
          ))}
        </ul>
        <ChartSettingsButton
          hasHouses={people.some((person) => Boolean(person.birthData.birthTime))}
          nodes={false}
          idPrefix="synastry"
        />
        <div ref={saveSlotRef} className="ml-auto flex shrink-0 items-center gap-x-2 empty:hidden" />
        <div ref={noteSlotRef} className="order-last basis-full space-y-1 empty:hidden" />
      </div>
    </div>
  );
}
