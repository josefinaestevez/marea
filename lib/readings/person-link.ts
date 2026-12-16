/**
 * Links that open a saved person's reading (from the account page): `/transits?person=<id>` opens their
 * transits, as arriving with your own saved details opens yours. The id is only a key to the reader's own
 * saved people; someone else's id, or a stale one, finds no one and the page opens as usual.
 */
export const PERSON_PARAM = "person";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** A reading page's address, opening `id`'s reading. */
export function personHref(path: "/transits" | "/chart" | "/solar-return", id: string): string {
  return `${path}?${new URLSearchParams({ [PERSON_PARAM]: id })}`;
}

/** The saved person a page's query asks to open, if it names one. */
export function requestedPerson(search: string): string | undefined {
  const id = new URLSearchParams(search).get(PERSON_PARAM);
  return id && UUID.test(id) ? id : undefined;
}

/** The query without the person, once they're open, so Back, reload and sharing don't ask again. */
export function withoutPerson(search: string): string {
  const query = new URLSearchParams(search);
  query.delete(PERSON_PARAM);
  const rest = query.toString();
  return rest ? `?${rest}` : "";
}
