import { localizedHref } from "@/lib/localized-href";
import { expect, test, type Page } from "@playwright/test";
import { expectNoSeriousViolations } from "./fixtures/axe";

/** The intro's Start, a link down to the readings (#366, #372). */
const startButton = (page: Page, name: string) => page.getByRole("link", { name, exact: true });

for (const example of [
  {
    language: "en",
    locale: "en-US",
    hero: "What’s moving in your sky",
    start: "Start",
    fine: "Free, and no account needed.",
    choose: "Where would you like to start?",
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
    start: "Empezar",
    fine: "Gratis y sin necesidad de cuenta.",
    choose: "¿Por dónde quieres empezar?",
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

    test("opens on the intro on every visit, with a card for each reading below it", async ({ page }) => {
      const response = await page.goto("/");

      expect(response?.ok()).toBe(true);
      await expect(page.locator("html")).toHaveAttribute("lang", example.language);
      await expect(page.getByRole("heading", { level: 1, name: example.hero })).toBeVisible();
      const heading = page.getByRole("heading", { level: 2, name: example.choose });
      // The readings start below the first screen (#372).
      await expect(heading).not.toBeInViewport();
      const cards = page.getByRole("list", { name: example.readingsLabel }).getByRole("link");
      await expect(cards).toHaveCount(Object.keys(example.readings).length);
      for (const [path, name] of Object.entries(example.readings)) {
        const card = cards.filter({ has: page.getByText(name, { exact: true }) });
        await expect(card).toHaveAccessibleName(name);
        await expect(card).toHaveAttribute("href", localizedHref(path, example.language));
      }

      // Start scrolls down to them, and focus follows for keyboard and screen reader users.
      await startButton(page, example.start).click();
      await expect(heading).toBeFocused();
      await expect(heading).toBeInViewport();
      await expect(cards.first()).toBeInViewport();

      // The next visit opens on the intro again.
      await page.reload();
      await expect(page.getByRole("heading", { level: 1, name: example.hero })).toBeVisible();
      await expect(startButton(page, example.start)).toBeInViewport();
    });

    test.describe("without JavaScript", () => {
      test.use({ javaScriptEnabled: false });

      test("Start still jumps to the readings", async ({ page }) => {
        await page.goto("/");
        await startButton(page, example.start).click();
        await expect(page).toHaveURL(/#readings$/);
        await expect(page.getByRole("heading", { level: 2, name: example.choose })).toBeInViewport();
      });
    });

    test("moves to the readings at once with reduced motion, without serious axe violations", async ({
      page,
    }, testInfo) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await startButton(page, example.start).click();
      const heading = page.getByRole("heading", { level: 2, name: example.choose });
      await expect(heading).toBeFocused();
      await expect(heading).toBeInViewport();
      await expectNoSeriousViolations(page, testInfo, `home (${example.language})`);
    });

    test("fills a 13-inch laptop's browser window with the intro", async ({ page }) => {
      // A 13-inch MacBook (1440 × 900) leaves about 780px for the page under the browser's toolbars.
      await page.setViewportSize({ width: 1440, height: 780 });
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);
      await expect(startButton(page, example.start)).toBeInViewport({ ratio: 1 });
      await expect(page.getByText(example.fine, { exact: true })).toBeInViewport({ ratio: 1 });
      await expect(page.getByRole("heading", { level: 2, name: example.choose })).not.toBeInViewport();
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
