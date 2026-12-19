import type { Page } from "@playwright/test";
import { localizedHref } from "@/lib/localized-href";
import { expectNoSeriousViolations } from "./fixtures/axe";
import { expect, test } from "./fixtures/providers";
import { ReadingsPage } from "./pages/readings";

/** Opens every closed toggle on the page, so the text behind it is checked too. */
async function openAllDetails(page: Page) {
  await page
    .locator("details:not([open]) > summary")
    .evaluateAll((summaries) => summaries.forEach((summary) => (summary as HTMLElement).click()));
  await expect(page.locator("details:not([open])")).toHaveCount(0);
}

for (const example of [
  {
    language: "en",
    locale: "en-US",
    home: "What’s moving in your sky",
    transits: "Your transits for today",
    chart: "Your birth chart",
    transitResults: "Your natal positions",
    chartResults: "Planets and nodes",
    journal: "My journal",
    account: "Your account",
    addTime: "Add birth time",
    glossary: "Glossary",
    feedback: "Feedback",
    privacy: "Privacy",
    explain: /^(What this means|How to read a transit|How to read this list)/,
    solarReturn: "Your solar return",
    moment: "Moment of the return",
    against: "Against my birth chart",
    compareTitle: "The year against the birth chart",
    synastry: "Synastry",
    second: "Second person",
    name: "Name (optional)",
    useDetails: "Use these details",
    comparison: "Ana and Leo",
  },
  {
    language: "es",
    locale: "es-AR",
    home: "Qué se mueve en tu cielo",
    transits: "Tus tránsitos de hoy",
    chart: "Tu carta natal",
    transitResults: "Tus posiciones natales",
    chartResults: "Planetas y nodos",
    journal: "Mi diario",
    account: "Tu cuenta",
    addTime: "Añadir hora de nacimiento",
    glossary: "Glosario",
    feedback: "Comentarios",
    privacy: "Privacidad",
    explain: /^(Qué significa esto|Cómo leer un tránsito|Cómo leer esta lista)/,
    solarReturn: "Tu revolución solar",
    moment: "Momento del retorno",
    against: "Frente a mi carta natal",
    compareTitle: "El año frente a la carta natal",
    synastry: "Sinastría",
    second: "Segunda persona",
    name: "Nombre (opcional)",
    useDetails: "Usar estos datos",
    comparison: "Ana y Leo",
  },
] as const) {
  test.describe(`Accessibility (${example.language})`, () => {
    // Without motion, so axe checks the home page's intro as it rests, not halfway through rising in (#366).
    test.use({ locale: example.locale, reducedMotion: "reduce" });

    for (const { path, heading } of [
      { path: "/", heading: example.home },
      { path: "/journal", heading: example.journal },
      { path: "/account", heading: example.account },
      { path: "/glossary", heading: example.glossary },
      { path: "/feedback", heading: example.feedback },
      { path: "/privacy", heading: example.privacy },
    ]) {
      test(`${path} renders its ${example.language} heading without serious axe violations`, async ({
        page,
      }, testInfo) => {
        const response = await page.goto(path);
        expect(response?.ok()).toBe(true);
        await expect(page.locator("html")).toHaveAttribute("lang", example.language);
        await expect(page.getByRole("heading", { level: 1, name: heading, exact: true })).toBeVisible();
        await expectNoSeriousViolations(page, testInfo, `${path} (${example.language})`);
      });
    }

    for (const { view, heading, result } of [
      { view: "transits", heading: example.transits, result: example.transitResults },
      { view: "chart", heading: example.chart, result: example.chartResults },
    ] as const) {
      test(`/${view} form and results have no serious axe violations`, async ({ page }, testInfo) => {
        const response = await page.goto(`/${view}`);
        expect(response?.ok()).toBe(true);
        await expect(page.locator("html")).toHaveAttribute("lang", example.language);
        await expect(page.getByRole("heading", { level: 1, name: heading, exact: true })).toBeVisible();
        const readings = new ReadingsPage(page, example.language);
        await readings.waitForHydration();
        await expectNoSeriousViolations(page, testInfo, `/${view} form (${example.language})`);

        await readings.fillBirthDetails();
        await readings.submit(view);
        // The birth chart's planets, houses and aspects are behind "Go deeper": checked open.
        if (view === "chart") await readings.openGoDeeper();
        await expect(page.getByRole("heading", { name: result, exact: true })).toBeVisible();
        await expectNoSeriousViolations(page, testInfo, `/${view} results (${example.language})`);

        // With every "What this means" open, so its text and glossary links are checked too.
        const shown = view === "transits" && (await readings.showAllTransits()) ? 1 : 0;
        const toggles = page.locator("summary").filter({ hasText: example.explain });
        for (const toggle of await toggles.all()) await toggle.click();
        await expect(page.locator("details[open]")).toHaveCount(
          (await toggles.count()) + shown + (view === "chart" ? 1 : 0)
        );
        await expectNoSeriousViolations(
          page,
          testInfo,
          `/${view} results with explanations open (${example.language})`
        );
      });

      test(`/${view} results without a birth time, with its time field open, have no serious axe violations`, async ({
        page,
      }, testInfo) => {
        await page.goto(`/${view}`);
        const readings = new ReadingsPage(page, example.language);
        await readings.fillBirthDetails("1990-06-15", "");
        await readings.submit(view);
        if (view === "chart") await readings.openGoDeeper();
        await expect(page.getByRole("heading", { name: result, exact: true })).toBeVisible();
        await page.getByRole("button", { name: example.addTime, exact: true }).click();
        await expectNoSeriousViolations(page, testInfo, `/${view} results without a birth time (${example.language})`);
      });
    }

    test("/solar-return form, results and comparison have no serious axe violations", async ({ page }, testInfo) => {
      const response = await page.goto(localizedHref("/solar-return", example.language));
      expect(response?.ok()).toBe(true);
      await expect(page.locator("html")).toHaveAttribute("lang", example.language);
      const readings = new ReadingsPage(page, example.language);
      await readings.waitForHydration();
      await expectNoSeriousViolations(page, testInfo, `/solar-return form (${example.language})`);

      await readings.fillBirthDetails();
      await readings.submit("solarReturn");
      await expect(page.getByRole("heading", { level: 1, name: example.solarReturn })).toBeVisible();
      await expect(page.getByText(example.moment, { exact: true })).toBeVisible();
      await expectNoSeriousViolations(page, testInfo, `/solar-return results (${example.language})`);

      // The year against the birth chart, with every toggle open: the full list of aspects and each meaning.
      await page.getByRole("button", { name: example.against, exact: true }).click();
      const compare = page.getByRole("region", { name: example.compareTitle });
      await expect(compare.getByRole("img").first()).toBeVisible();
      await openAllDetails(page);
      await expectNoSeriousViolations(page, testInfo, `/solar-return comparison (${example.language})`);
    });

    test("/synastry steps and comparison have no serious axe violations", async ({ page }, testInfo) => {
      const response = await page.goto(localizedHref("/synastry", example.language));
      expect(response?.ok()).toBe(true);
      await expect(page.locator("html")).toHaveAttribute("lang", example.language);
      await expect(page.getByRole("heading", { level: 1, name: example.synastry })).toBeVisible();
      const readings = new ReadingsPage(page, example.language);
      await readings.waitForHydration();
      await expectNoSeriousViolations(page, testInfo, `/synastry first person (${example.language})`);

      await page.getByLabel(example.name).fill("Ana");
      await readings.fillBirthDetails();
      await page.getByRole("button", { name: example.useDetails, exact: true }).click();
      await expect(page.getByRole("heading", { name: example.second })).toBeFocused();
      await expectNoSeriousViolations(page, testInfo, `/synastry second person (${example.language})`);

      await page.getByLabel(example.name).fill("Leo");
      await readings.fillBirthDetails("1985-01-02", "");
      await page.getByRole("button", { name: example.useDetails, exact: true }).click();
      await expect(page.getByRole("heading", { level: 2, name: example.comparison })).toBeFocused();
      await expectNoSeriousViolations(page, testInfo, `/synastry comparison (${example.language})`);

      await openAllDetails(page);
      await expectNoSeriousViolations(page, testInfo, `/synastry comparison with meanings open (${example.language})`);
    });
  });
}
