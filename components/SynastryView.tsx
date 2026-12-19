"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState, type RefObject } from "react";
import { createPortal } from "react-dom";
import { Alert, Button } from "@josefinaestevez/ui";
import { ForSelfContext, usePersonLanguage } from "@/components/ForSelf";
import { EditIcon } from "@/components/icons";
import { useLanguage } from "@/components/LanguageProvider";
import LoadingSpinner from "@/components/LoadingSpinner";
import SiteHeader from "@/components/SiteHeader";
import SaveReading, { OpenSavedLink } from "@/components/SaveReading";
import SaveReadingGuest from "@/components/SaveReadingGuest";
import FormWithAbout, { FORM_PAGE_WIDTH } from "@/components/readings/FormWithAbout";
import ReadingAbout from "@/components/readings/ReadingAbout";
import ReadingIntro from "@/components/readings/ReadingIntro";
import RoundButton from "@/components/readings/RoundButton";
import { useReadingRequest } from "@/components/readings/useReadingRequest";
import PersonStep, { detailsLine, type Rejection, type SynastryPerson } from "@/components/synastry/PersonStep";
import SynastryCharts from "@/components/synastry/SynastryCharts";
import JumpTo, { type JumpTarget } from "@/components/readings/JumpTo";
import { useKeepTypedPeople } from "@/components/synastry/useKeepTypedPeople";
import { useAuthUser } from "@/components/useAuthUser";
import { readGuestSky, saveGuestSky } from "@/lib/guest-sky";
import { useConfirmation } from "@/components/useConfirmation";
import { useProfiles } from "@/components/useProfiles";
import { GLOSSARY } from "@/lib/glossary";
import { createReadingSaveAttempt, synastryId, synastrySnapshot } from "@/lib/journal";
import { journalCopy } from "@/lib/journal-copy";
import { isDefaultMeName, profileBirthData, profileFields, type Profile } from "@/lib/profiles";
import { profilesCopy } from "@/lib/profiles-copy";
import { isSynastryReading, isSynastryRejection } from "@/lib/readings/replies";
import { updateProfile } from "@/lib/supabase/profiles";
import { synastryCopy } from "@/lib/synastry-copy";
import type { ChartSettings } from "@/types";
import { ChartSettingsLine, ChartSettingsSummary } from "@/components/readings/ChartSettings";
import { useChartSettings } from "@/components/readings/useChartSettings";

type Pair = [SynastryPerson | null, SynastryPerson | null];

/** The jump-to bar's sections (#313), as SynastryCharts names them; key contacts only show when there are some. */
const SYNASTRY_TARGETS: JumpTarget[] = [
  { id: "synastry-key-contacts", section: "keyContacts" },
  { id: "synastry-wheel", section: "wheel" },
  { id: "synastry-balance", section: "balance" },
  { id: "synastry-themes", section: "themes" },
  { id: "synastry-houses", section: "houses" },
  { id: "synastry-composite", section: "composite" },
];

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
  // A guest who gave their details on the home page in this visit (#374) starts as the first person. Only in memory,
  // so never on a fresh load, where the server's render (no details) is what hydrates.
  const [people, setPeople] = useState<Pair>(() => {
    const sky = owner ? null : readGuestSky();
    return [
      sky ? { name: sky.name ?? t.fallbackName(0), birthData: sky.birthData, isSelf: false, fromSky: true } : null,
      null,
    ];
  });
  // The step being filled in (with saved people, both are open, and this is the one focus goes to);
  // null once both people are chosen and the comparison shows.
  const [editing, setEditing] = useState<0 | 1 | null>(() => (people[0] ? 1 : 0));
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

  /** A guest names their own details (#383): the reading and, for the rest of the visit, their sky. */
  function rename(name: string) {
    const trimmed = name.trim();
    const named = (person: SynastryPerson | null, index: 0 | 1) =>
      person?.fromSky ? { ...person, name: trimmed || t.fallbackName(index), typedName: name } : person;
    setPeople(([first, second]) => [named(first, 0), named(second, 1)]);
    const sky = readGuestSky();
    if (sky) saveGuestSky({ ...sky, name: trimmed });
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
  const heading = (
    <div className="mb-8">
      <h1 className={`${comparing ? "mb-1" : "mb-2"} font-display font-light text-3xl text-text`}>{t.title}</h1>
      {/* With results shown, the intro folds away as on the other readings (#312), right under the title (#340). */}
      {comparing ? (
        <ReadingIntro summary={t.introTitle}>
          <p className="font-text text-sm leading-relaxed text-text-secondary">
            {GLOSSARY.synastry[language].definition} {t.intro}
          </p>
        </ReadingIntro>
      ) : (
        <p className="font-text text-text-secondary">
          {GLOSSARY.synastry[language].definition} {t.intro}
        </p>
      )}
    </div>
  );
  // Stays in view while comparing: Save also adds the people typed in.
  const privacy = <p className="mt-4 text-center font-text text-xs text-text-muted">{t.privacy}</p>;
  return (
    // Names are free text: one long word wraps instead of widening the page on a phone (#253).
    <main className="wrap-anywhere">
      {/* With the comparison shown, the two people move to a results bar, as on the other readings. */}
      {comparing && (
        <SynastryBar people={[a, b]} onChange={change} saveSlotRef={setSaveSlot} noteSlotRef={setNoteSlot} />
      )}
      {/* Wider with the form shown, for its About beside it on desktop (#395). */}
      <div className={`mx-auto max-w-2xl px-4 py-12 ${comparing ? "" : FORM_PAGE_WIDTH}`}>
        {comparing ? (
          <>
            {heading}
            {privacy}
          </>
        ) : (
          <FormWithAbout heading={heading} about={<ReadingAbout page="synastry" />}>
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
                  onRename={rename}
                />
              ))}
              {/* The charts' settings, in one line; synastry shows no nodes. */}
              <ChartSettingsLine nodes={false} idPrefix="synastry-form" />
              {/* With saved people, both are picked at once; details typed in compare from their own form. */}
              {saved.length > 0 && a && b && (
                <Button className="w-full" onClick={compare}>
                  {t.compare}
                </Button>
              )}
            </div>
            {privacy}
          </FormWithAbout>
        )}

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
  // The people added go in the save's toast, which this one replaces, so it says both (#356). Once per outcome:
  // swapping away and back brings the same outcome back.
  const confirm = useConfirmation();
  const confirmed = useRef<object>(undefined);
  useEffect(() => {
    if (!keepOutcome?.added.length || !savedId || confirmed.current === keepOutcome) return;
    confirmed.current = keepOutcome;
    const journal = journalCopy[language];
    confirm(`${journal.synastry.saved} ${t.peopleAdded(keepOutcome.added)}`, {
      action: <OpenSavedLink id={savedId} label={journal.openSaved} />,
    });
  }, [keepOutcome, savedId, language, t, confirm]);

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
            <SaveReadingGuest
              kind="synastry"
              noteTarget={noteSlot}
              leavingSave={() => (castAt ? { reading: snapshot, calculatedFor: castAt } : null)}
            />
          ),
          saveSlot
        )}
      {keepOutcome &&
        noteSlot &&
        createPortal(
          <>
            {notAdded.map(({ name, reason }) => (
              <Alert key={name} appearance="inline">
                {t.personNotAdded(name, reason)}
              </Alert>
            ))}
            {notAdded.some(({ reason }) => reason === "failed") && savedId && (
              <Button
                variant="ghost"
                size="sm"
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
          <Button variant="ghost" onClick={retry}>
            {t.retry}
          </Button>
        </div>
      )}

      {typeof state === "object" && "rejected" in state && (
        <div className="text-center" role="alert">
          <p className="mb-6 font-text text-sm text-text-secondary">
            {t.rejected(state.rejected === "a" ? a.name : b.name)}
          </p>
          <Button variant="ghost" onClick={() => onRejected(state.rejected, state.rejection)}>
            {t.change(state.rejected === "a" ? a.name : b.name)}
          </Button>
        </div>
      )}

      {reading && (
        <JumpTo targets={SYNASTRY_TARGETS}>
          <SynastryCharts names={names} reading={reading} settings={settings} onSwap={onSwap} />
        </JumpTo>
      )}
    </section>
  );
}

