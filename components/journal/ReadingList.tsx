"use client";

import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { Alert, Button, Card, inputVariants, SegmentedControl } from "@josefinaestevez/ui";
import Link from "next/link";
import { useLanguage } from "@/components/LanguageProvider";
import ConfirmDialog from "@/components/ConfirmDialog";
import { useConfirmation } from "@/components/useConfirmation";
import LoadFailed from "@/components/LoadFailed";
import { entryDate, entryKindLabel, entryPeople, KindIcon, readingLabel } from "@/components/journal/entry";
import { useProfiles } from "@/components/useProfiles";
import { afterReadingDeleted, journalPage, type JournalPage } from "@/lib/journal";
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
import type { Language } from "@/lib/language";
import { profileLabel } from "@/components/ProfileFields";
import { profilesCopy } from "@/lib/profiles-copy";
import {
  deleteReading as deleteStoredReading,
  listReadings,
  type ReadingEntry,
  type ReadingKind,
  type ReadingsQuery,
} from "@/lib/supabase/readings";

const PAGE_SIZE = 20;

type Heading = RefObject<HTMLHeadingElement | null>;

export default function ReadingList({ owner, heading }: { owner: string; heading: Heading }) {
  const { language } = useLanguage();
  const copy = journalCopy[language];
  const [page, setPage] = useState(0);
  // Kept in the address, so Back from a reading returns to the same list. Only rendered once signed in, in the
  // browser, so the address can be read here.
  const [filter, setFilter] = useState<JournalFilter>(() => journalFilterFromSearch(window.location.search));
  const { profiles } = useProfiles(owner);
  // Whether the journal has any reading at all: the filters are left out of an empty one.
  const [hasReadings, setHasReadings] = useState(true);
  const [focusHeading, setFocusHeading] = useState(0);
  const confirm = useConfirmation();
  const personId = useId();

  useEffect(() => {
    if (focusHeading) heading.current?.focus();
  }, [focusHeading, heading]);

  /** Moves focus to the heading, since the list and the pager button pressed are replaced. */
  function showPage(nextPage: number) {
    setPage(nextPage);
    setFocusHeading((n) => n + 1);
  }

  function deleted(nextPage: number) {
    confirm(copy.deleted);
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

/**
 * The month a journal entry is listed under, in the reader's own time for every kind, so the months follow the
 * list's order and each appears once on a page (a solar return near a month's end may show the next day's date).
 */
function entryMonth(entry: { calculated_for: string }) {
  return monthKey(entry.calculated_for);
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
                      <Alert appearance="inline" className="px-4 pb-4">
                        {copy.deleteFailed}
                      </Alert>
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
