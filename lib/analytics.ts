import { pageview } from "@vercel/analytics";
import type { Language } from "@/lib/language";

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

/** The guest home's steps after Start, which share the home page's address, by the names they're counted under. */
const HOME_STEP_PATHS = { details: "/your-details", sky: "/your-sky" } as const;
export type CountedHomeStep = keyof typeof HOME_STEP_PATHS;

const countedHomeSteps = new Set<CountedHomeStep>();

/**
 * Counts a guest reaching a step of the home page as a page view of its own (#447): the free plan has no custom events.
 * The names aren't real addresses and carry nothing the guest typed. Each step counts once per page load, so coming back
 * from a reading doesn't count again, and the sky only after the details: a guest who gave them on a reading's own form
 * sees the sky too, but never pressed Start. Does nothing where the analytics aren't rendered.
 */
export function countHomeStep(step: CountedHomeStep, language: Language) {
  if (countedHomeSteps.has(step)) return;
  if (step === "sky" && !countedHomeSteps.has("details")) return;
  countedHomeSteps.add(step);
  const path = `${language === "es" ? "/es" : ""}${HOME_STEP_PATHS[step]}`;
  pageview({ route: path, path });
}
