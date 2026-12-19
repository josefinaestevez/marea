/**
 * Which section of a reading the reader is in, for the jump-to bar (#313): of the sections whose top has scrolled
 * past `line` (just under the bar), the one lowest on the page. Sections folded away (in a closed Go deeper) all
 * share the fold's top, so the first of them stands for the fold. Before any section, the first; at the very end of
 * the page, the last, which may never reach the line. -1 when there are none.
 */
export function currentSection(tops: readonly number[], line: number, atEnd: boolean): number {
  if (tops.length === 0) return -1;
  if (atEnd) return tops.length - 1;
  let current = 0;
  tops.forEach((top, i) => {
    if (top <= line && top > tops[current]) current = i;
  });
  return current;
}
