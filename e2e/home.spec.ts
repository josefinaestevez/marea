import { localizedHref } from "@/lib/localized-href";
import { expect, test } from "@playwright/test";

for (const example of [
  {
    language: "en",
    locale: "en-US",
    hero: "What’s moving in your sky",
    readings: {
      "/transits": "Your transits",
      "/chart": "Your birth chart",
      "/solar-return": "Your solar return",
      "/synastry": "Synastry",
    },
    readingsLabel: "Readings",
    languageLabel: "Language",
    current: "English",
    other: "Español",
    otherLanguage: "es",
    otherHero: "Qué se mueve en tu cielo",
  },
  {
    language: "es",
    locale: "es-AR",
    hero: "Qué se mueve en tu cielo",
    readings: {
      "/transits": "Tus tránsitos",
      "/chart": "Tu carta natal",
      "/solar-return": "Tu revolución solar",
      "/synastry": "Sinastría",
    },
    readingsLabel: "Lecturas",
    languageLabel: "Idioma",
    current: "Español",
    other: "English",
    otherLanguage: "en",
    otherHero: "What’s moving in your sky",
  },
] as const) {
  test.describe(`Guest home (${example.language})`, () => {
    test.use({ locale: example.locale });

    test("shows the localized home page and a card for each reading", async ({ page }) => {
      const response = await page.goto("/");

      expect(response?.ok()).toBe(true);
      await expect(page.locator("html")).toHaveAttribute("lang", example.language);
      await expect(page.getByRole("heading", { level: 1, name: example.hero })).toBeVisible();
      const cards = page.getByRole("list", { name: example.readingsLabel }).getByRole("link");
      await expect(cards).toHaveCount(Object.keys(example.readings).length);
      for (const [path, name] of Object.entries(example.readings)) {
        const card = cards.filter({ has: page.getByText(name, { exact: true }) });
        await expect(card).toBeVisible();
        await expect(card).toHaveAccessibleName(name);
        await expect(card).toHaveAttribute("href", localizedHref(path, example.language));
      }
    });

    test("fits a 13-inch laptop's browser window without scrolling", async ({ page }) => {
      // A 13-inch MacBook (1440 × 900) leaves about 780px for the page under the browser's toolbars. These tests run
      // without Supabase, so the note under the cards is the one-line "No account needed."; in production a guest's
      // note, with its Create account link, takes two lines (21px more), which the page's smaller bottom padding on
      // wide screens makes room for (#358).
      const height = 780 - 21;
      await page.setViewportSize({ width: 1440, height });
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);

      await expect(page.getByRole("contentinfo")).toBeInViewport({ ratio: 1 });
      expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(height);
    });

    test("switches language from the footer's compact switcher", async ({ page }) => {
      await page.goto("/");
      // A globe and the current code (#359), over a select named by the label, showing the language's name.
      const footer = page.getByRole("contentinfo");
      // The visible code is part of the name.
      const switcher = footer.getByRole("combobox", {
        name: `${example.languageLabel} (${example.language.toUpperCase()})`,
        exact: true,
      });
      await expect(switcher.locator("option:checked")).toHaveText(example.current);
      await expect(footer.getByText(example.language.toUpperCase(), { exact: true })).toBeVisible();

      // A choice before hydration would be lost.
      await page.waitForFunction(() => {
        const select = document.querySelector("footer select");
        return Boolean(select && Object.keys(select).some((key) => key.startsWith("__reactProps")));
      });
      await switcher.selectOption(example.otherLanguage);
      await expect(page.locator("html")).toHaveAttribute("lang", example.otherLanguage);
      await expect(page.getByRole("heading", { level: 1, name: example.otherHero })).toBeVisible();
      await expect(footer.getByRole("combobox").locator("option:checked")).toHaveText(example.other);
    });

    test("waits for Enter before switching language from the keyboard", async ({ page }) => {
      await page.goto("/");
      await page.waitForFunction(() => {
        const select = document.querySelector("footer select");
        return Boolean(select && Object.keys(select).some((key) => key.startsWith("__reactProps")));
      });
      const switcher = page.getByRole("contentinfo").getByRole("combobox");
      await switcher.focus();
      // Arrow keys change a closed select on Windows and Linux; that only picks the language.
      await page.keyboard.press(example.language === "en" ? "ArrowDown" : "ArrowUp");
      await expect(switcher.locator("option:checked")).toHaveText(example.other);
      await expect(page.locator("html")).toHaveAttribute("lang", example.language);
      await expect(page.getByRole("heading", { level: 1, name: example.hero })).toBeVisible();

      await page.keyboard.press("Enter");
      await expect(page.locator("html")).toHaveAttribute("lang", example.otherLanguage);
      await expect(page.getByRole("heading", { level: 1, name: example.otherHero })).toBeVisible();
    });

    test("fits the footer on one line on a phone", async ({ page }) => {
      await page.setViewportSize({ width: 375, height: 812 });
      await page.goto("/");
      const footer = page.getByRole("contentinfo");
      const box = (await footer.boundingBox())!;
      // One row of 44px targets plus the footer's 8px padding top and bottom (and its border).
      expect(box.height).toBeLessThanOrEqual(44 + 16 + 1);
    });
  });
}
