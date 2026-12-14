# SEO audit — 2026-12-14

Scope: the whole site, at `8e5cfb8`. Checked against a production build served locally (`next start`), with Lighthouse 12 through `@lhci/cli@0.17.0`. Production robots.txt and a private page were checked on `phase-sandy.vercel.app`, and both match the local build. Not checked: Google's Rich Results Test and the Schema Markup Validator, because this session's network doesn't reach them. The JSON-LD was compared with schema.org's definitions by hand.

## 1. Snapshot

- **Stack:** Next.js 16 App Router. Metadata comes from `generateMetadata` (`app/layout.tsx`, `lib/page-metadata.ts`), with `app/robots.ts`, `app/sitemap.ts`, `app/manifest.ts`, generated share images and JSON-LD through `components/JsonLd.tsx`.
- **Hosting:** Vercel, at `https://phase-sandy.vercel.app`.
- **Public pages:** `/`, `/transits`, `/chart`, `/solar-return`, `/synastry` and `/glossary`, each in English and under `/es`. That is 12 URLs, and all 12 are in the sitemap.
- **Private and utility pages:** `/journal`, `/my-data`, `/sign-in`, `/feedback` and `/auth/*` are `noindex` or disallowed.

The technical side is very good:

- canonical links and `hreflang` (with `x-default`) on every public page, in the head and in the sitemap
- 308 redirects for old `?lang=` links and trailing slashes, and a real 404
- `noindex` exactly where it belongs
- Lighthouse SEO 100 and accessibility 100 on every page checked

What holds the site back is content and identity, not crawlability.

The top 3 limits on being found and shared:

1. **The four reading pages say almost nothing before they are used.** Each is a form with 60 to 75 words, the same description and a one-word title.
2. **Every page shares one meta description,** so search results and link previews look the same for every page.
3. **The site lives at `phase-sandy.vercel.app`,** the old name on a free subdomain, while the app is now Marea Astrology.

## 2. Checklist

- 🟢 **Crawlability:** `robots.txt` has a `Sitemap:` line and blocks `/api/`, `/auth/` and `/feedback`. The sitemap lists the 12 canonical public URLs with `hreflang` alternates. The private pages stay crawlable so their `noindex` can be read, and nothing needed for rendering is blocked.
- 🟡 **Per-page metadata:** every page has a unique `<title>`, `metadataBase` is set, the share images are 1200×630 with alt text, and `noindex` is correct. But one description serves every page, three reading titles are one word, and `og:url` is missing (S1).
- 🟢 **Canonical URLs and duplicates:** every public page has a canonical in its own language. Trailing slashes and `?lang=` 308 to one form, and preview deployments use their own host (`lib/site-url.ts`).
- 🟡 **Structured data:** `WebSite` on the home page and `DefinedTermSet` with `DefinedTerm`s on the glossary. Both match the visible content. The reading pages have none (S4).
- 🟢 **Languages (i18n):** `<html lang>` follows the URL. English and Spanish have separate URLs with reciprocal `hreflang` and `x-default`, and the language cookie only redirects visitors, never changes a URL's content.
- 🟡 **Indexable content:** everything is server-rendered with one `h1` per page and logical headings. The home page (4 h2s) and the glossary are rich, but the reading pages are thin (S2). Links are descriptive, and the images that carry meaning have alt text (the chart wheels are SVG).
- 🟡 **Page experience:** these are Lighthouse mobile scores against the local production build.

  | Page           | Performance | LCP   | TBT    |
  | -------------- | ----------- | ----- | ------ |
  | `/`            | 99          | 0.8 s | 120 ms |
  | `/glossary`    | 99          | 0.9 s | 110 ms |
  | `/es/synastry` | 94          | 0.8 s | 280 ms |
  | `/chart`       | 86          | 0.8 s | 550 ms |

  CLS is 0 everywhere. The reading pages carry about 200 KiB of unused JavaScript (S3). Back/forward cache is off because pages are `no-store`, which the per-request CSP nonce requires.

