# Codebase audit — 2026-12-14

Scope: whole project, at `8e5cfb8` (main after #239, plus the project-template sync in #240). The previous audit (2026-12-08) is in this file's history; its findings F1 to F13 are all fixed or no longer apply.

## 1. Snapshot

Marea Astrology (formerly Phase): Next.js 16.5 (App Router), React 19, TypeScript strict, Tailwind v4 with `@josefinaestevez/ui` 0.6, Supabase with RLS, Upstash for shared rate limits, Resend for feedback, Vitest, Playwright and pgTAP. It has about 39k tracked lines without the lockfile and four readings: transits, birth chart, solar return and synastry. Lint, type check and build pass. `npm audit` reports 0 vulnerabilities, all 989 Vitest tests pass, and overall line coverage of `lib/` and `app/api/` is 91%. The Gemini code is fully gone: the only "Gemini" left is the zodiac sign. Since the last audit the UI layer has improved a lot. `TransitsView` went from 1,282 to 751 lines, Supabase queries moved to `lib/supabase/`, and every view has loading, error and retry states. The weak spots are now the newest pages: they are big files, repeat each other's request code, and are less covered by the accessibility checks.

What an interviewer would notice:

- **Good:** security work well beyond a portfolio's usual. A nonce CSP, same-origin checks on cookie routes, RLS with row caps proven in pgTAP, and account deletion that checks the session before using the secret key.
- **Good:** pure, tested logic in `lib/`, and English and Spanish URLs with `hreflang`.
- **Bad:** `SynastryView.tsx` (1,057 lines, 15 components) and `SolarReturnView.tsx` (759) are the first files to open for the newest features.
- **Bad:** the readings pages ship the full Zod library to the browser (about 90 KB gzipped) just to check a few responses.

## 2. Findings

| ID  | Area         | Finding                                                                              | Location                                                                                      | Severity | Effort |
| --- | ------------ | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- | -------- | ------ |
| F1  | Performance  | Full Zod (about 90 KB gzipped) is in the client bundle of eight pages                | `components/PlaceSearch.tsx:7`, `FeedbackView.tsx:9`, `lib/journal.ts:1`, `lib/profiles.ts:1` | Med      | M      |
| F2  | Duplication  | Three views repeat the same fetch, timeout and abort effect, with unchecked casts    | `NatalChartView.tsx:54`, `SolarReturnView.tsx:138`, `SynastryView.tsx:502`                    | Med      | M      |
| F3  | Testing      | The axe accessibility checks skip `/solar-return`, `/synastry` and `/sign-in`        | `e2e/accessibility.spec.ts:61,79`                                                             | Med      | S      |
| F4  | Architecture | `SynastryView.tsx` and `SolarReturnView.tsx` hold a whole page each                  | `components/SynastryView.tsx`, `components/SolarReturnView.tsx`                               | Low      | M      |
| F5  | Duplication  | `Tag` and `AspectSign` are copied between the solar return and synastry views        | `SolarReturnView.tsx:657,665`, `SynastryView.tsx:879,983`                                     | Low      | S      |
| F6  | Testing      | `explain-sections.ts` and `reading-history.ts` are logic with little or no unit test | `lib/explain-sections.ts` (24% lines), `lib/reading-history.ts` (0%)                          | Low      | S      |
| F7  | Security     | The calculation endpoints have no rate limit                                         | `app/api/{chart,transits,solar-return,synastry,birth-details}/route.ts`                       | Low      | S      |

## 3. Details

### F1. Full Zod in the client bundle

**Problem.** Zod v4's full build is a chunk of its own in the production build (`.next/static/chunks/3ppgmc7gdzfhd.js`, 390 KB raw and 90 KB gzipped, almost all of it `$Zod*`). It loads on `/transits`, `/chart`, `/solar-return`, `/synastry`, `/journal`, `/journal/[id]`, `/feedback` and `/my-data`. It gets there through client imports of modules that build schemas:

- `PlaceSearch.tsx:7` validates geocode results with `geocodeResponseSchema`
- `FeedbackView.tsx:9` imports only two constants from `lib/schemas.ts`, but that pulls in the whole module
- the journal and profile modules parse saved rows

**Why it matters.** It is the largest script on the readings pages and adds parse time on phones, for a handful of small object checks. An interviewer running Lighthouse or looking at the build output will see it.

**Fix.** First measure the chunk before and after with `npm run build` and the browser's network panel. Then:

1. Move `FEEDBACK_TYPES` and `MAX_FEEDBACK_LENGTH` to a module without Zod, e.g. `lib/feedback.ts`, and import that in `FeedbackView`.
2. Write the schemas that run in the browser with `zod/mini`. It is the same library with a function-based API and a fraction of the size, and it keeps the `jitless` setting from `lib/zod.ts`. Or check the small geocode response by hand.

```ts
// before (lib/schemas.ts, imported by PlaceSearch)
export const geocodeResponseSchema = z.object({ results: z.array(placeSchema) });
// after (a client-safe module)
import * as z from "zod/mini";
export const geocodeResponseSchema = z.object({ results: z.array(placeSchema) });
```

The server routes can keep the full build.

### F2. The same request effect three times, with unchecked casts

**Problem.** `NatalChartView.tsx:54`, `SolarReturnView.tsx:138` and `SynastryView.tsx:502` each build the same effect, and each casts the reply (`as ChartResponse | null`) without checking it. The shared steps are:

- an `AbortController`
- a `READING_REQUEST_TIMEOUT_MS` timer
- an `active` flag
- `fetch(... POST JSON ...)`
- `res.json().catch(() => null)`, the error check and the cleanup

`lib/readings/requests.ts` has a fourth version for transits.

**Why it matters.** A fix to timeouts, error handling or reply checks has to be made four times. The cast means a 200 with an unexpected body renders as if it were a reading.

**Fix.** One hook, e.g. `components/readings/useReadingRequest.ts`. It returns `"loading" | "error" | T`, plus `retry`, and takes the URL, the body, the deps and a small guard for the reply:

```ts
const { state, retry } = useReadingRequest("/api/chart", birthData, [birthData], isChartResponse);
```

Synastry's 400-with-`person` case can come back as a typed error value. Move one view at a time, behind the existing e2e specs.

### F3. The accessibility checks skip the newest pages

**Problem.** `e2e/accessibility.spec.ts` runs axe on `/`, `/journal`, `/my-data`, `/glossary` and `/feedback`, and on the forms and results of `/transits` and `/chart`. It doesn't run on `/solar-return` or `/synastry`, the two largest pages, or on `/sign-in`. All three came after the spec was written, and the new Marea theme (#230) changed every color they use.

**Why it matters.** Contrast or labelling problems on these pages would reach production without a red check. Accessibility is one of the project's selling points.

**Fix.** Add these pages to the existing loops: the solar return form and results, both synastry steps and the comparison, and `/sign-in`, in both languages. The `ReadingsPage` helpers already fill these forms in `e2e/solar-return.spec.ts` and `e2e/synastry.spec.ts`.

### F4. Two view files hold a whole page each

**Problem.** `SynastryView.tsx` is 1,057 lines with 15 components: the page, the person steps, the results, the bar, the charts and the aspect, angle and house lists. `SolarReturnView.tsx` is 759 lines. Each component is small and well commented, so this is a file-size problem, not a god component. `components/synastry/` already exists with `BalanceTable` and `CompositeChart`.

**Why it matters.** These are the newest features, so they are the files an interviewer will open. Every change to synastry touches the same 1,000-line file.

**Fix.** Move only, without changing behaviour:

- `PersonStep` and `PersonChoice` to `components/synastry/PersonStep.tsx`
- `SynastryCharts`, `AspectList`, `AngleList` and `HouseList` to `components/synastry/`
- the comparison sections of `SolarReturnView` to `components/readings/`, next to `ReturnAtAGlance`

### F5. Copied `Tag` and `AspectSign`

**Problem.** `Tag` (the pill label) and `AspectSign` (symbol and name in the aspect's color) are defined twice, byte for byte, at `SolarReturnView.tsx:657,665` and `SynastryView.tsx:879,983`. `KeyAspects.tsx:44` and `CompositeChart.tsx:93` write the same colored span inline.

**Fix.** Put them in `components/readings/AspectSign.tsx` and `Tag.tsx`, and use them in all four places. This fits naturally into F4's batch.

### F6. Untested logic in `lib/`

**Problem.** Two modules in `lib/` are logic, not copy, and have little or no unit test:

- `lib/explain-sections.ts` decides what each "What this means" section says about a chart: houses or not, approximate or not, the node signs. It is at 24% line coverage.
- `lib/reading-history.ts` is the back-button restore store, with its 10-entry cap and owner check. It is at 0%.

The copy modules at 0% (`synastry-copy.ts`, `solar-return-copy.ts`) are fine as they are.

**Fix.** Add `lib/explain-sections.test.ts`: a chart without a birth time gives `approximate: true` and no houses section. Add `lib/reading-history.test.ts` using a jsdom `history`: the 11th draft drops the oldest, and another owner's draft is not returned. With both, the `lib/**` threshold (85) can go up again.

### F7. Calculation endpoints without a rate limit

**Problem.** `/api/geocode`, `/api/feedback`, `/api/account` and the reset form are limited per client (`lib/shared-limit.ts`). The calculation routes aren't: `/api/chart`, `/api/transits`, `/api/solar-return`, `/api/synastry` and `/api/birth-details`. Measured locally, one synastry call takes about 10 ms and one solar return about 5 ms, so this is cheap to call but unbounded.

**Why it matters.** A script can spend function time on Vercel. It cannot reach data. Low, because each call is cheap and stores nothing.

**Fix.** One generous shared limit for all five routes, e.g. `createIpLimit("calculate", { windowMs: 60_000, limit: 60 })`, well above what a person clicking through the app does.

## 4. Quick wins

1. F1 step 1: move the two feedback constants out of `lib/schemas.ts`. This takes Zod off `/feedback` in minutes.
2. F3: add the three pages to the axe spec.
3. F5: share `Tag` and `AspectSign`.
4. F7: one shared limit for the calculation routes.
5. F6: two small test files.

## 5. Security summary

- 🟢 **Secrets & config:** no keys in code or git history. `.env*` is ignored and `.env.example` is present. Only the publishable Supabase key is `NEXT_PUBLIC_`, and `next.config.ts` rejects a secret key there. The secret key is used only in `lib/supabase/admin.ts` on the server.
- 🟢 **Dependencies:** `npm audit` reports 0 issues. Third-party actions are pinned to SHAs, and every workflow sets least-privilege `permissions`. Dependabot runs with a 7-day cooldown.
- 🟢 **Authentication & authorization:**
  - RLS covers both tables, with row caps and pgTAP tests.
  - Private pages redirect on the server (`proxy.ts`).
  - `/api/account` checks the session and Origin before deleting one user.
  - Unconfirmed accounts count as signed out.
- 🟢 **Untrusted input:**
  - Every API body is validated.
  - The `next` redirect is limited to site paths (`lib/safe-redirect.ts`).
  - The one `dangerouslySetInnerHTML` is JSON-LD with `<` escaped.
  - The geocode proxy builds its upstream URL from fixed parts.
- 🟢 **Browser hardening:** a nonce CSP on pages, `default-src 'none'` on the API, `nosniff`, `X-Frame-Options: DENY` and `frame-ancestors 'none'`. Auth cookies use `@supabase/ssr` options, and external links have `rel="noopener"`.
- 🟡 **Errors & data exposure:** API errors are generic, and IPs are stored only as keyed hashes. Limits cover sign-in-adjacent and abusable routes, but not the calculation routes (F7).

## 6. Strengths

- **Security in depth for a small app.** A per-request nonce CSP that Playwright checks against a production build, same-origin checks, RLS with row caps, and account deletion done properly.
- **Logic separated from UI.** `lib/natal/`, `lib/transits/` and the copy modules are pure and tested. Components call `lib/supabase/` for every query.
- **Real i18n.** Separate `/es` URLs with `hreflang`, all copy in English and Spanish, and e2e tests in both languages.
- **Resilience.** Rate limits fall back to memory when Upstash fails. Every request has a timeout and a retry state. Supabase outages don't sign people out.
- **Tooling.** CI runs lint, types, coverage with a threshold, guest and signed-in Playwright, pgTAP, CodeQL and a migration-order check.

## 7. Proposed plan

1. **Smaller client bundle (F1):** constants first, then `zod/mini` for the client schemas, with before and after sizes in the PR.
2. **Accessibility coverage (F3):** spec only.
3. **Reading request hook (F2):** one hook, then one view per commit.
4. **Split the big views (F4, F5):** move only, after F2 so the moved code is already the short version.
5. **Tests and a limit (F6, F7):** two test files, then one shared limit.
