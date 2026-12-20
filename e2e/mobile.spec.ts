import type { Page } from "@playwright/test";
import { localizedHref } from "@/lib/localized-href";
import { expect, test } from "./fixtures/providers";
import { ReadingsPage } from "./pages/readings";

// iPhone 16 Pro Max (#120). Chromium can't draw iOS Safari's inputs, so this checks the rules that
// override them and that the fields line up.
test.describe("large phone", () => {
  test.use({ viewport: { width: 440, height: 956 }, isMobile: true, hasTouch: true });

  test("Clear time doesn't focus the time field, which would open the picker again (#426)", async ({ page }) => {
    await page.goto("/chart");
    const readings = new ReadingsPage(page, "en");
    await readings.waitForHydration();
    await readings.birthTime.fill("14:30");
    await page.getByRole("button", { name: "Clear time", exact: true }).tap();
    await expect(readings.birthTime).toHaveValue("");
    await expect(readings.birthTime).not.toBeFocused();
    await expect(page.locator(":focus")).toContainText("Birth time");
  });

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
    menu: "Menu",
    last: "Synastry",
  },
  {
    language: "es",
    name: "Nombre (opcional)",
    useDetails: "Usar estos datos",
    results: / y Ana$/,
    keyContacts: "Contactos clave",
    nav: "Principal",
    menu: "Menú",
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

    test("the header's links open from a menu button", async ({ page }) => {
      await page.goto(localizedHref("/transits", example.language));
      // The menu button only works once React has hydrated the page.
      await new ReadingsPage(page, example.language).waitForHydration();
      const menu = page.getByRole("button", { name: example.menu, exact: true });
      const last = page.getByRole("link", { name: example.last, exact: true });
      await expect(menu).toHaveAttribute("aria-expanded", "false");
      await expect(last).toBeHidden();
      await menu.click();
      await expect(menu).toHaveAttribute("aria-expanded", "true");
      const nav = page.getByRole("navigation", { name: example.nav, exact: true });
      await expect(nav).toBeVisible();
      // The readings only: Glossary and Feedback are in the footer (#365).
      await expect(nav.getByRole("link").last()).toHaveText(example.last);
      await expect(last).toBeInViewport();
      expect(await pageWidth(page)).toBe(375);
      await last.click();
      await expect(page).toHaveURL(new RegExp(`${localizedHref("/synastry", example.language)}$`));
    });
  });
}
