# Marea Astrology

[![CI](https://github.com/josefinaestevez/marea/actions/workflows/ci.yml/badge.svg)](https://github.com/josefinaestevez/marea/actions/workflows/ci.yml)

An astrology reflection app (formerly Phase): your birth chart, today's transits, your solar return and how two charts meet, in plain language, in English and Spanish. For people who are curious about astrology and don't speak its jargon.

## Demo

**Live:** https://mareaastrology.com/

![Today's transits: a transit to a natal planet, with its written reading, timing and houses](docs/images/transits.png)

![Birth chart: the SVG wheel with planets, houses and aspect lines, and the Wheel / Table switch](docs/images/chart.png)

## What it does

- **Home** (`/`): a guest gets a short animated intro and one Start button, gives their birth details once, and sees Your sky: their Sun, Moon and Ascendant and a line for each reading, which then all open with those details. A signed-in reader sees Your day instead: today's date, their Big Three, their strongest transits, the readings and their latest saved ones (`components/HomeView.tsx`, `components/home/`).
- **Transits** (`/transits`): today's aspects from the moving planets to your natal planets. The three main themes come first, ranked by how slow the moving planet is, how central the natal planet is, the aspect and how close to exact (`rankTransits` in the astrology package); the rest wait behind one toggle. Each has a short line, a written reading in plain words (what's happening, how it may feel, something to try, how long it lasts; `lib/transit-reading-copy.ts`), the moving planet's sign now and, with a birth time, the birth house it's passing through and the one the natal planet sits in, in the reader's house system, what the two planets can mean together (the pair texts the birth chart uses), and its timing: building or fading, when it's exact, when it ends, and whether the planet is turning around (worked out by the astrology package). Above the cards, a two-chart wheel puts the moving planets around the natal ones, with each transit drawn as a line (`components/readings/TransitWheel.tsx`, on the `BiWheel` the solar return and synastry use), then Your energy for the day: which planets carry the day, how easy or tense it leans, what is building or fading, what is slow or quick and, on your own reading, a question for the day. One How to read a transit sits above the cards, and one Glossary for this reading, with every term the cards use, closes the page (`lib/transits/terms.ts`).
- **Birth chart** (`/chart`): the SVG wheel first, or, with the Wheel / Table switch under it, a table of the placements and an aspect grid with orbs (`components/readings/ChartTable.tsx`; the choice is kept on the device and also applies to the solar return's own chart); then At a glance: the Sun, Moon and Ascendant, each with its reading, the chart ruler, the element and modality balance, any stellium or hemisphere emphasis and, on your own chart, a question to sit with; then, under Go deeper, the planets, each with one line from its role, sign and house and a tag for its dignity; the lunar nodes, Ascendant and Midheaven; houses in six systems; and the aspects: up to five key aspects with what each can mean, any aspect patterns (T-square, grand trine, grand cross), then every aspect. An icon in the results bar, beside Change details, shares the chart on a phone or tablet (where it can share files) and downloads it on a computer, as a 1080×1920 PNG for a phone or a story: the wheel, the name, birth date, time and place, and the Big Three (`POST /api/chart/image`, drawn with `next/og` in `lib/chart-image.tsx`; nothing is stored).
- **What this means**: every section opens an explanation built from the glossary: what it is, how to read it and why it matters.
- **Solar return** (`/solar-return`): the chart for the moment the Sun returns to its natal longitude in a year you pick, cast for the birthplace or another place. Laid out like the birth chart: its own wheel (or table) first, then the year at a glance: the year's Ascendant with its reading, the ruler of the year, the angular planets, the houses the year leans on (or, without them, the year's Moon), the element and modality balance and, on your own return, a question to sit with; then, under Go deeper, its planets (with one How to read this list, worded for the year), houses and aspects. A switch reads it against the birth chart instead: a bi-wheel, its highlights, where the return's angles and planets fall in the birth houses, and its aspects to the birth planets, each with what it can mean. Signed-in readers can save each year and place to the journal.
- **Synastry** (`/synastry`): two birth charts compared, for saved people or details typed in. It shows:
  - up to five key contacts, ranked by the planets, the aspect and how tight it is (leaving out the outer-planet contacts a generation shares)
  - a bi-wheel, and the aspects between the two charts grouped by theme (attraction, communication, support, friction)
  - each person's planets in the other's houses and on the other's Ascendant or Midheaven
  - each person's element and modality balance
  - the composite chart, the relationship as one chart

  Each aspect has a short written meaning (`lib/interpretations/`). Nothing is stored unless a signed-in reader saves the comparison, which keeps both names and charts but not the places.

- **A question for today**: a curated reflection question (English and Spanish, no AI) chosen from your strongest transit; not shown on someone else's reading.
- **Glossary** (`/glossary`) and **feedback** form (`/feedback`).
- **Optional accounts**: save birth details for yourself and others, keep transit readings, solar returns and synastries in **My journal** (`/journal`), and manage the account on **Your account** (`/account`, formerly My data at `/my-data`, which redirects there): your own birth details, saved people, how you sign in with a password change, and what's stored, where **Delete my account** also closes the account itself (`DELETE /api/account`, which deletes the Supabase Auth user with the secret key; their rows go with it by `on delete cascade`). Opening either signed out leads to a sign-in page (`/sign-in`) that comes back to the page after signing in.
- English and Spanish. The public pages have a Spanish address under `/es` (`/es/chart`, `/es/glossary`, …) with `hreflang` links between the two; the signed-in pages keep one address and follow the saved choice. Everything except accounts and feedback works with no environment variables. There is no AI text (see [Technical decisions](#technical-decisions)).

Transits are meant for reflection, not prediction.

## Stack

- Next.js 16 (App Router), React 19, TypeScript (strict)
- Tailwind CSS 4
- [`@josefinaestevez/astrology`](https://github.com/josefinaestevez/astrology) for the calculations and chart wheels (positions from [astronomy-engine](https://github.com/cosinekitty/astronomy)), `geo-tz` for birthplace time zones, Open-Meteo geocoding (GeoNames) for place search
- Supabase (auth and Postgres with row-level security), optional
- Upstash Redis for rate limits shared across instances, optional
- Resend for feedback email, optional
- Zod Mini for validation (`lib/zod.ts`); Vitest, Playwright and pgTAP for tests
- Hosted on Vercel, with [Vercel Web Analytics](https://vercel.com/docs/analytics) and [Speed Insights](https://vercel.com/docs/speed-insights) for anonymous page views and load times (no cookies; query strings and journal ids are stripped; the guest home's steps after Start count as `/your-details` and `/your-sky`, which aren't real addresses; rendered only on Vercel deployments, enabled in the project's Analytics and Speed Insights tabs)

## Built with my libraries

- [`@josefinaestevez/ui`](https://github.com/josefinaestevez/ui) 0.14: the theme, with this app's night, bone and tide palette set on its colour roles in `app/globals.css` and Newsreader as the display face, and shared components (header with its phone menu, footer and its compact language switcher (a globe and the current code, so the footer fits one line on a phone), buttons, cards, dialogs, fields, checkboxes and radios, the place search's combobox, disclosures, loading states, toasts, 404), shared with Veyra.
- [`@josefinaestevez/astrology`](https://github.com/josefinaestevez/astrology) 0.2: the engine, taken out of this app: birth charts, transits with their timing, solar returns, synastry and composite charts, and the SVG wheels (`ChartWheel`, `BiWheel`), coloured through the `--astrology-*` variables in `app/globals.css`. It returns data only: every word is written here.
- [`@josefinaestevez/auth`](https://github.com/josefinaestevez/auth) 0.3: the server side of sign-in, shared with Veyra: the session refresh in `proxy.ts`, the auth callback, the session cookies' options and the check of return paths. The browser client and the sign-in window are this app's own, so guests don't download the Supabase client.

## Getting started

You need Node.js 26 (see `.nvmrc`) and npm.

```bash
npm install
npm run dev      # http://localhost:3000
npm run build    # production build, then npm start
```

All environment variables are optional. Copy `.env.example` to `.env.local` to set them.

| Variable                                             | Without it                                                                                                                                                                   |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`                           | No accounts (needs both Supabase variables)                                                                                                                                  |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`               | Only a publishable key (`sb_publishable_…`) passes the build                                                                                                                 |
| `SUPABASE_SECRET_KEY`                                | The account page doesn't offer **Delete my account** (the route answers `503`); server only, a secret key (`sb_secret_…`) from **Settings → API Keys**, never `NEXT_PUBLIC_` |
| `RESEND_API_KEY`                                     | Sending feedback fails with `503`                                                                                                                                            |
| `FEEDBACK_TO_EMAIL`                                  | Same; it's the inbox that receives feedback                                                                                                                                  |
| `FEEDBACK_FROM_EMAIL`                                | Feedback is sent from Resend's test sender, which only delivers to the Resend account's own address; set it to an address on a domain verified in Resend                     |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Rate limits are counted per instance; on Vercel the Upstash integration sets `KV_REST_API_URL` and `KV_REST_API_TOKEN`, which also work                                      |
| `NEXT_PUBLIC_KOFI_URL`                               | No tip jar link in the footer                                                                                                                                                |
| `NEXT_PUBLIC_APPLE_SIGN_IN`                          | No **Continue with Apple** button; set to `1` once the Apple provider is set up ([docs/sign-in-with-apple.md](docs/sign-in-with-apple.md))                                   |

### Accounts (optional)

In the Supabase project:

1. Keep **Confirm email** on (Authentication → Sign In / Providers → Email) and enable the [Google provider](https://supabase.com/docs/guides/auth/social-login/auth-google) and the Apple provider ([setup and renewal](docs/sign-in-with-apple.md); its client secret expires every 6 months). Until its confirmation link is opened, an email and password account gets no session: sign-up says to check the inbox, signing in says the email isn't confirmed yet, and both offer to send the email again.
2. For each origin (local, production, previews), add `<origin>/auth/callback**` and `<origin>/auth/recovery` to the Redirect URLs. The `**` is required, because the callback carries the page to return to in its query string.
3. Keep the default confirmation and reset-password email links. They must be opened in the browser that asked for them.
   The built-in mailer sends only a few emails an hour and isn't meant for production: set up custom SMTP under **Authentication → Emails → SMTP Settings** (for example Resend, which the feedback form already uses), raise the email limit under **Authentication → Rate Limits**, and update the privacy page if the provider changes.
4. Apply the migrations with the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started), never through the SQL Editor:

```bash
supabase login
supabase link --project-ref <project-ref>
supabase db push --remote --dry-run   # review
supabase db push --remote
```

That is for setting up your own project. After that, [`db-migrate.yml`](.github/workflows/db-migrate.yml) applies new migrations when they merge to `main` (see [Database migrations](#database-migrations)).

The migrations in [`supabase/migrations/`](supabase/migrations/) create the readings and saved-people tables, their row-level security, `marea_delete_my_data()` and per-account limits (500 readings, 100 people). Every table references `auth.users` with `on delete cascade`, so deleting an account needs no function of its own; keep that true for new tables.

`supabase/config.jsonc` is for the local test stack only: don't run `supabase config push`.

## Scripts and checks

| Command                 | What it does                                                            |
| ----------------------- | ----------------------------------------------------------------------- |
| `npm run lint`          | ESLint                                                                  |
| `npm run format:check`  | Prettier (`npm run format` fixes)                                       |
| `npm run typecheck`     | `tsc --noEmit`                                                          |
| `npm test`              | Vitest: pure logic in `lib/`, API routes                                |
| `npm run test:coverage` | Same, failing if `lib/` line coverage drops below 90%                   |
| `npm run test:e2e`      | Playwright guest flows in English and Spanish, with axe checks          |
| `npm run test:e2e:csp`  | The CSP spec against a production build (`next dev` relaxes the policy) |
| `npm run test:e2e:auth` | Playwright signed-in flows, checking the database as well               |
| `npm run test:db`       | pgTAP: row-level security, constraints and functions                    |
| `npm run build`         | Production build                                                        |

Before the browser tests, once per Playwright version: `npx playwright install --only-shell chromium`. The guest tests need no accounts or keys, and stub place search and email.

The database and signed-in tests need Docker and the Supabase CLI, and only ever touch a local stack:

```bash
supabase db start        # for test:db
npm run supabase:start   # for test:e2e:auth
supabase stop            # when done
```

[CI](.github/workflows/ci.yml) runs lint, format check, type check, coverage and build on pull requests and on pushes to `main` (except documentation-only pushes). The database and browser tests run on pull requests: the database tests only when `supabase/`, `package.json`, the lockfile, `ci.yml` or `scripts/check-migrations.sh` changes, the browser tests unless only documentation changes, and not on drafts. In CI the browser tests run against a production build with four workers (`E2E_PRODUCTION=1` does the same locally), so the guest run covers the production Content-Security-Policy too. A [weekly job](.github/workflows/links.yml) checks the Markdown links, [`supabase-keepalive.yml`](.github/workflows/supabase-keepalive.yml) calls `marea_keepalive()` through the production Supabase REST API twice a day so the Free plan doesn't pause the project for inactivity (it needs the repository secrets `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`, the production values of the two `NEXT_PUBLIC_SUPABASE_` variables), and [`project-status.yml`](.github/workflows/project-status.yml) moves an issue to In progress on the project board when it's assigned or a PR that closes it opens.

### Database migrations

New migrations reach the hosted database on their own: `db-migrate.yml` runs `supabase db push` when a change to `supabase/migrations/` merges to `main`. Run by hand from the Actions tab, it only lists what would run unless you tick **Apply**. Vercel deploys the code at the same time, in either order, so:

- A migration goes in its own PR, merged (and applied) before the PR with code that needs it.
- It must also work with the code already live: add columns, tables or constraints the old code tolerates first, and remove things in a later PR.
- A migration already on `main` is never edited; add a new one, dated after the latest on `main`. The database job checks both on every PR (`scripts/check-migrations.sh`), and `db-migrate.yml` checks again before applying, so update a migration PR's branch before merging it.

It reads one secret from the Production environment (**Settings → Environments → Production**, deployment branches limited to `main`): `SUPABASE_DB_URL`, the **Session pooler** connection string (port 5432) from the project's **Connect** dialog, with the database password filled in and URL-encoded. GitHub's runners have no IPv6, which the direct database host needs.

## Project structure

```
app/                 routes; (readings)/ holds /transits, /chart and /solar-return, synastry/ the Synastry page, api/ the route handlers
proxy.ts             serves /es addresses from the same routes, in Spanish (lib/language-routing.ts), sets each page's nonce CSP, and sends signed-out visitors of private pages to sign in (lib/private-pages.ts)
components/          React components and hooks; ReadingsView.tsx runs the three readings pages, with its pieces in readings/; home/, journal/, synastry/ and account/ for those screens
lib/                 pure logic and copy
  natal/             the houses' areas of life, in words
  transits/          the package's transits with their words, behind index.ts
  readings/          requests and formatting for the readings pages
  supabase/          client, config and all database queries
e2e/                 Playwright specs; signed-in/ runs against local Supabase
supabase/            migrations, pgTAP tests, local config
types/               shared types
docs/                runbooks, audit reports (codebase-audit.md, seo-audit.md) and QA reports in qa/
```

## Technical decisions

**Positions are calculated on the server, from a library rather than an API.** `@josefinaestevez/astrology` runs in the route handlers, so there's no key, quota or ephemeris in the client bundle; the browser uses only the parts that read a finished chart (views, balance, patterns, wheels). The trade-off is owning the astrology maths: the package checks its houses, angles and nodes against Swiss Ephemeris output on reference charts. It throws a `RangeError` for input that can't be right, so `lib/validation.ts` refuses that first (a birth time needs a place picked from the list, for its time zone). Transits sit behind `lib/transits/index.ts`; if a calculation throws, the app says so and offers to try again.

**Rate limits hold across instances when they can.** Place search, feedback, account deletion, the password-reset form and the calculation routes are limited per client (the five calculation routes share one budget). With Upstash Redis configured the counts are shared across serverless instances; without it, or when it is down, each instance counts in memory, so a store outage loosens the limits instead of breaking the page ([runbook](docs/rate-limits.md)).

**Authorization lives in the database.** The browser talks to Supabase with a publishable key, and row-level security decides what each account can touch; per-account caps are a database trigger, because a client-side limit could be skipped. That's why the policies and functions have their own tests (`supabase/tests/`).

**Spanish has its own addresses, from the same pages.** `proxy.ts` serves `/es/chart` from the `/chart` route and passes the language on in a request header, so there's no `[lang]` folder and the readings pages keep one shared layout. Links go through `localizedHref` (`lib/localized-href.ts`), and each public page names its address in both languages (`hreflang`, sitemap) with English as the default. A visitor who saved Spanish, or whose browser asks for it first, is sent from an English address to the Spanish one; crawlers send neither, so they see English and find Spanish through the links. Opening a Spanish address, or an old `?lang=` link (which moves permanently to the `/es` address), saves that language, so pages with one address, sign-out and the 404 follow it. The trade-off: the router sees the two addresses as one route, so the language switcher replaces the history entry and refreshes the layouts, and Back or Forward to an address whose language isn't the one on screen reloads it.

**Private pages redirect on the server, the rest stay put.** `proxy.ts` asks Supabase Auth about the session only for the pages in `lib/private-pages.ts` (the journal and the account page) and the sign-in page: a signed-out visitor gets a 307 to `/sign-in?next=…`, a signed-in one on the sign-in page goes on to `next`, and `next` is only followed when it is a path on the site. When Auth can't answer (offline, 5xx, rate limited), the page loads and decides, so an outage doesn't send signed-in readers to sign in. Saving on a public page keeps the sign-in window, so the reader stays where they are. Same as Veyra's. An account whose email isn't confirmed counts as signed out (`sessionState()`), as a backstop: the guard is the **Confirm email** setting itself, since with it off Supabase marks new accounts confirmed at sign-up, and row-level security checks only `auth.uid()`.

**The readings are written from rules, not generated.** Every text, from the Big Three to the synastry meanings, is hand-written copy put together from the chart (`lib/interpretations/`, `lib/big-three.ts`, `lib/glossary.ts`). The Gemini summaries were removed in #238 once the readings explained themselves, because they had become the costly part: timeouts and quota caps, a data disclosure, stubs in every browser test, and text that could drift from the voice. The trade-off: no free-form summary of a whole chart. The last AI version is commit `be4beb0`.

**Birth data is kept only when asked.** Guests' details stay in memory: not in the URL, a cookie or browser storage, so a reload clears them. The home page asks a guest for them once and every reading in that visit opens with them; it offers an account to keep them. That button is the one exception: it keeps them in the browser, removed once used or at the next visit after an hour (it can't remove itself if the site is never opened again), so the new account's page opens with them filled in, even after Google, Apple or a confirmation email (#385). A saved reading stores positions and a short fingerprint of the birth details, not the details. The trade-off: positions still reveal the birth date, so **Delete my data** removes readings too.

Other things worth knowing:

- Birth dates from 1800 to today at the birthplace. Local times before 1970 are best-effort, because time-zone data is incomplete.
- Without a birth time, local noon is assumed, houses and angles are hidden (in a solar return too, whatever the place), and results that depend on the Moon are marked ≈.
- Placidus and Koch fall back to Whole Sign beyond the polar circles.
- Aspect orbs in the birth chart are 8° (6° for sextiles), 10° (7°) with the Sun or Moon; aspect patterns count only aspects within 8°. Transits use 3° (2° for sextiles), and 2° for Uranus, Neptune and Pluto.
- Place search runs as the reader types (after a short pause), cached and rate-limited per client; Open-Meteo's geocoding API is free for non-commercial use with attribution (CC BY 4.0).
- Pages get a Content-Security-Policy with a fresh nonce on every request from `proxy.ts`, so only the scripts and inline styles Next.js renders run; the other security headers, and a lock-down policy for the API, come from `next.config.ts`. Both are built in `lib/security-headers.ts`.

## Contributing and security

User-facing copy follows the [voice and tone guide](https://github.com/josefinaestevez/veyra/blob/main/docs/voice.md), shared with Veyra.

See [CONTRIBUTING.md](CONTRIBUTING.md) and [SECURITY.md](SECURITY.md).

## License

[MIT](LICENSE) © 2026 Josefina Estevez
