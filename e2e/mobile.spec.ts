import type { Page } from "@playwright/test";
import { localizedHref } from "@/lib/localized-href";
import { expect, test } from "./fixtures/providers";
import { ReadingsPage } from "./pages/readings";

// iPhone 16 Pro Max (#120). Chromium can't draw iOS Safari's inputs, so this checks the rules that
// override them and that the fields line up.
test.describe("large phone", () => {
  test.use({ viewport: { width: 440, height: 956 }, isMobile: true, hasTouch: true });

  test("the birth form's fields line up on a large phone", async ({ page }) => {
    await page.goto("/transits");
    const date = page.locator("#birthDate");
    const time = page.locator("#birthTime");
    await expect(date).toBeVisible();

    for (const field of [date, time]) await expect(field).toHaveCSS("appearance", "none");
    const [dateBox, timeBox, placeBox] = await Promise.all(
      [date, time, page.locator("#birthPlace")].map(async (field) => (await field.boundingBox())!)
    );
    expect(timeBox.width).toBe(dateBox.width);
    expect(timeBox.height).toBe(dateBox.height);
    expect(placeBox.height).toBe(dateBox.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(440);
  });
});

const long = "Maximiliana".repeat(7);

for (const example of [
  {
    language: "en",
    name: "Name (optional)",
    useDetails: "Use these details",
    results: / and Ana$/,
    keyContacts: "Key contacts",
    nav: "Main",
    last: "Synastry",
  },
  {
    language: "es",
    name: "Nombre (opcional)",
    useDetails: "Usar estos datos",
    results: / y Ana$/,
    keyContacts: "Contactos clave",
    nav: "Principal",
    last: "Sinastría",
  },
] as const) {
  test.describe(`small phone (${example.language})`, () => {
    test.use({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
    const pageWidth = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth);

    test("a long name in synastry wraps instead of widening the page", async ({ page }) => {
      const readings = new ReadingsPage(page, example.language);
      await page.goto(localizedHref("/synastry", example.language));
      await readings.waitForHydration();
      // The long name goes first, so its summary card shows while the second person is entered.
      await page.getByLabel(example.name).fill(long);
      await readings.fillBirthDetails();
      await page.getByRole("button", { name: example.useDetails, exact: true }).click();
      await expect(page.getByText(long, { exact: true })).toBeVisible();
      expect(await pageWidth(page)).toBe(375);

      await page.getByLabel(example.name).fill("Ana");
      await readings.fillBirthDetails();
      await page.getByRole("button", { name: example.useDetails, exact: true }).click();
      await expect(page.getByRole("heading", { level: 2, name: example.results })).toBeFocused();
      await expect(page.getByRole("region", { name: example.keyContacts })).toBeVisible();
      expect(await pageWidth(page)).toBe(375);
    });

    test("the header nav fades its right edge until it's scrolled to the end", async ({ page }) => {
      await page.goto(localizedHref("/transits", example.language));
      const nav = page.getByRole("navigation", { name: example.nav, exact: true });
      const fade = () => nav.evaluate((el) => getComputedStyle(el).getPropertyValue("--nav-fade"));
      await expect.poll(fade).not.toBe("0px");
      await nav.evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: "instant" }));
      await expect.poll(fade).toBe("0px");
      // scrollLeft is whole pixels, so the last link can stay a fraction of a pixel past the edge.
      await expect(nav.getByRole("link", { name: example.last })).toBeInViewport({ ratio: 0.99 });
    });
  });
}
