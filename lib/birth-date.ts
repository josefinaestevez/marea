export const EARLIEST_BIRTH_DATE = "1800-01-01";
export type BirthDateRangeError = "tooEarly" | "future";

function todayInTimezone(now: Date, timezone?: string): string {
  if (!timezone) return now.toISOString().slice(0, 10);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const { year, month, day } = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${year}-${month}-${day}`;
}

/** Call after validating the date and resolving an Intl-compatible timezone, if available. */
export function birthDateRangeError(
  birthDate: string,
  timezone?: string,
  now = new Date()
): BirthDateRangeError | undefined {
  if (birthDate < EARLIEST_BIRTH_DATE) return "tooEarly";
  if (birthDate > todayInTimezone(now, timezone)) return "future";
}

/**
 * A picked birth date ("1990-06-15") spelled out in the page's language: "June 15, 1990", "15 de junio de 1990".
 * Undefined for an empty or partial value.
 */
export function spelledBirthDate(birthDate: string, locale: string): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return undefined;
  const date = new Date(`${birthDate}T12:00:00Z`);
  // Date rolls an impossible day over ("1990-02-31" to March 3), so check it kept the parts.
  const [year, month, day] = birthDate.split("-").map(Number);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() + 1 !== month || date.getUTCDate() !== day) return undefined;
  return new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone: "UTC" }).format(date);
}
