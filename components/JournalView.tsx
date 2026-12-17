"use client";

import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { Button, Card, inputVariants, SegmentedControl } from "@josefinaestevez/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLanguage } from "@/components/LanguageProvider";
import { ForSelfContext, personLanguage } from "@/components/ForSelf";
import SiteHeader from "@/components/SiteHeader";
import { SolarReturnChart } from "@/components/SolarReturnView";
import SynastryCharts from "@/components/synastry/SynastryCharts";
import TransitReading from "@/components/TransitReading";
import { useAuthUser, useSignInWhenSignedOut } from "@/components/useAuthUser";
import ConfirmDialog from "@/components/ConfirmDialog";
import LoadFailed from "@/components/LoadFailed";
import { SolarReturnIcon, SynastryIcon, TransitsIcon } from "@/components/icons";
import { useProfiles } from "@/components/useProfiles";
import {
  afterReadingDeleted,
  journalPage,
  readingDateSchema,
  readingSnapshotSchema,
  solarReturnSnapshotSchema,
  synastrySnapshotSchema,
  type JournalPage,
  type ReadingSnapshot,
  type SolarReturnSnapshot,
  type SynastrySnapshot,
} from "@/lib/journal";
import { journalCopy } from "@/lib/journal-copy";
import {
  groupByMonth,
  isFiltered,
  JOURNAL_KINDS,
  journalFilterFromSearch,
  journalFilterSearch,
  monthHeading,
  monthKey,
  type JournalFilter,
} from "@/lib/journal-list";
import { ChartSettingsSummary } from "@/components/readings/ChartSettings";
import { useChartSettings } from "@/components/readings/useChartSettings";
import { formatReturnDate } from "@/lib/readings/solar-return";
import { solarReturnCopy } from "@/lib/solar-return-copy";
import type { Language } from "@/lib/language";
import { profileLabel } from "@/components/ProfileFields";
import { isDefaultMeName, shownStoredName } from "@/lib/profiles";
import { profilesCopy } from "@/lib/profiles-copy";
import { synastryCopy } from "@/lib/synastry-copy";
import { supabaseConfig } from "@/lib/supabase/config";
import {
  deleteReading as deleteStoredReading,
  getReading,
  listReadings,
  type LinkedProfile,
  type ReadingEntry,
  type ReadingKind,
  type ReadingsQuery,
} from "@/lib/supabase/readings";

const PAGE_SIZE = 20;

export default function JournalView({ readingId }: { readingId?: string }) {
  const { language } = useLanguage();
  const journal = journalCopy[language];
  const user = useAuthUser();
  useSignInWhenSignedOut(user);
  const heading = useRef<HTMLHeadingElement>(null);

  return (
    <div className="flex-1">
      <SiteHeader active={null} />
      <main className="mx-auto max-w-2xl space-y-6 px-4 py-12">
        <h1 ref={heading} tabIndex={-1} className="font-display text-3xl text-text focus:outline-none">
          {journal.title}
        </h1>
        {!supabaseConfig && <p className="text-text-secondary">{journal.unavailable}</p>}
        {supabaseConfig && !user && (
          <p role="status" className="text-text-secondary">
            {journal.loading}
          </p>
        )}
        {user &&
          (readingId ? (
            <SavedReading key={`${user.id}:${readingId}`} owner={user.id} id={readingId} heading={heading} />
          ) : (
            <ReadingList key={user.id} owner={user.id} heading={heading} />
          ))}
      </main>
    </div>
  );
}

type Heading = RefObject<HTMLHeadingElement | null>;