/**
 * The results bar, laid out as on the other readings (components/readings/ResultsBar.tsx, #310): the two people and
 * the settings (read-only) on the left; on the right Save (put here by the results) and one Change details, which asks whose.
 * Save's help or error goes on a row below.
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
    <div data-results-bar className="border-b border-accent/10 bg-surface/60">
      <div className="mx-auto max-w-2xl px-4 py-3 font-text text-sm text-text-muted">
        <div className="flex items-start gap-x-4">
          <div className="flex min-w-0 flex-1 flex-col items-start gap-y-2">
            <ul aria-label={t.comparing} className="space-y-1">
              {([0, 1] as const).map((index) => (
                <li key={index} className="wrap-anywhere">
                  <span className="text-text">{people[index].name}</span> ·{" "}
                  {detailsLine(people[index].birthData, locale)}
                </li>
              ))}
            </ul>
            {/* Read-only, as on the other readings (#325): changed on the form, from Change details. */}
            <ChartSettingsSummary
              hasHouses={people.some((person) => Boolean(person.birthData.birthTime))}
              nodes={false}
            />
          </div>
          <div className="flex shrink-0 items-center gap-x-2">
            <div ref={saveSlotRef} className="flex items-center gap-x-2 empty:hidden" />
            <ChangePersonMenu people={people} onChange={onChange} />
          </div>
        </div>
        <div ref={noteSlotRef} className="mt-2 space-y-1 empty:hidden" />
      </div>
    </div>
  );
}

/** Change details for a comparison: a pencil that opens a short list of the two people. */
function ChangePersonMenu({
  people,
  onChange,
}: {
  people: [SynastryPerson, SynastryPerson];
  onChange: (index: 0 | 1) => void;
}) {
  const { language } = useLanguage();
  const t = synastryCopy[language];
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      containerRef.current?.querySelector<HTMLButtonElement>("button[aria-expanded]")?.focus();
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div ref={containerRef} className="relative">
      <RoundButton
        data-change-details
        label={profilesCopy[language].changeDetails}
        icon={<EditIcon />}
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen(!open)}
      />
      {open && (
        <ul
          id={menuId}
          className="absolute right-0 top-full z-20 mt-1 w-56 space-y-1 rounded-xl border border-accent/20 bg-surface p-2 shadow-2xl shadow-black/50"
        >
          {([0, 1] as const).map((index) => (
            <li key={index}>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onChange(index);
                }}
                className="flex min-h-11 w-full cursor-pointer items-center rounded-lg px-3 text-left font-text text-sm text-text-secondary transition-colors hover:bg-accent/10 hover:text-text focus-ring"
              >
                {t.change(people[index].name)}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