- 🟢 **Links and status codes:** no broken internal links on the pages checked. Unknown routes return 404 with a useful page. Redirects are single hops. The favicon, `icon.svg`, `apple-icon.png` and the manifest are all served.
- 🟡 **Search Console readiness:** the domain is a free-host subdomain under the old name (S5). There is no verification meta tag. DNS verification needs a custom domain, so on `vercel.app` it would be the HTML-tag method.

## 3. Findings

| ID  | Area            | Finding                                                                        | Location                                                                       | Severity | Effort |
| --- | --------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ | -------- | ------ |
| S1  | Metadata        | One description for every page; one-word titles on three reading pages         | `lib/page-metadata.ts:9`, `app/(readings)/*/page.tsx:4`, `app/manifest.ts:9`   | Med      | S      |
| S2  | Content         | The four reading pages are a form and 60 to 75 words                           | `/transits`, `/chart`, `/solar-return`, `/synastry`                            | Med      | M      |
| S3  | Page experience | Reading pages ship about 200 KiB of unused JavaScript (TBT 550 ms on `/chart`) | `/chart`, `/synastry` (Lighthouse `unused-javascript`)                         | Low      | M      |
| S4  | Structured data | No structured data on the reading pages                                        | `app/(readings)/*/page.tsx`, `app/synastry/page.tsx`, `lib/structured-data.ts` | Low      | S      |
| S5  | Search Console  | The production address is `phase-sandy.vercel.app`                             | `lib/site-url.ts:4`, Vercel domains                                            | Med      | S      |

## 4. Details

### S1. One description for every page, and one-word titles

**Problem.** `socialMetadata` uses `pageCopy[language].siteDescription` for every page (`lib/page-metadata.ts:9`). That gives `/`, `/chart`, `/solar-return`, `/glossary` and the rest the same meta, Open Graph and Twitter description. Three titles are also just the section name: "Transits · Marea Astrology", "Birth chart · …" and "Solar return · …". Synastry already does better with "Synastry: compare two birth charts". `og:url` isn't set, and the manifest still describes the transits-only app ("Today's planetary transits against your natal chart").

**Why it matters.** Google often shows the meta description as the snippet. Identical descriptions make the pages look like duplicates, and a shared `/chart` link previews the same as the home page. Titles carry the most ranking weight on a page, and "Birth chart" alone doesn't say it's a free calculator.

**Fix.** Give `pageMetadata` a `description` per page from the copy modules (English and Spanish), and pass `url` to `openGraph`:

```ts
// app/(readings)/chart/page.tsx
export const generateMetadata = pageMetadata((language) => pageCopy[language].birthChartMetaTitle, false, {
  canonical: "/chart",
  description: (language) => pageCopy[language].birthChartMetaDescription,
});
// e.g. "Free birth chart: where each planet was when you were born" /
// "See your planets, houses and key aspects, in plain language. No account needed."
```

Update the manifest description to match the home page's.

### S2. Thin reading pages

**Problem.** Before the form is submitted, `/transits`, `/chart` and `/solar-return` have 61 to 74 words in `<main>`: the heading, one line, field labels and the button. `/synastry` has 137 words. The help text and the results appear only after a calculation, on the client.

**Why it matters.** These four pages are the ones people search for ("birth chart calculator", "carta natal gratis", "solar return chart"). With so little text, search engines can't tell them apart from any other form, and they may rank below the glossary.

**Fix.** Add a short, server-rendered section below each form, in the voice guide's tone and in both languages:

- what the reading is (reuse the `lib/glossary.ts` definition, as `/synastry` already does)
- what you'll see (Big Three, key aspects, houses)
- whether you need a birth time
- that it's free and private

Two or three short paragraphs and an `h2` are enough. Keep it in the copy modules, and link to the glossary terms.

### S3. Unused JavaScript on the reading pages

**Problem.** Lighthouse reports about 200 KiB of unused JavaScript on `/chart` and `/es/synastry`, against 103 KiB on `/` and `/glossary`. The largest pieces are:

- the Supabase client chunk, 72 of 82 KiB unused for a guest
- the full Zod build that `/codebase-audit` F1 describes

