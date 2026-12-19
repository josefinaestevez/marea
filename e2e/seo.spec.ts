import { localizedHref, PUBLIC_PATHS } from "@/lib/localized-href";
import { pageCopy } from "@/lib/page-copy";
import { readingAboutCopy } from "@/lib/reading-about-copy";
import { READING_PAGES, type ReadingPage } from "@/lib/structured-data";
import { expect, test } from "./fixtures/providers";
import { APP_FULL_NAME } from "@/lib/brand";

test("robots.txt points to a sitemap whose pages all respond", async ({ request, playwright, baseURL }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /api/");
  expect(robots).toMatch(/^Sitemap: https:\/\/.+\/sitemap\.xml$/m);

  const sitemap = await (await request.get("/sitemap.xml")).text();
  const paths = [...sitemap.matchAll(/<loc>(.+?)<\/loc>/g)].map(([, url]) => new URL(url).pathname);
  for (const path of PUBLIC_PATHS) {
    expect(paths).toContain(path);
    expect(paths).toContain(localizedHref(path, "es"));
  }
  expect(sitemap).toMatch(/<xhtml:link rel="alternate" hreflang="es" href="https:\/\/[^"]+\/es\/glossary" \/>/);
  // Each page as a crawler sees it: without the language cookie a Spanish address would save.
  for (const path of paths) {
    const crawler = await playwright.request.newContext({ baseURL });
    expect((await crawler.get(path, { maxRedirects: 0 })).status(), path).toBe(200);
    await crawler.dispose();
  }
});

test("public pages name their canonical address in each language, and the other language's", async ({ page }) => {
  for (const path of PUBLIC_PATHS) {
    for (const language of ["en", "es"] as const) {
      const address = localizedHref(path, language);
      // As a crawler, without the language cookie the Spanish address saves. Leave the last page first: in a
      // production build its link prefetches to Spanish addresses can still be in flight, and would save the
      // cookie again after it is cleared.
      await page.goto("about:blank");
      await page.context().clearCookies();
      await page.goto(address);
      const href = async (selector: string) =>
        new URL((await page.locator(`head link[${selector}]`).getAttribute("href"))!).pathname;
      expect(await href('rel="canonical"'), address).toBe(address);
      expect(await href('rel="alternate"][hreflang="en"'), address).toBe(path);
      expect(await href('rel="alternate"][hreflang="es"'), address).toBe(localizedHref(path, "es"));
      expect(await href('rel="alternate"][hreflang="x-default"'), address).toBe(path);
    }
  }
});

for (const { language, locale, alt } of [
  { language: "en", locale: "en-US", alt: `Glossary · ${APP_FULL_NAME}` },
  { language: "es", locale: "es-AR", alt: `Glosario · ${APP_FULL_NAME}` },
] as const) {
  test.describe(`Search and share metadata (${language})`, () => {
    test.use({ locale });

    test("home and glossary carry structured data, and the glossary its own share image", async ({ page, request }) => {
      const structuredData = async () =>
        JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);

      await page.goto("/");
      await expect(page).toHaveTitle(`${APP_FULL_NAME}: ${pageCopy[language].meta.home.title}`);
      expect(await structuredData()).toMatchObject({ "@type": "WebSite", inLanguage: language });
      expect(new URL((await structuredData()).url).pathname).toBe(localizedHref("/", language));

      await page.goto("/glossary");
      expect(await structuredData()).toMatchObject({ "@type": "DefinedTermSet", inLanguage: language });
      expect(new URL((await structuredData()).url).pathname).toBe(localizedHref("/glossary", language));
      await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute("content", alt);
      for (const selector of ['meta[property="og:image"]', 'meta[name="twitter:image"]']) {
        const url = new URL((await page.locator(selector).getAttribute("content"))!);
        expect(url.pathname).toBe(localizedHref("/glossary/opengraph-image", language));
        const image = await request.get(url.pathname);
        expect(image.headers()["content-type"]).toBe("image/png");
      }
    });

    // Without JavaScript, as a crawler that doesn't run it reads the page.
    test.describe(() => {
      test.use({ javaScriptEnabled: false });

      test("reading pages have their own description, address, share image, structured data and intro", async ({
        page,
        request,
      }) => {
        const descriptions = new Set<string>();
        for (const [key, path] of Object.entries(READING_PAGES) as [ReadingPage, string][]) {
          const address = localizedHref(path, language);
          await page.context().clearCookies();
          await page.goto(address);

          const description = await page.locator('meta[name="description"]').getAttribute("content");
          expect(description, address).toBe(pageCopy[language].meta[key].description);
          descriptions.add(description!);
          await expect(page.locator('meta[property="og:description"]')).toHaveAttribute("content", description!);
          expect(new URL((await page.locator('meta[property="og:url"]').getAttribute("content"))!).pathname).toBe(
            address
          );
          await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute(
            "content",
            `${pageCopy[language].meta[key].title} · ${APP_FULL_NAME}`
          );
          const image = new URL((await page.locator('meta[property="og:image"]').getAttribute("content"))!).pathname;
          expect(image).toBe(localizedHref(`${path}/opengraph-image`, language));
          expect((await request.get(image)).headers()["content-type"]).toBe("image/png");
          const data = JSON.parse((await page.locator('script[type="application/ld+json"]').textContent())!);
          expect(data, address).toMatchObject({ "@type": "WebApplication", inLanguage: language });
          expect(new URL(data.url).pathname).toBe(address);
          await expect(
            page.getByRole("heading", { level: 2, name: readingAboutCopy[language][key].title })
          ).toBeVisible();
        }
        expect(descriptions.size).toBe(Object.keys(READING_PAGES).length);
      });
    });
  });
}
