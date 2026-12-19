/** Older saved readings may contain a degree rounded up to 30. */
export function formatTransitDegree(degreeInSign: number, locale: string): string {
  const degree = Math.max(0, Math.min(29, Math.floor(degreeInSign)));
  return `${degree.toLocaleString(locale)}°`;
}

/** "Dec 18", with the year when it isn't `now`'s. */
export function transitDay(date: Date, now: Date, locale: string): string {
  return date.toLocaleDateString(locale, {
    month: "short",
    day: "numeric",
    ...(date.getFullYear() !== now.getFullYear() && { year: "numeric" }),
  });
}

export function transitTime(date: Date, locale: string): string {
  return date.toLocaleTimeString(locale, { hour: "numeric", minute: "2-digit" });
}

/**
 * When a transit peaks, from the reading's `now`: "on Dec 18", or on its own day "today at 3:40 PM". "Today" only
 * on a reading from `today` (the real date, passed in for tests); a saved one names its day ("on Dec 18, 3:40 PM").
 */
export function transitWhen(
  date: Date,
  now: Date,
  locale: string,
  t: { today: (time: string) => string; on: (date: string) => string },
  today = new Date()
): string {
  if (date.toDateString() !== now.toDateString()) return t.on(transitDay(date, now, locale));
  const readingIsToday = now.toDateString() === today.toDateString();
  return readingIsToday
    ? t.today(transitTime(date, locale))
    : t.on(`${transitDay(date, now, locale)}, ${transitTime(date, locale)}`);
}
