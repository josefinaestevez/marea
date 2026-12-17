/**
 * The journal list's filters and month groups (#330): pure helpers, so the page and the query share them.
 */

/** The kinds of reading the journal keeps. Birth charts aren't saved there: their details are saved people. */
export const JOURNAL_KINDS = ["transits", "solar-return", "synastry"] as const;
export type JournalKind = (typeof JOURNAL_KINDS)[number];

/** What the list shows: every reading or one kind, for everyone or one saved person. */
export type JournalFilter = { kind: JournalKind | "all"; person: string | null };

export const NO_FILTER: JournalFilter = { kind: "all", person: null };

const KIND_PARAM = "type";
const PERSON_PARAM = "person";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The filter a journal address asks for (`?type=synastry&person=<id>`); anything unknown means no filter. */
export function journalFilterFromSearch(search: string): JournalFilter {
  const query = new URLSearchParams(search);
  const kind = query.get(KIND_PARAM);
  const person = query.get(PERSON_PARAM);
  return {
    kind: JOURNAL_KINDS.find((known) => known === kind) ?? "all",
    person: person && UUID.test(person) ? person : null,
  };
}

/** The query that keeps a filter in the address, so Back from a reading returns to the same list. */
export function journalFilterSearch(filter: JournalFilter): string {
  const query = new URLSearchParams();
  if (filter.kind !== "all") query.set(KIND_PARAM, filter.kind);
  if (filter.person) query.set(PERSON_PARAM, filter.person);
  const text = query.toString();
  return text ? `?${text}` : "";
}

export function isFiltered(filter: JournalFilter): boolean {
  return filter.kind !== "all" || filter.person !== null;
}

/**
 * A value quoted for a PostgREST `or=(…)` list, where commas, dots, colons and parentheses would otherwise split
 * it: wrapped in double quotes, with backslashes and double quotes escaped.
 */
export function postgrestQuote(value: string): string {
  return `"${value.replace(/[\\"]/g, (char) => `\\${char}`)}"`;
}

/** The month a reading is dated in, as `YYYY-MM`, in `timeZone` (the reader's own when absent; UTC if unknown). */
export function monthKey(moment: string, timeZone?: string): string {
  const parts = (zone?: string) =>
    new Intl.DateTimeFormat("en-US", { year: "numeric", month: "2-digit", timeZone: zone }).formatToParts(
      new Date(moment)
    );
  let found: Intl.DateTimeFormatPart[];
  try {
    found = parts(timeZone);
  } catch {
    found = parts("UTC");
  }
  const part = (type: string) => found.find((p) => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}`;
}

/** A `YYYY-MM` month as a heading, e.g. "December 2026" or "Diciembre de 2026". */
export function monthHeading(key: string, locale: string): string {
  const [year, month] = key.split("-").map(Number);
  const text = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(Date.UTC(year, month - 1, 15))
  );
  return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
}

/** Rows in order, split into runs of the same month. */
export function groupByMonth<T>(rows: readonly T[], month: (row: T) => string): { month: string; rows: T[] }[] {
  const groups: { month: string; rows: T[] }[] = [];
  for (const row of rows) {
    const key = month(row);
    const last = groups.at(-1);
    if (last?.month === key) last.rows.push(row);
    else groups.push({ month: key, rows: [row] });
  }
  return groups;
}
