/**
 * What Vercel Web Analytics and Speed Insights may see of a page address (#397, #406). Page views and speed measurements keep only the route: the query string is
 * dropped (it can hold a saved person's id or a one-time handover code) and a journal reading's id is replaced by
 * `[id]`, so nothing in the analytics can be tied to an account.
 */
export function anonymousPageUrl(url: string): string {
  const parsed = new URL(url);
  parsed.search = "";
  parsed.hash = "";
  parsed.pathname = parsed.pathname.replace(/^((?:\/es)?\/journal\/)[^/]+/, "$1[id]");
  return parsed.toString();
}
