import { APP_NAME, INSTAGRAM_URL } from "@/lib/brand";
import { localizedHref } from "@/lib/localized-href";
import type { Page } from "@playwright/test";
import { expectNoSeriousViolations } from "./fixtures/axe";
import { expect, test } from "./fixtures/providers";
import { ReadingsPage } from "./pages/readings";

/** The intro's Start (#366, #374): a link to the transits that asks for the details in place. */
const startButton = (page: Page, name: string) => page.getByRole("link", { name, exact: true });

/** Start only asks for the details in place once React has hydrated it; before that it's a plain link. */
async function waitForStart(page: Page) {
  await page.waitForFunction(() => {
    const start = document.querySelector("main a[href$='/transits']");
    return Boolean(start && Object.keys(start).some((key) => key.startsWith("__reactProps")));
  });
}

for (const example of [
  {
    language: "en",
    locale: "en-US",
    hero: "What’s moving in your sky",
    start: "Start",
    fine: "Free, and no account needed.",
    details: "First, your birth details",
    submit: "See my sky",
    sky: "Your sky",
    bigThree: "Your Sun, Moon and Ascendant",
    sun: "Sun Gemini",
    keep: "Keep your sky",
    keepLink: "Create a free account",
    change: "Change my details",
    forget: "Forget my details",
    addTime: "Add a birth time to see it",
    transitsTitle: /^Your transits for /,
    secondPerson: "Second person",
    yourName: "Your name",
    person1: "Person 1",
    name: "Name",
    useDetails: "Use these details",
    results: "Ada and Leo",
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
    details: "Primero, tus datos de nacimiento",
    submit: "Ver mi cielo",
    sky: "Tu cielo",
    bigThree: "Tu Sol, tu Luna y tu Ascendente",
    sun: "Sol Géminis",
    keep: "Guarda tu cielo",
    keepLink: "Crear una cuenta gratuita",
    change: "Cambiar mis datos",
    forget: "Olvidar mis datos",
    addTime: "Añade tu hora para verlo",
    transitsTitle: /^Tus tránsitos (para|del|de) /,
    secondPerson: "Segunda persona",
    yourName: "Tu nombre",
    person1: "Persona 1",
    name: "Nombre",
    useDetails: "Usar estos datos",
    results: "Ada y Leo",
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

    test("asks for the details once after Start, then shows your sky with the readings", async ({ page }, info) => {
      const response = await page.goto("/");
      expect(response?.ok()).toBe(true);
      await expect(page.locator("html")).toHaveAttribute("lang", example.language);
      await expect(page.getByRole("heading", { level: 1, name: example.hero })).toBeVisible();
      // A guest can skip the details and go straight to a reading.
      const skip = page.getByRole("navigation", { name: example.readingsLabel }).getByRole("link");
      await expect(skip).toHaveCount(4);
      for (const [path, name] of Object.entries(example.readings)) {
        await expect(skip.filter({ hasText: name })).toHaveAttribute("href", localizedHref(path, example.language));
      }

      const form = new ReadingsPage(page, example.language);
      await waitForStart(page);
      await startButton(page, example.start).click();
      await expect(page.getByRole("heading", { level: 1, name: example.details })).toBeFocused();
      await form.fillBirthDetails();
      await page.getByRole("button", { name: example.submit, exact: true }).click();

      await expect(page.getByRole("heading", { level: 1, name: example.sky })).toBeFocused();
      const bigThree = page.getByRole("list", { name: example.bigThree }).getByRole("listitem");
      await expect(bigThree).toHaveCount(3);
      await expect(bigThree.first()).toContainText(example.sun.split(" ")[1]);
      const cards = page.getByRole("list", { name: example.readingsLabel }).getByRole("link");
      await expect(cards).toHaveCount(Object.keys(example.readings).length);
      for (const [path, name] of Object.entries(example.readings)) {
        const card = cards.filter({ has: page.getByText(name, { exact: true }) });
        await expect(card).toHaveAccessibleName(name);
        await expect(card).toHaveAttribute("href", localizedHref(path, example.language));
      }
      // These tests run without accounts, so there's no account to offer for keeping the details (the signed-in
      // tests cover that card).
      await expect(page.getByRole("heading", { level: 2, name: example.keep })).toHaveCount(0);
      await expectNoSeriousViolations(page, info, `your sky (${example.language})`);

      // A reading opens on the results, without the form.
      await cards.filter({ has: page.getByText(example.readings["/transits"], { exact: true }) }).click();
      await expect(page.getByRole("heading", { level: 1, name: example.transitsTitle })).toBeVisible();
      await expect(form.birthDate).toBeHidden();

      // Back home, the sky is still there.
      await page.goBack();
      await expect(page.getByRole("heading", { level: 1, name: example.sky })).toBeVisible();

      // Synastry starts with them as the first person: only the second person's details are asked for.
      await cards.filter({ has: page.getByText(example.readings["/synastry"], { exact: true }) }).click();
      await expect(page.getByRole("heading", { level: 2, name: example.secondPerson })).toBeVisible();
      await expect(form.birthDate).toHaveCount(1);
      // They can't be "You" in the reading ("You's Sun"): they can give their name, or are "Person 1" (#383).
      const ownName = page.getByRole("textbox", { name: new RegExp(`^${example.yourName}`) });
      await expect(ownName).toHaveValue("");
      await expect(ownName).toHaveAttribute("placeholder", example.person1);
      await ownName.fill("Ada");
      await page.getByRole("textbox", { name: new RegExp(`^${example.name}`) }).fill("Leo");
      await form.fillBirthDetails("1985-01-02", "");
      await page.getByRole("button", { name: example.useDetails, exact: true }).click();
      await expect(page.getByRole("heading", { level: 2, name: example.results })).toBeVisible();
      await page.goBack();

      // A reload clears it (memory only).
      await page.reload();
      await expect(page.getByRole("heading", { level: 1, name: example.hero })).toBeVisible();
    });

    test("changes and forgets the details", async ({ page }) => {
      await page.goto("/");
      const form = new ReadingsPage(page, example.language);
      await waitForStart(page);
      await startButton(page, example.start).click();
      await form.fillBirthDetails();
      await page.getByRole("button", { name: example.submit, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: example.sky })).toBeVisible();

      await page.getByRole("button", { name: example.change, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: example.details })).toBeFocused();
      await expect(form.birthDate).toHaveValue("1990-06-15");
      await form.birthDate.fill("1990-12-15");
      await page.getByRole("button", { name: example.submit, exact: true }).click();
      await expect(page.getByRole("list", { name: example.bigThree }).getByRole("listitem").first()).not.toContainText(
        example.sun.split(" ")[1]
      );

      await page.getByRole("button", { name: example.forget, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: example.hero })).toBeVisible();
    });

    test("counts the details and your sky once each in the analytics (#447)", async ({ page }) => {
      // The analytics only render on Vercel: stand in for the function their script defines.
      await page.addInitScript(() => {
        const calls: unknown[] = [];
        Object.assign(window, { vaCalls: calls, va: (...call: unknown[]) => calls.push(call) });
      });
      const counted = () => page.evaluate(() => (window as unknown as { vaCalls: unknown[] }).vaCalls);
      const view = (step: string) => {
        const path = `${example.language === "es" ? "/es" : ""}${step}`;
        return ["pageview", { route: path, path }];
      };
      await page.goto("/");
      const form = new ReadingsPage(page, example.language);
      await waitForStart(page);
      expect(await counted()).toEqual([]);
      await startButton(page, example.start).click();
      await expect.poll(counted).toEqual([view("/your-details")]);
      await form.fillBirthDetails();
      await page.getByRole("button", { name: example.submit, exact: true }).click();
      await expect.poll(counted).toEqual([view("/your-details"), view("/your-sky")]);

      // Changing the details and coming back to the sky isn't a new visit to either step.
      await page.getByRole("button", { name: example.change, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: example.details })).toBeVisible();
      await page.goBack();
      await expect(page.getByRole("heading", { level: 1, name: example.sky })).toBeVisible();
      expect(await counted()).toEqual([view("/your-details"), view("/your-sky")]);
    });

    test("doesn't count the sky for details given on a reading's own form (#447)", async ({ page }) => {
      await page.addInitScript(() => {
        const calls: unknown[] = [];
        Object.assign(window, { vaCalls: calls, va: (...call: unknown[]) => calls.push(call) });
      });
      await page.goto("/");
      const form = new ReadingsPage(page, example.language);
      await waitForStart(page);
      await startButton(page, example.start).click();
      await expect(page.getByRole("heading", { level: 1, name: example.details })).toBeVisible();
      await page.goBack();
      await page.getByRole("link", { name: example.readings["/chart"], exact: true }).click();
      await expect(page).toHaveURL(/\/chart$/);
      await form.fillBirthDetails();
      await form.submit("chart");
      await expect(form.chartGlance).toBeVisible();
      await page.locator("header").getByRole("link", { name: APP_NAME }).first().click();
      await expect(page.getByRole("heading", { level: 1, name: example.sky })).toBeVisible();
      const path = `${example.language === "es" ? "/es" : ""}/your-details`;
      expect(await page.evaluate(() => (window as unknown as { vaCalls: unknown[] }).vaCalls)).toEqual([
        ["pageview", { route: path, path }],
      ]);
    });

    test("without a birth time, the Ascendant's ask opens the details on the time field (#384)", async ({ page }) => {
      await page.goto("/");
      const form = new ReadingsPage(page, example.language);
      await waitForStart(page);
      await startButton(page, example.start).click();
      await form.fillBirthDetails("1990-06-15", "");
      await page.getByRole("button", { name: example.submit, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: example.sky })).toBeVisible();

      await page.getByRole("button", { name: example.addTime, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: example.details })).toBeVisible();
      await expect(form.birthTime).toBeFocused();
      await form.birthTime.fill("14:30");
      await page.getByRole("button", { name: example.submit, exact: true }).click();
      // With the time, the Ascendant has a sign, and the ask is gone.
      await expect(page.getByRole("heading", { level: 1, name: example.sky })).toBeVisible();
      await expect(page.getByRole("list", { name: example.bigThree }).getByRole("listitem")).toHaveCount(3);
      await expect(page.getByRole("button", { name: example.addTime, exact: true })).toHaveCount(0);
    });

    test("Back and Forward step between the intro, the details and your sky (#377)", async ({ page }) => {
      await page.goto(localizedHref("/glossary", example.language));
      await page.goto("/");
      const home = page.url();
      const form = new ReadingsPage(page, example.language);
      await waitForStart(page);
      await startButton(page, example.start).click();
      await expect(page.getByRole("heading", { level: 1, name: example.details })).toBeVisible();

      // Back returns to the intro, on the home page, and Forward to the form.
      await page.goBack();
      await expect(page.getByRole("heading", { level: 1, name: example.hero })).toBeVisible();
      expect(page.url()).toBe(home);
      await page.goForward();
      await expect(page.getByRole("heading", { level: 1, name: example.details })).toBeVisible();

      await form.fillBirthDetails();
      await page.getByRole("button", { name: example.submit, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: example.sky })).toBeVisible();

      // Change my details is a step of its own: Back returns to the sky.
      await page.getByRole("button", { name: example.change, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: example.details })).toBeVisible();
      await page.goBack();
      await expect(page.getByRole("heading", { level: 1, name: example.sky })).toBeVisible();
      expect(page.url()).toBe(home);

      // From the sky, Back leaves the home page: the form isn't a step to return to once it's done.
      await page.goBack();
      await expect(page).toHaveURL(new RegExp(`${localizedHref("/glossary", example.language)}$`));
    });

    test("a reload on Change my details doesn't bring the form back later", async ({ page }) => {
      await page.goto("/");
      const form = new ReadingsPage(page, example.language);
      await waitForStart(page);
      await startButton(page, example.start).click();
      await form.fillBirthDetails();
      await page.getByRole("button", { name: example.submit, exact: true }).click();
      await page.getByRole("button", { name: example.change, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: example.details })).toBeVisible();

      // The reload clears the details and opens on the intro; the entry it's on opens nothing any more, so
      // finishing the form again lands on the sky, not back on that form.
      await page.reload();
      await waitForStart(page);
      await startButton(page, example.start).click();
      await form.fillBirthDetails();
      await page.getByRole("button", { name: example.submit, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: example.sky })).toBeVisible();
      await expect(page.getByRole("heading", { level: 1, name: example.details })).toHaveCount(0);
    });

    test.describe("without JavaScript", () => {
      test.use({ javaScriptEnabled: false });

      test("Start opens the transits", async ({ page }) => {
        await page.goto("/");
        await startButton(page, example.start).click();
        await expect(page).toHaveURL(new RegExp(`${localizedHref("/transits", example.language)}$`));
      });
    });

    test("shows the intro without serious axe violations, with reduced motion", async ({ page }, info) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("/");
      await expect(page.getByRole("heading", { level: 1, name: example.hero })).toBeVisible();
      await expectNoSeriousViolations(page, info, `home (${example.language})`);
    });

    test("fills a 13-inch laptop's browser window with the intro", async ({ page }) => {
      // A 13-inch MacBook (1440 × 900) leaves about 780px for the page under the browser's toolbars.
      await page.setViewportSize({ width: 1440, height: 780 });
      await page.goto("/");
      await page.evaluate(() => document.fonts.ready);
      await expect(startButton(page, example.start)).toBeInViewport({ ratio: 1 });
      await expect(page.getByText(example.fine, { exact: true })).toBeInViewport({ ratio: 1 });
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

    for (const width of [360, 390]) {
      test(`fits the footer on one line on a ${width}px phone`, async ({ page }) => {
        // 360px, the narrowest common Android width; smaller text and gaps there make room for Privacy (#419).
        await page.setViewportSize({ width, height: 800 });
        await page.goto("/");
        const footer = page.getByRole("contentinfo");
        const box = (await footer.boundingBox())!;
        // One row of 44px targets plus the footer's 8px padding top and bottom (and its border).
        expect(box.height).toBeLessThanOrEqual(44 + 16 + 1);
        // The Instagram icon joins that row from 390px, named in the page's language (#431).
        const instagram = footer.getByRole("link", {
          name: `${APP_NAME} ${example.language === "en" ? "on" : "en"} Instagram`,
        });
        if (width < 390) return await expect(instagram).toBeHidden();
        await expect(instagram).toHaveAttribute("href", INSTAGRAM_URL);
        // Inside the footer's one row, wherever the page scrolls it to.
        const icon = (await instagram.boundingBox())!;
        expect(icon.y).toBeGreaterThanOrEqual(box.y);
        expect(icon.y + icon.height).toBeLessThanOrEqual(box.y + box.height);
        expect(icon.x + icon.width).toBeLessThanOrEqual(width);
      });
    }
  });
}