`/chart` scores 86 on mobile, with 550 ms of Total Blocking Time.

**Why it matters.** Core Web Vitals (INP) are a ranking signal on mobile, and these are the pages people arrive at from search.

**Fix.**

1. Apply codebase-audit F1 (`zod/mini` on the client).
2. Load the Supabase client only when it's needed: the account menu or a save. Use a dynamic `import()` inside `lib/supabase/browser.ts`'s first call, so guests never download it.
3. Run Lighthouse on `/chart` again to confirm.

### S4. No structured data on the reading pages

**Problem.** Only `/` (`WebSite`) and `/glossary` (`DefinedTermSet`) have JSON-LD. The four reading pages are free web tools with none.

**Fix.** Add a `WebApplication` to each reading page in `lib/structured-data.ts`, in the page's language. It is valid schema.org and fits a free calculator. It doesn't earn a rich result by itself, but it states clearly what the page is.

```ts
{
  "@context": "https://schema.org",
  "@type": "WebApplication",
  "name": "Birth chart · Marea Astrology",
  "url": "https://…/chart",
  "applicationCategory": "LifestyleApplication",
  "operatingSystem": "Any",
  "inLanguage": "en",
  "offers": { "@type": "Offer", "price": "0", "priceCurrency": "USD" }
}
```

Validate it with the Rich Results Test once it is deployed.

### S5. The production address is the old name on a free host

**Problem.** The site is served at `phase-sandy.vercel.app`. It's the fallback in `lib/site-url.ts:4`, and every canonical, `hreflang`, sitemap and share-image URL uses it. The app is now Marea Astrology, and #224 plans the rename before the iOS launch.

**Why it matters.** A custom domain (e.g. a `marea…` one) is yours to keep. It can be verified in Search Console by DNS, and it reads as a real product in shared links and in an interview. Moving later means a site move with 308s and a Search Console change of address. Doing it before the site is indexed costs nothing.

**Fix.**

1. Add the custom domain in Vercel, and make it the production domain. `VERCEL_PROJECT_PRODUCTION_URL` then follows, so canonicals and the sitemap update without code.
2. Redirect `phase-sandy.vercel.app` to it with a 308 (Vercel's domain redirect).
3. Change the fallback in `lib/site-url.ts` and the README link.
4. Verify the domain in Google Search Console by DNS, and submit `/sitemap.xml`.

This needs a domain purchase, so it's your call. Track it with #224.

## 5. Quick wins

1. **S1:** per-page descriptions and fuller titles, plus the manifest text. Copy only, both languages.
2. **S4:** `WebApplication` JSON-LD on the four reading pages.
3. **S5:** once the domain is decided, it's a Vercel setting plus one line of code.

## 6. Strengths

- Separate English and Spanish URLs with reciprocal `hreflang` and `x-default` in both the head and the sitemap, generated from one list (`PUBLIC_PATHS`), and tested in `e2e/seo.spec.ts` and `app/sitemap.test.ts`.
- Private pages stay crawlable so their `noindex` can be read, while `/api/` and `/auth/` are blocked, which is the textbook approach.
- Old `?lang=` links and trailing slashes 308 to one canonical form, and unknown routes return a real 404.
- Preview deployments use their own host for metadata, so previews never claim the production canonical.
- Generated 1200×630 share images (a localized one for the glossary), JSON-LD with `<` escaped, and Lighthouse SEO and accessibility at 100.

## 7. Proposed plan

1. **Metadata copy (S1):** descriptions and titles in `page-copy.ts` and the other copy modules, `pageMetadata` taking a description, `og:url`, and the manifest. One commit with a test in `lib/page-metadata.test.ts`.
2. **Reading page intros (S2):** one server component, with copy in both languages, used on the four pages.
3. **Structured data (S4):** `readingAppData()` in `lib/structured-data.ts` with a unit test.
4. **Lighter reading pages (S3):** after codebase-audit F1, lazy-load the Supabase client.
5. **Custom domain (S5):** Vercel settings, then a one-line code change, then Search Console.