function ReadingList({ owner, heading }: { owner: string; heading: Heading }) {
  const { language } = useLanguage();
  const copy = journalCopy[language];
  const [page, setPage] = useState(0);
  // Kept in the address, so Back from a reading returns to the same list. Only rendered once signed in, in the
  // browser, so the address can be read here.
  const [filter, setFilter] = useState<JournalFilter>(() => journalFilterFromSearch(window.location.search));
  const { profiles } = useProfiles(owner);
  // Whether the journal has any reading at all: the filters are left out of an empty one.
  const [hasReadings, setHasReadings] = useState(true);
  // Rendered in the current language, so switching mid-delete doesn't announce in the old one.
  const [announced, setAnnounced] = useState(false);
  const [focusHeading, setFocusHeading] = useState(0);
  const announceTimer = useRef<number>(undefined);
  const personId = useId();

  useEffect(() => () => window.clearTimeout(announceTimer.current), []);
  useEffect(() => {
    if (focusHeading) heading.current?.focus();
  }, [focusHeading, heading]);

  /** Moves focus to the heading, since the list and the pager button pressed are replaced. */
  function showPage(nextPage: number) {
    setPage(nextPage);
    setFocusHeading((n) => n + 1);
  }

  function deleted(nextPage: number) {
    // Cleared first, so a second deletion in a row is announced again.
    setAnnounced(false);
    window.clearTimeout(announceTimer.current);
    announceTimer.current = window.setTimeout(() => setAnnounced(true), 100);
    if (nextPage !== page) showPage(nextPage);
  }

  function changeFilter(next: JournalFilter) {
    setFilter(next);
    setPage(0);
    const { pathname } = window.location;
    window.history.replaceState(window.history.state, "", `${pathname}${journalFilterSearch(next)}`);
  }

  const people = Array.isArray(profiles) ? profiles : [];
  // A person no longer saved (or another account's) filters nothing; the people load before the list asks for one.
  const person = filter.person ? people.find((profile) => profile.id === filter.person) : undefined;
  const waitingForPerson = filter.person !== null && profiles === "loading";
  const shown: JournalFilter = { kind: filter.kind, person: person?.id ?? null };
  const query: ReadingsQuery = {
    kind: shown.kind === "all" ? undefined : shown.kind,
    // The reader's own synastries may name them "Me" or "Yo", saved before they gave a name (#317).
    person: person && {
      id: person.id,
      names: [...new Set([person.name, ...(person.is_self ? [profilesCopy.en.me, profilesCopy.es.me] : [])])],
    },
  };
  const filtered = isFiltered(shown);

  return (
    <>
      <p className="text-text-secondary">{copy.intro}</p>
      <p role="status" className="sr-only">
        {announced ? copy.deleted : ""}
      </p>
      {(hasReadings || filtered) && (
        <div className="flex flex-wrap items-end justify-between gap-4">
          <SegmentedControl
            appearance="chips"
            label={copy.filters.kind}
            options={(["all", ...JOURNAL_KINDS] as const).map((kind) => ({ value: kind, label: copy.filters[kind] }))}
            value={shown.kind}
            onChange={(kind) => changeFilter({ ...shown, kind })}
          />
          {people.length > 0 && (
            <div className="w-full sm:w-56">
              <label htmlFor={personId} className="mb-1.5 block font-text text-sm text-text-secondary">
                {copy.filters.person}
              </label>
              <div className="relative">
                <select
                  id={personId}
                  value={shown.person ?? ""}
                  onChange={(event) => changeFilter({ ...shown, person: event.target.value || null })}
                  // The native arrow ignores the dark theme, so it's replaced by the chevron below.
                  className={inputVariants({ className: "cursor-pointer appearance-none pr-11" })}
                >
                  <option value="">{copy.filters.everyone}</option>
                  {people.map((profile) => (
                    <option key={profile.id} value={profile.id}>
                      {profileLabel(profile, language)}
                    </option>
                  ))}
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
        </div>
      )}
      {waitingForPerson ? (
        <p role="status" className="text-text-secondary">
          {copy.loading}
        </p>
      ) : (
        <ReadingPage
          key={`${page}${journalFilterSearch(shown)}`}
          owner={owner}
          page={page}
          query={query}
          filtered={filtered}
          heading={heading}
          onPage={showPage}
          onDeleted={deleted}
          onLoaded={(empty) => {
            if (page === 0 && !filtered) setHasReadings(!empty);
          }}
        />
      )}
    </>
  );
}

function personLabel(profile: LinkedProfile, language: Language) {
  return profile ? profileLabel(profile, language) : undefined;
}

/**
 * A reading's date: a day of transits or a synastry in the reader's time; a solar return on the date at its place.
 * `withTime` adds the time to transits and synastries, for names that must tell two saved the same day apart.
 */
function entryDate(entry: { calculated_for: string } & ReadingKind, locale: string, withTime = false) {
  return entry.kind === "solar-return"
    ? formatReturnDate(entry.calculated_for, entry.timezone, locale)
    : new Date(entry.calculated_for).toLocaleString(locale, {
        dateStyle: "long",
        timeStyle: withTime ? "short" : undefined,
      });
}

/**
 * The month a journal entry is listed under, in the reader's own time for every kind, so the months follow the
 * list's order and each appears once on a page (a solar return near a month's end may show the next day's date).
 */
function entryMonth(entry: { calculated_for: string }) {
  return monthKey(entry.calculated_for);
}

/** A synastry as the journal names it, with the reader's own unnamed details as "You" (#317). */
function synastryLabel([a, b]: readonly [string, string], language: Language) {
  return journalCopy[language].synastry.label(shownStoredName(a, language), shownStoredName(b, language));
}

/** What a journal entry is: transits, a solar return's year, or a synastry. */
function entryKindLabel(entry: ReadingKind, language: Language) {
  if (entry.kind === "solar-return") return journalCopy[language].solarReturn.label(entry.year);
  if (entry.kind === "synastry") return journalCopy[language].synastry.kind;
  return journalCopy[language].transits.label;
}

/** Whom a journal entry is for: its saved person, or a synastry's two people. */
function entryPeople(entry: { profile: LinkedProfile } & ReadingKind, language: Language) {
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
function readingLabel(
  entry: { calculated_for: string; profile: LinkedProfile } & ReadingKind,
  language: Language,
  locale: string
) {
  return [entryKindLabel(entry, language), entryPeople(entry, language), entryDate(entry, locale, true)]
    .filter(Boolean)
    .join(" · ");
}

/** A journal entry's kind as a small icon, beside its name. */
function KindIcon({ kind }: { kind: ReadingKind["kind"] }) {
  const Icon = kind === "solar-return" ? SolarReturnIcon : kind === "synastry" ? SynastryIcon : TransitsIcon;
  return <Icon className="mt-0.5 shrink-0 text-accent" />;
}

/** The journal copy for deleting an entry of this kind. */
function deleteCopy(entry: ReadingKind, language: Language) {
  const copy = journalCopy[language];
  return entry.kind === "solar-return" ? copy.solarReturn : entry.kind === "synastry" ? copy.synastry : copy.transits;
}

function ReadingPage({
  owner,
  page,
  query,
  filtered,
  heading,
  onPage,
  onDeleted,
  onLoaded,
}: {
  owner: string;
  page: number;
  /** Which readings to list; a new query mounts a new page (it's in the key). */
  query: ReadingsQuery;
  /** Whether a filter is on, to say so when nothing matches. */
  filtered: boolean;
  heading: Heading;
  onPage: (page: number) => void;
  /** Called after a delete, with the page to show next. */
  onDeleted: (page: number) => void;
  /** Called with whether the page is empty, each time it loads. */
  onLoaded: (empty: boolean) => void;
}) {
  const { language, locale } = useLanguage();
  const monthIds = useId();
  // Read when loading, not a dependency: the key mounts a new page for a new query.
  const queryRef = useRef(query);
  const loadedRef = useRef(onLoaded);
  useEffect(() => {
    loadedRef.current = onLoaded;
  });
  const copy = journalCopy[language];
  const [list, setList] = useState<JournalPage<ReadingEntry> | "error">();
  // The list as last rendered, for a delete that finishes after a reload replaced it.
  const latest = useRef(list);
  // Counts deletes started; a load that began before the latest one may still hold its row.
  const deletes = useRef(0);
  // Bumped to load the page again: on Try again, and quietly after a delete, when the next page's
  // first row may move up.
  const [reload, setReload] = useState(0);
  const [confirming, setConfirming] = useState<ReadingEntry>();
  const [deleting, setDeleting] = useState(false);
  const deletingRef = useRef(false);
  const [failedId, setFailedId] = useState<string>();
  const [focus, setFocus] = useState<{ id: string | null }>();
  const deleteButtons = useRef(new Map<string, HTMLButtonElement>());

  useEffect(() => {
    if (!focus) return;
    const button = focus.id && deleteButtons.current.get(focus.id);
    if (button) button.focus();
    else heading.current?.focus();
  }, [focus, heading]);

  useEffect(() => {
    latest.current = list;
  }, [list]);

  useEffect(() => {
    const controller = new AbortController();
    const first = page * PAGE_SIZE;
    const started = deletes.current;
    // Superseded: aborted, or a delete began meanwhile (a successful one loads again after it).
    const stale = () => controller.signal.aborted || deletes.current !== started;
    void listReadings(owner, first, first + PAGE_SIZE, controller.signal, queryRef.current).then((rows) => {
      if (stale()) return;
      if (rows) loadedRef.current(rows.length === 0);
      if (rows) setList(journalPage(rows, PAGE_SIZE));
      // A failed reload after a delete keeps the list on screen: it's up to date, and still offers
      // the next page if there was one (afterReadingDeleted).
      else setList((current) => (reload > 0 && current && current !== "error" ? current : "error"));
    });
    return () => controller.abort();
  }, [owner, page, reload]);

  if (!list)
    return (
      <p role="status" className="text-text-secondary">
        {copy.loading}
      </p>
    );
  if (list === "error")
    return (
      <LoadFailed
        message={copy.unavailable}
        onRetry={() => {
          heading.current?.focus();
          setList(undefined);
          setReload((n) => n + 1);
        }}
      />
    );

  const { rows } = list;

  async function confirmDelete(row: ReadingEntry) {
    if (deletingRef.current) return;
    deletingRef.current = true;
    deletes.current += 1;
    setDeleting(true);
    setFailedId(undefined);
    const ok = await deleteStoredReading(owner, row.id);
    deletingRef.current = false;
    setDeleting(false);
    setConfirming(undefined);
    // On failure the row stays, and closing the dialog returns focus to its delete action. A load
    // in flight was set aside when this delete began, so load again to keep the list up to date.
    if (!ok) {
      setFailedId(row.id);
      setReload((n) => n + 1);
      return;
    }
    const current = latest.current;
    if (!current || current === "error") return;
    const next = afterReadingDeleted(current, row.id, page, PAGE_SIZE);
    onDeleted(next.page);
    if (next.page === page) {
      latest.current = next.list;
      setList(next.list);
      setReload((n) => n + 1);
      setFocus({ id: next.focusId });
    }
  }

  return (
    <>
      {rows.length === 0 && (
        <p className="text-text-secondary">{page > 0 ? copy.noMore : filtered ? copy.noMatches : copy.empty}</p>
      )}
      {groupByMonth(rows.slice(0, PAGE_SIZE), entryMonth).map((group) => (
        <section key={group.month} aria-labelledby={`${monthIds}-${group.month}`} className="space-y-3">
          <h2 id={`${monthIds}-${group.month}`} className="font-display text-xl text-text">
            {monthHeading(group.month, locale)}
          </h2>
          <ul className="space-y-3">
            {group.rows.map((row) => {
              const label = readingLabel(row, language, locale);
              const people = entryPeople(row, language);
              return (
                <li key={row.id}>
                  <Card className="p-0 sm:p-0">
                    <div className="flex items-center">
                      <Link
                        href={`/journal/${row.id}`}
                        aria-label={label}
                        className="flex min-w-0 flex-1 items-start gap-3 break-words rounded-xl p-4 text-text hover:text-accent focus-ring"
                      >
                        <KindIcon kind={row.kind} />
                        <span className="min-w-0">
                          <span className="block">{entryKindLabel(row, language)}</span>
                          <span className="block text-sm text-text-secondary">
                            {people && `${people} · `}
                            <time dateTime={row.calculated_for}>{entryDate(row, locale)}</time>
                          </span>
                        </span>
                      </Link>
                      <button
                        type="button"
                        ref={(button) => {
                          if (button) deleteButtons.current.set(row.id, button);
                          else deleteButtons.current.delete(row.id);
                        }}
                        aria-label={deleteCopy(row, language).deleteRow(label)}
                        title={deleteCopy(row, language).deleteRow(label)}
                        onClick={() => {
                          setFailedId(undefined);
                          setConfirming(row);
                        }}
                        className="mr-2 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md text-text-secondary transition-colors hover:text-danger focus-ring"
                      >
                        <svg
                          aria-hidden
                          viewBox="0 0 16 16"
                          width={16}
                          height={16}
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={1.5}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M2.5 4h11M6 4V2.5h4V4M4 4l.75 9.5h6.5L12 4M6.75 6.5v4.5M9.25 6.5v4.5" />
                        </svg>
                      </button>
                    </div>
                    {failedId === row.id && (
                      <p role="alert" className="px-4 pb-4 text-sm text-danger">
                        {copy.deleteFailed}
                      </p>
                    )}
                  </Card>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {confirming && (
        <ConfirmDialog
          title={copy.confirmDeleteTitle}
          body={deleteCopy(confirming, language).confirmDeleteBody(readingLabel(confirming, language, locale))}
          confirmLabel={copy.delete}
          busy={deleting}
          onConfirm={() => void confirmDelete(confirming)}
          onCancel={() => setConfirming(undefined)}
        />
      )}
      <div className="flex flex-wrap gap-2">
        {page > 0 && (
          <Button variant="ghost" onClick={() => onPage(page - 1)}>
            {copy.previous}
          </Button>
        )}
        {list.hasMore && (
          <Button variant="ghost" onClick={() => onPage(page + 1)}>
            {copy.next}
          </Button>
        )}
      </div>
    </>
  );
}

type SavedView = { calculatedFor: string; person: LinkedProfile } & (
  | { kind: "transits"; reading: ReadingSnapshot }
  | { kind: "solar-return"; reading: SolarReturnSnapshot }
  | { kind: "synastry"; reading: SynastrySnapshot }
);

function SavedReading({ owner, id, heading }: { owner: string; id: string; heading: Heading }) {
  const base = useLanguage();
  const { language, locale } = base;
  const journal = journalCopy[language];
  const router = useRouter();
  const [snapshot, setSnapshot] = useState<SavedView | "error">();
  const [deletion, setDeletion] = useState<"deleting" | "failed">();
  const [confirming, setConfirming] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const deletingRef = useRef(false);

  useEffect(() => {
    const controller = new AbortController();
    void getReading(owner, id, controller.signal).then((data) => {
      if (controller.signal.aborted) return;
      const date = readingDateSchema.safeParse(data?.calculatedFor);
      const solarReturn = solarReturnSnapshotSchema.safeParse(data?.reading);
      const synastry = synastrySnapshotSchema.safeParse(data?.reading);
      const reading = readingSnapshotSchema.safeParse(data?.reading);
      setSnapshot(
        !data || !date.success
          ? "error"
          : synastry.success
            ? { kind: "synastry", calculatedFor: date.data, reading: synastry.data, person: data.person }
            : solarReturn.success
              ? { kind: "solar-return", calculatedFor: date.data, reading: solarReturn.data, person: data.person }
              : reading.success
                ? { kind: "transits", calculatedFor: date.data, reading: reading.data, person: data.person }
                : "error"
      );
    });
    return () => controller.abort();
  }, [id, owner, attempt]);

  async function deleteReading() {
    if (deletingRef.current) return;
    deletingRef.current = true;
    setDeletion("deleting");
    // The dialog stays open while leaving; on failure it closes and focus returns to Delete reading.
    if (await deleteStoredReading(owner, id)) {
      router.replace("/journal");
      return;
    }
    deletingRef.current = false;
    setDeletion("failed");
    setConfirming(false);
  }

  return (
    <>
      <Link
        href="/journal"
        className="inline-flex min-h-11 items-center rounded-sm text-accent underline-offset-4 hover:underline focus-ring"
      >
        ← {journal.back}
      </Link>
      {!snapshot && (
        <p role="status" className="text-text-secondary">
          {journal.loading}
        </p>
      )}
      {snapshot === "error" && (
        <LoadFailed
          message={journal.readFailed}
          onRetry={() => {
            heading.current?.focus();
            setSnapshot(undefined);
            setAttempt((n) => n + 1);
          }}
        />
      )}
      {snapshot && snapshot !== "error" && (
        // Worded "your" only for the reader's own readings; unlinked ones aren't known to be theirs, and
        // a synastry keeps whether its first person was the reader (older ones don't).
        <ForSelfContext.Provider
          value={
            snapshot.kind === "synastry" ? (snapshot.reading.forSelf ?? false) : (snapshot.person?.is_self ?? false)
          }
        >
          <div>
            <h2 className="mb-6 font-display text-2xl text-text">
              {snapshot.kind === "synastry"
                ? synastryLabel(snapshot.reading.names, language)
                : snapshot.kind === "solar-return"
                  ? `${solarReturnCopy[language].title(snapshot.person?.is_self ?? false)} ${snapshot.reading.year}`
                  : personLanguage(base, snapshot.person?.is_self ?? false).copy.datedTitle(
                      new Date(snapshot.calculatedFor).toLocaleDateString(locale, { dateStyle: "long" })
                    )}
            </h2>
            {snapshot.person && (
              <p className="-mt-4 mb-6 break-words text-text-secondary">{personLabel(snapshot.person, language)}</p>
            )}
            {snapshot.kind === "synastry" ? (
              <SavedSynastry snapshot={snapshot.reading} calculatedFor={snapshot.calculatedFor} />
            ) : snapshot.kind === "solar-return" ? (
              <SavedSolarReturn snapshot={snapshot.reading} />
            ) : (
              // The reading opens with the same question the transits page asked that day (on the reader's own).
              <TransitReading {...snapshot.reading} calculatedFor={snapshot.calculatedFor} />
            )}
            <div className="mt-8 space-y-2">
              <Button
                variant="ghost"
                onClick={() => {
                  // A retry starts afresh: the last failure's message goes while the dialog asks again.
                  setDeletion(undefined);
                  setConfirming(true);
                }}
              >
                {journal.delete}
              </Button>
              {deletion === "failed" && (
                <p role="alert" className="text-danger">
                  {journal.deleteFailed}
                </p>
              )}
            </div>
            {confirming && (
              <ConfirmDialog
                title={journal.confirmDeleteTitle}
                body={
                  snapshot.kind === "synastry"
                    ? journal.synastry.confirmDeleteBody(
                        readingLabel(
                          {
                            kind: "synastry",
                            names: snapshot.reading.names,
                            calculated_for: snapshot.calculatedFor,
                            profile: snapshot.person,
                          },
                          language,
                          locale
                        )
                      )
                    : snapshot.kind === "solar-return"
                      ? journal.solarReturn.confirmDeleteBody(
                          readingLabel(
                            {
                              kind: "solar-return",
                              year: snapshot.reading.year,
                              timezone: snapshot.reading.timezone,
                              calculated_for: snapshot.reading.moment,
                              profile: snapshot.person,
                            },
                            language,
                            locale
                          )
                        )
                      : journal.transits.confirmDeleteBody(
                          readingLabel(
                            { kind: "transits", calculated_for: snapshot.calculatedFor, profile: snapshot.person },
                            language,
                            locale
                          )
                        )
                }
                confirmLabel={journal.delete}
                busy={deletion === "deleting"}
                onConfirm={() => void deleteReading()}
                onCancel={() => setConfirming(false)}
              />
            )}
          </div>
        </ForSelfContext.Provider>
      )}
    </>
  );
}

/** A saved solar return, as it was when saved: the wheel and positions, with no calculation. */
function SavedSolarReturn({ snapshot }: { snapshot: SolarReturnSnapshot }) {
  const { language } = useLanguage();
  const t = solarReturnCopy[language];
  const [settings] = useChartSettings();
  return (
    <>
      <div className="-mt-2 mb-6 flex flex-wrap items-center justify-between gap-x-4 font-text text-sm text-text-secondary">
        <p>
          {t.place}: {snapshot.placeName ?? t.birthplace}
        </p>
        <ChartSettingsSummary hasHouses={Boolean(snapshot.chart.houses)} />
      </div>
      <SolarReturnChart solarReturn={snapshot} settings={settings} />
    </>
  );
}

/** A saved synastry, as it was when saved: both charts, with no calculation. */
function SavedSynastry({ snapshot, calculatedFor }: { snapshot: SynastrySnapshot; calculatedFor: string }) {
  const { language, locale } = useLanguage();
  const [settings] = useChartSettings();
  // Comparisons saved before #317 may call the reader's own unnamed details "Me": the readings word them as
  // "Person 1" or "Person 2" instead, as for anyone compared without a name.
  const names = snapshot.names.map((name, index) =>
    isDefaultMeName(name) ? synastryCopy[language].fallbackName(index) : name
  ) as [string, string];
  return (
    <>
      <div className="-mt-2 mb-6 flex flex-wrap items-center justify-between gap-x-4 font-text text-sm text-text-secondary">
        <p>
          <time dateTime={calculatedFor}>
            {new Date(calculatedFor).toLocaleDateString(locale, { dateStyle: "long" })}
          </time>
        </p>
        <ChartSettingsSummary hasHouses={Boolean(snapshot.a.houses || snapshot.b.houses)} nodes={false} />
      </div>
      <SynastryCharts names={names} reading={snapshot} settings={settings} />
    </>
  );
}
