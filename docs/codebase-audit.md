# Codebase audit — 2026-12-19

Scope: whole project, at `847b6e3` (main after #396). The previous audit (2026-12-14) is in this file's history; its findings F1 to F7 are all fixed: Zod Mini in the browser, `useReadingRequest`, axe on every page, the synastry and solar return views split up, `Tag` and `AspectSign` shared, tests for `explain-sections` and `reading-history`, and the shared calculation limit.

## 1. Snapshot

Marea Astrology: Next.js 16.5 (App Router), React 19, TypeScript strict, Tailwind v4 with `@josefinaestevez/ui` 0.13, Supabase with RLS, Upstash rate limits, Resend for feedback, Vitest, Playwright and pgTAP. About 53k tracked lines without the lockfile (30k in `app/`, `components/` and `lib/` outside tests). Type check and build pass, lint passes with 2 warnings, `npm audit` reports 0 vulnerabilities, all 1,232 Vitest tests pass, and line coverage of `lib/` and `app/api/` is 91.7%. There is no AI left: "Gemini" is only the zodiac sign. The code is in good shape; the weak spots are where the week's redesigns landed: the component that runs the three reading pages kept growing (751 to 985 lines), and the guest-sky hand-over (#385) copied the guest-save module instead of sharing it.

What an interviewer would notice:

- **Good:** security well beyond a portfolio's usual: a nonce CSP checked against a production build, RLS with row caps proven in pgTAP, rate limits on every API route, and the Supabase client never downloaded for guests.
- **Good:** accessibility is tested, not promised: axe runs on every page in both languages, signed in and out.
- **Bad:** `components/TransitsView.tsx` is the first file to open for the readings, and it is a 985-line component named for one of the three pages it runs.
- **Bad:** the README still says `TODO: retake both screenshots`, and the screenshots show the old name and the removed AI button.

## 2. Findings

Each finding is filed as an issue, labelled P2: #398 to #406 (F1 to F9).

| ID  | Area          | Finding                                                                                  | Location                                                   | Severity | Effort |
| --- | ------------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------- | -------- | ------ |
| F1  | Presentation  | README has a TODO, old screenshots and stale facts                                       | `README.md:9,11,52`, `docs/images/`, `CLAUDE.md`           | Med      | S      |
| F2  | Architecture  | `TransitsView` runs all three reading pages in 985 lines, with the reset written 4 times | `components/TransitsView.tsx`                              | Med      | L      |
| F3  | Security      | Supabase's leaked password protection is off                                             | Supabase Auth settings                                     | Med      | S      |
| F4  | Duplication   | The guest-sky hand-over is a copy of the guest-save hand-over                            | `lib/guest-sky-handover.ts`, `lib/pending-save.ts`         | Low      | S      |
| F5  | Tooling       | Lint warnings don't fail CI, and two are in the tree                                     | `lib/explain-sections.ts:8`, `lib/profiles.test.ts:3`      | Low      | S      |
| F6  | Architecture  | `JournalView.tsx` holds the list, paging, deletion and the saved-reading page            | `components/JournalView.tsx` (678 lines)                   | Low      | M      |
| F7  | Testing       | Two untested branches with real behaviour                                                | `lib/transits/format.ts:31`, `lib/supabase/profiles.ts:82` | Low      | S      |
| F8  | Accessibility | Focus targets mix `focus:outline-none` and `outline-hidden`                              | 13 places, e.g. `TransitsView.tsx:838`, `HomeView.tsx:262` | Low      | S      |
| F9  | Observability | No analytics or performance data at all                                                  | none                                                       | Low      | S      |

## 3. Details

### F1. The README is the stalest file in the repo (#398)

**Problem.**

- `README.md:11` reads `TODO: retake both screenshots. They show the app as Phase, with the old theme and the AI summary button that was removed in #238.` The two images under it are those screenshots.
- `README.md:9` links `phase-sandy.vercel.app` as **Live**. That's still the right address until the custom domain (#252), but it carries the old name.
- `README.md:52` says ui **0.12**; the app is on 0.13.
- `CLAUDE.md` says the Gemini summaries were removed in **#234**; it was #238 (as the README says).

**Why it matters.** The README is the first thing an interviewer opens, and a visible TODO with screenshots of another app's name says "unfinished" before the code gets a chance.

**Fix.** Run `/readme`, retake `docs/images/transits.png` and `chart.png` from the current app (desktop, English), drop the TODO, and correct the PR number in `CLAUDE.md`.

### F2. One 985-line component runs the three reading pages (#399)

**Problem.** `components/TransitsView.tsx` is the layout component for `/transits`, `/chart` and `/solar-return`. Its name says transits. It holds 20 `useState` calls and 4 functions that each reset or restore the same set of fields by hand (`restoreKept` at line 315, `handleFormSubmit` at 348, `handleReset` at 474 and `restoreScreen` at 556):

```ts
setPageState("results");
setSubmittedData(reading.birthData);
setSubmittedName(reading.name);
setSubmittedForSelf(reading.forSelf);
setSubmittedProfile(reading.submittedProfile);
setResultProfile(reading.resultProfile);
```

A new field on the submission has to be added in all four, and missing one is a stale-state bug that only shows after Back or a sign-in. `handleFormSubmit` also takes seven positional parameters (`data, active, fromForm, refocus, same, newEntry, settings`), so its call sites read as `handleFormSubmit(data, form.activeProfile, true, undefined, undefined, undefined, settings)` (line 802).

**Why it matters.** It's the heart of the app, it grew 30% since the last audit, and it's where an interviewer would ask "walk me through what happens on submit".

**Fix.** Behaviour unchanged:

1. Rename it `ReadingsView` (the hooks are already in `components/readings/`).
2. Keep the submitted reading as one object, so restoring is one call:

```ts
// before: five setters in four places
// after
type Submitted = { birthData: BirthData; name?: string; forSelf: boolean; profile: Profile | null; resultProfile?: string };
const [submitted, setSubmitted] = useState<Submitted | null>(null);
setSubmitted(fromDraft(reading)); // restoreScreen, restoreKept
setSubmitted(null); // handleReset
```

3. Give `handleFormSubmit` an options object: `submit(data, { active, from: "form", refocus, same, newEntry, settings })`.

### F3. Leaked password protection is off (#400)

**Problem.** Supabase's security advisor on the `phase` project reports `auth_leaked_password_protection`: sign-up and password changes don't check the password against HaveIBeenPwned. Accounts can use email and password (`components/account/SignInForm.tsx`).

**Why it matters.** It's the only open advisor warning, and credential stuffing with known-leaked passwords is the commonest attack on email-and-password sign-in. The app already handles the `weak_password` error (`components/account/SignInSettings.tsx:188`), so turning it on needs no code.

**Fix.** Supabase dashboard → Authentication → Providers → Email → "Prevent use of leaked passwords" ([docs](https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection)). Supabase offers it on paid plans; if the project is on the free plan, note it as a known gap in `SECURITY.md` instead. Check that the sign-up and reset forms show `passwordRejected` for it.

### F4. Two copies of the same hand-over store (#401)

**Problem.** `lib/guest-sky-handover.ts` (#385) repeats `lib/pending-save.ts` (#348) almost line for line: `storage()`, `returnPathWith…`, `without…Param`, `store…`, `readStored…` with the same lapse check, `forgetStored…` and `dropLapsed…`. Only the key, the query parameter and the payload schema differ.

**Why it matters.** The two must keep the same privacy rules (one hour, removed on use, removed on the next visit once lapsed). A fix to one, for example the `storedAt <= now` check, has to be remembered in the other.

**Fix.** One small factory in `lib/handover.ts`, with both modules built on it and their tests kept:

```ts
export function createHandover<T>({ key, param, ttlMs, schema }: HandoverOptions<T>) {
  return { returnPath, withoutParam, store, read, take, forget, dropLapsed };
}
export const skyHandover = createHandover({ key: "pendingSky", param: "keep_sky", ttlMs: HOUR, schema: storedSkySchema });
```

### F5. Lint warnings don't fail CI (#402)

**Problem.** `npm run lint` passes with two warnings: an unused `Planet` import in `lib/explain-sections.ts:8` and an unused `NEW_PROFILE` in `lib/profiles.test.ts:3`. CI runs `eslint .`, which only fails on errors, so warnings pile up unseen.

**Fix.** Remove the two imports and make the script `eslint . --max-warnings 0`.

### F6. `JournalView.tsx` is two pages in one file (#403)

**Problem.** 678 lines: the list (`ReadingList`, `ReadingPage` with paging, filters, deletion and its focus handling) and the saved reading page (`SavedReading`, `SavedSolarReturn`, `SavedSynastry`). `components/journal/` exists but holds only `entry.tsx`.

**Fix.** Move `ReadingPage` to `components/journal/ReadingList.tsx` and the saved-reading components to `components/journal/SavedReading.tsx`; `JournalView` keeps choosing between them. No behaviour change.

### F7. Two untested branches with real behaviour (#404)

**Problem.**

- `transitWhen` (`lib/transits/format.ts:31`) has a branch for a saved reading opened on another day ("on Dec 18, 3:40 PM"), untested, and it reads `new Date()` inside a formatter, so the result depends on when the test runs.
- `saveSolarReturnPlace` (`lib/supabase/profiles.ts:82-94`) is the one profile write without a test.

**Fix.** Pass `today` into `transitWhen` (the caller has it) and test both branches; add a `saveSolarReturnPlace` test beside the other profile writes, with the same mock client.

### F8. Two ways to hide the focus outline (#405)

**Problem.** The headings that receive focus after a step (`tabIndex={-1}`) use `focus:outline-none` in 10 places and `outline-hidden` in 3 (the new home's titles). In Tailwind v4 these differ: `outline-hidden` keeps a transparent outline that Windows' high-contrast mode shows; `outline-none` removes it entirely.

**Fix.** Use `outline-hidden` everywhere (it's the v4 equivalent of v3's `outline-none`). The headings aren't controls, so the impact is small; the value is one convention.

### F9. No analytics or performance data (#406)

**Problem.** There is no Vercel Web Analytics, Speed Insights or other analytics. The CSP allows scripts only from the app and the Vercel preview toolbar, so nothing else could load either. There is no way to know how many people use the app, which readings they open, or how fast pages are on real phones.

**Why it matters.** Before buying the domain and before the iOS app, usage is the evidence for what to build next. In an interview, "here is what people actually use" is a strong answer.

**Fix.** Add Vercel Web Analytics (`@vercel/analytics`, cookieless, no consent banner needed) and Speed Insights (`@vercel/speed-insights`), both served from the app's own origin (`/_vercel/...`), so the CSP's `'self'` already covers them; confirm with `npm run test:e2e:csp`. Enable both on the Vercel project, mention them in the README (the app has no privacy page; worth adding one with them), and send no birth details or names as event data. The Hobby plan's free allowance is enough for this traffic.

## 4. Quick wins

1. F3: turn on leaked password protection (a dashboard switch).
2. F5: remove two imports, add `--max-warnings 0`.
3. F1: retake the screenshots and fix the README.
4. F8: one find-and-replace.
5. F9: two packages and a dashboard switch.

## 5. Security summary

- 🟢 **Secrets & config:** no keys in code, history or the browser bundle. `.env*` is ignored and `.env.example` is present. Only the publishable Supabase key is `NEXT_PUBLIC_`; the secret key is used only in `lib/supabase/admin.ts`.
- 🟢 **Dependencies:** `npm audit` reports 0 issues. Third-party actions are pinned to SHAs, every workflow sets least-privilege `permissions`, and Dependabot is on (patch updates waiting: `next` 16.5.3, `@supabase/supabase-js` 2.120.1). TypeScript 7 is out; staying on 6 for now is reasonable.
- 🟡 **Authentication & authorization:** RLS on both tables with owner-only policies and row caps, tested in pgTAP; private pages checked in `proxy.ts`; account deletion checks the session server-side. Leaked password protection is off (F3).
- 🟢 **Untrusted input:** every API body goes through Zod (`lib/validation.ts`, `lib/schemas.ts`); stored hand-overs are parsed on read; `next` is checked by `lib/safe-redirect.ts`; no `dangerouslySetInnerHTML`; the feedback email is plain text.
- 🟢 **Browser hardening:** a nonce CSP on pages, `default-src 'none'` on the API, `nosniff`, `frame-ancestors 'none'`; auth cookies through `@supabase/ssr`; external links `rel="noopener"`.
- 🟢 **Errors & data exposure:** API errors are generic, logs carry no birth details, and every route is rate limited (calculations 60 a minute, images 10, feedback and deletion 5 per 10 minutes). Guest details stay in memory except the two one-hour hand-overs she chose.

## 6. Strengths

- **Security in depth for a small app:** the CSP, RLS proven in pgTAP, rate limits shared across instances with a memory fallback, and the Supabase client only loaded for people with a session (#250).
- **Pure, tested logic:** `lib/natal/`, `lib/transits/` and the copy modules are plain functions at 91.7% line coverage; components get data through `lib/supabase/` and `useReadingRequest`, never by building queries.
- **Real bilingual site:** `/es` addresses with `hreflang`, all copy in both languages, and browser tests in both.
- **Accessibility as a test:** axe on every page and step, focus moved on purpose after each screen change, reduced motion respected.
- **Tooling:** lint, types, coverage threshold, guest and signed-in Playwright, a production CSP check, pgTAP, CodeQL and a migration-order check in CI.

## 7. Proposed plan

1. **Quick fixes** (F3, F5, F8): one PR plus a dashboard switch.
2. **README refresh** (F1): `/readme` and new screenshots.
3. **Analytics** (F9): its own PR, after she decides she wants it.
4. **Hand-over store** (F4) and **tests** (F7): one small refactor PR.
5. **Readings component** (F2), then **journal split** (F6): one PR each, behaviour unchanged, full e2e run.
