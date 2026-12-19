# SEO audit — 2026-12-19

Scope: the whole site, at `22b4c31`, before launch. Checked against a production build served locally (`next start`), with Lighthouse 12 through `@lhci/cli@0.17.0` (mobile, one run per page). Production `robots.txt` and a private page were also fetched from `phase-sandy.vercel.app` through Vercel, and both match the local build. Not checked: Google's Rich Results Test and the Schema Markup Validator, which this session's network doesn't reach. The JSON-LD was compared with schema.org by hand.

The previous audit (2026-12-14) found S1 to S5. S1 to S4 are fixed (#248 to #251). S5, the custom domain, is still open as #252.

## 1. Snapshot

- **Stack:** Next.js 16 App Router. Metadata comes from `generateMetadata` (`app/layout.tsx`, `lib/page-metadata.ts`), with `app/robots.ts`, `app/sitemap.ts`, `app/manifest.ts`, generated share images (`lib/share-image.tsx`) and JSON-LD through the ui `JsonLd` component.
- **Hosting:** Vercel, at `https://phase-sandy.vercel.app`, the only domain on the project. `mareaastrology.com` is planned but not bought.
- **Public pages:** `/`, `/transits`, `/chart`, `/solar-return`, `/synastry` and `/glossary`, each in English and under `/es`. All 12 URLs are in the sitemap.
- **Private and utility pages:** `/journal` and `/account` send signed-out visitors to `/sign-in` (307), and all three are `noindex, nofollow`. `/my-data` 308s to `/account`. `/feedback`, `/api/` and `/auth/` are disallowed in `robots.txt`.

The technical base is in very good shape, and the reading pages now have their own titles, descriptions, intros and `WebApplication` data. Lighthouse gives 98 to 100 for performance and 100 for SEO and accessibility on every page checked. What's left is the home page, which the animated intro made thin, and the address.

The top 3 limits on being found and shared:

1. **The address is `phase-sandy.vercel.app`** (#252). Every canonical, `hreflang`, sitemap and share URL uses it.
2. **The home page's title is just "Marea Astrology"** (S6).
3. **The guest home shows search engines 76 words** and the readings as bare link names (S7).

## 2. Checklist

- 🟢 **Crawlability:** `robots.txt` has a `Sitemap:` line and blocks `/api/`, `/auth/` and `/feedback`. The sitemap lists the 12 canonical URLs with `hreflang` alternates. Private pages stay crawlable so their `noindex` is read. Nothing needed for rendering is blocked.
- 🟡 **Per-page metadata:** every public page has a unique title and description in both languages, `og:url`, and 1200×630 share images. The home title is the bare brand (S6), and the four reading pages share the logo-only image (S8). `noindex` is exactly on the private, sign-in, feedback and 404 pages.
- 🟢 **Canonical URLs and duplicates:** a canonical in the page's own language on every public page. Trailing slashes and `?lang=` 308 to one form, and `/es/journal`, `/es/account` and `/es/sign-in` 307 to their single address. Preview deployments use their own host (`lib/site-url.ts`).
- 🟢 **Structured data:** `WebSite` on the home page, `WebApplication` (free, `LifestyleApplication`) on the four reading pages, and `DefinedTermSet` on the glossary, with each `DefinedTerm`'s `url` pointing to an anchor that exists. All match the visible content and the page's language.
- 🟢 **Languages (i18n):** `<html lang>` follows the URL. English and Spanish have their own URLs with reciprocal `hreflang` and `x-default`, in the head and in the sitemap. The language cookie only redirects, never changes a URL's content.
- 🟡 **Indexable content:** everything is server-rendered with one `h1` per page. The reading pages have 240 to 300 words with an "About" `h2`, and the glossary is rich. The guest home is thin (S7). No content images; the icons are SVG with `aria-hidden`.
- 🟢 **Page experience:** Lighthouse mobile, local production build:

  | Page        | Performance | LCP   | TBT    | CLS |
  | ----------- | ----------- | ----- | ------ | --- |
  | `/`         | 98          | 0.8 s | 170 ms | 0   |
  | `/transits` | 98          | 0.8 s | 180 ms | 0   |
  | `/es/chart` | 99          | 0.8 s | 140 ms | 0   |
  | `/synastry` | 99          | 0.8 s | 140 ms | 0   |
  | `/glossary` | 100         | 0.9 s | 70 ms  | 0   |

  `/chart` went from 86 to 99 since #250. Unused JavaScript is down to 55 to 83 KiB. Back/forward cache stays off because pages are `no-store`, which the per-request CSP nonce needs; that's a fair trade.

- 🟢 **Links and status codes:** no broken internal links. Unknown routes return 404 with a useful page. Redirects are single hops. The favicon, `icon.svg`, `apple-icon.png` and the manifest are served, and the manifest's description now matches the site's.
- 🟡 **Search Console readiness:** no custom domain yet, and no verification tag (#252).

## 3. Findings

| ID  | Area           | Finding                                                   | Location                                          | Severity | Effort | Issue |
| --- | -------------- | --------------------------------------------------------- | ------------------------------------------------- | -------- | ------ | ----- |
| S5  | Search Console | The production address is still `phase-sandy.vercel.app`  | Vercel domains, `lib/site-url.ts:4`               | Med      | S      | #252  |
| S6  | Metadata       | The home page's title is the bare brand in both languages | `app/page.tsx:18`, `app/layout.tsx:55`            | Med      | S      | #412  |
| S7  | Content        | The guest home is 76 words; readings are bare link names  | `components/HomeView.tsx` (`Intro`)               | Med      | M      | #413  |
| S8  | Metadata       | The four reading pages share the logo-only share image    | `app/opengraph-image.tsx`, `lib/page-metadata.ts` | Low      | S      | #414  |

## 4. Details

### S5. The production address (still open, #252)

Unchanged since the last audit; see #252 for the steps. One addition: `robots.txt` and `sitemap.xml` are prerendered at build time (`○` in the build output), so once the domain is the production domain, redeploy production so they pick up the new `VERCEL_PROJECT_PRODUCTION_URL`. Then verify the domain in Google Search Console by DNS and submit `https://<domain>/sitemap.xml`. Doing this before the site is indexed avoids a site move later.

### S6. The home page's title is the bare brand

**Problem.** `app/page.tsx:18` uses `APP_FULL_NAME` for `og:title` and `twitter:title`, and the layout's `title: APP_FULL_NAME` (`app/layout.tsx:55`) is the `<title>`. In both languages the home page is titled "Marea Astrology", while every other public page has a descriptive title since #248.

**Why it matters.** The title is the strongest on-page signal and the link text in results, and the home page carries most of the site's link weight.

**Fix.** Add a home title to `lib/page-copy.ts` in both languages, brand first, under about 60 characters, and use it for all three tags:

```ts
// before
...socialMetadata(language, APP_FULL_NAME, { url: localizedHref("/", language) }),
// after
const title = `${APP_FULL_NAME}: ${pageCopy[language].homeMetaTitle}`;
return { title: { absolute: title }, ...socialMetadata(language, title, { url: localizedHref("/", language) }), … };
```

Extend `e2e/seo.spec.ts` to check it in both languages.

### S7. The guest home is thin

**Problem.** Since the animated intro (#371, #372), crawlers see the guest home: the `h1`, one paragraph, Start, and "Or go straight to a reading: Your transits · Your birth chart · Your solar return · Synastry". That's 76 words in `<main>` and no `h2`. The one-line description of each reading (`copy.readings[key].description`) appears only after Start or when signed in.

**Why it matters.** With so little text, the home page can rank for little besides the brand, and its links to the readings carry no context.

**Fix.** Keep the intro's first screen as it is. Below it, render the four links as a list with each reading's existing description, server-rendered, under an `h2` such as "What you can read here". It reuses copy that exists. This changes the guest home below the fold, so it needs a design look first.

### S8. One share image for four reading pages

**Problem.** `/transits`, `/chart`, `/solar-return` and `/synastry` use the site-wide image (logo and "Marea", alt "Marea"). Only the glossary has its own image with its title.

**Why it matters.** These are the pages people share. A preview that names the reading reads better and tells the four apart.

**Fix.** Add an `opengraph-image.tsx` to each reading route, like `app/glossary/opengraph-image.tsx` (`shareImage(title)` in the page's language), and pass `image` to `pageMetadata` so the alt text becomes the page title.

## 5. Quick wins

1. **S6:** one copy key in two languages and a few lines in `app/page.tsx`.
2. **S8:** four small files that reuse `shareImage`.
3. **S5:** once the domain is bought, Vercel settings, a redeploy and Search Console.

## 6. Strengths

- Separate English and Spanish URLs with reciprocal `hreflang` and `x-default` in the head and the sitemap, from one list (`PUBLIC_PATHS`), tested in `e2e/seo.spec.ts` and `app/sitemap.test.ts`.
- Private pages redirect signed-out visitors and are `noindex`, while staying crawlable so the tag is read; `/api/` and `/auth/` are blocked.
- Each reading page now has its own title, description, server-rendered "About" section and `WebApplication` data, in both languages.
- Glossary `DefinedTerm`s link to real anchors, and the glossary has a localized share image.
- Lighthouse 98 to 100 for performance, 100 for SEO and accessibility; `/chart` up from 86 to 99.

## 7. Proposed plan

1. **Home metadata and share images (S6, S8):** copy, `app/page.tsx`, four `opengraph-image.tsx` files, tests. One PR, no visible change on the page.
2. **Home content (S7):** a design check, then the list under the intro, in both languages.
3. **Custom domain (S5, #252):** when the domain is bought.
