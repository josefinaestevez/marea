import { localizedHref } from "@/lib/localized-href";
import { expect, test, type Page } from "@playwright/test";
import { expectNoSeriousViolations } from "./fixtures/axe";

/** The intro's Start, a link to the readings: a first visit on a device opens on it (#366). */
const startButton = (page: Page, name: string) => page.getByRole("link", { name, exact: true });

for (const example of [
  {
    language: "en",
    locale: "en-US",
    hero: "What’s moving in your sky",
    start: "Start",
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

    test("opens on the intro, and Start shows a card for each reading", async ({ page }) => {
      const response = await page.goto("/");

      expect(response?.ok()).toBe(true);
      await expect(page.locator("html")).toHaveAttribute("lang", example.language);
      await expect(page.getByRole("heading", { level: 1, name: example.hero })).toBeVisible();
      const list = page.getByRole("list", { name: example.readingsLabel });
      await expect(list).toHaveCount(0);

      await startButton(page, example.start).click();
      // Focus follows to the new heading, for keyboard and screen reader users.
      await expect(page.getByRole("heading", { level: 1, name: example.choose })).toBeFocused();
      const cards = list.getByRole("link");
      await expect(cards).toHaveCount(Object.keys(example.readings).length);
      for (const [path, name] of Object.entries(example.readings)) {
        const card = cards.filter({ has: page.getByText(name, { exact: true }) });
        await expect(card).toBeVisible();
        await expect(card).toHaveAccessibleName(name);
        await expect(card).toHaveAttribute("href", localizedHref(path, example.language));
      }

      // Later visits on this device open on the readings.
      await page.reload();
      await expect(page.getByRole("heading", { level: 1, name: example.choose })).toBeVisible();
      await expect(startButton(page, example.start)).toHaveCount(0);
      await expect(cards).toHaveCount(Object.keys(example.readings).length);
    });

    test("keeps the readings on Back from a reading opened after Start", async ({ page }) => {
      await page.goto("/");
      await startButton(page, example.start).click();
      await page.getByRole("link", { name: example.readings["/chart"], exact: true }).click();
      await expect(page).toHaveURL(localizedHref("/chart", example.language));
      // Back replays the server's first answer, the intro; the cookie set since overrules it.
      await page.goBack();
      await expect(page.getByRole("heading", { level: 1, name: example.choose })).toBeVisible();
      await expect(startButton(page, example.start)).toHaveCount(0);
    });

    test.describe("without JavaScript", () => {
      test.use({ javaScriptEnabled: false });

      test("Start still leads to the readings, as a crawler follows it", async ({ page }) => {
        await page.goto("/");
        await startButton(page, example.start).click();
        await expect(page.getByRole("heading", { level: 1, name: example.choose })).toBeVisible();
        const cards = page.getByRole("list", { name: example.readingsLabel }).getByRole("link");
        await expect(cards).toHaveCount(Object.keys(example.readings).length);
        await expect(cards.first()).toHaveAttribute("href", localizedHref("/transits", example.language));
      });
    });

    test("shows the readings at once after Start with reduced motion, without serious axe violations", async ({
      page,
    }, testInfo) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await startButton(page, example.start).click();
      await expect(page.getByRole("heading", { level: 1, name: example.choose })).toBeFocused();
      await expectNoSeriousViolations(page, testInfo, `home readings (${example.language})`);
    });

    test("fits a 13-inch laptop's browser window without scrolling, before and after Start", async ({ page }) => {
      // A 13-inch MacBook (1440 × 900) leaves about 780px for the page under the browser's toolbars. These tests run
      // without Supabase, so the note under the cards is the one-line "No account needed."; in production a guest's
      // note, with its Create account link, takes two lines (21px more), which the page's smaller bottom padding on
      // wide screens makes room for (#358).
      const height = 780 - 21;
      await page.setViewportSize({ width: 1440, height });
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);
      for (const view of ["intro", "readings"]) {
        if (view === "readings") {
          await startButton(page, example.start).click();
          await expect(page.getByRole("heading", { level: 1, name: example.choose })).toBeVisible();
        }
        await expect(page.getByRole("contentinfo"), view).toBeInViewport({ ratio: 1 });
        expect(await page.evaluate(() => document.documentElement.scrollHeight), view).toBeLessThanOrEqual(height);
      }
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
