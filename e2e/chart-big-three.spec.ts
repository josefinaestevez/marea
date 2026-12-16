import { expect, test } from "./fixtures/providers";
import type { Page } from "@playwright/test";
import { startHereCopy } from "@/lib/start-here-copy";
import { ReadingsPage } from "./pages/readings";

// 15 June 1990 in Paris: Sun in Gemini, Moon in Pisces; at 14:30, Libra rising. Without a time, on
// 16 June the noon Moon is late in Pisces, so it may have been in Aries.
for (const example of [
  {
    language: "en",
    locale: "en-US",
    title: "At a glance",
    sun: "Sun in Gemini",
    sunText: "Curiosity may be close to the center of who you are",
    moon: "Moon in Pisces",
    moonText: "You may absorb the feelings around you easily",
    rising: "Libra rising",
    risingText: "You may meet the world with charm and tact",
    moonMayDiffer: "Without a birth time, the Moon may have been in Aries instead",
  },
  {
    language: "es",
    locale: "es-ES",
    title: "De un vistazo",
    sun: "Sol en Géminis",
    sunText: "La curiosidad puede estar en el centro de quién eres",
    moon: "Luna en Piscis",
    moonText: "Puede que absorbas con facilidad las emociones de tu alrededor",
    rising: "Ascendente en Libra",
    risingText: "Quizá recibes al mundo con encanto y tacto",
    moonMayDiffer: "Sin hora de nacimiento, la Luna podría haber estado en Aries",
  },
] as const) {
  test.describe(`Birth chart Big Three texts (${example.language})`, () => {
    test.use({ locale: example.locale });

    // The Big Three's texts are shown in At a glance, once, with no "Read more" and no separate Start here (#339).
    const open = async (page: Page, date?: string, time?: string) => {
      await page.goto(example.language === "es" ? "/es/chart" : "/chart");
      const readings = new ReadingsPage(page, example.language);
      await readings.fillBirthDetails(date, time);
      await readings.submit("chart");
      await expect(readings.chartGlance).toBeVisible();
      return page.getByRole("region", { name: example.title, exact: true });
    };

    test("shows the Sun, Moon and Ascendant texts in At a glance, said once", async ({ page }) => {
      const glance = await open(page);
      for (const [, text] of [
        [example.sun, example.sunText],
        [example.moon, example.moonText],
        [example.rising, example.risingText],
      ]) {
        await expect(glance.getByText(text)).toBeVisible();
        await expect(page.getByText(text)).toHaveCount(1);
      }
      await expect(glance.getByText(example.moonMayDiffer)).toHaveCount(0);
      await expect(page.getByRole("heading", { name: startHereCopy[example.language].title, exact: true })).toHaveCount(
        0
      );
      await expect(glance.locator("summary")).toHaveCount(0);
      await expect(glance.getByRole("heading", { name: startHereCopy[example.language].promptTitle })).toBeVisible();
    });

    test("leaves out the Ascendant text without a birth time and notes a Moon that may differ", async ({ page }) => {
      const glance = await open(page, "1990-06-16", "");
      await expect(glance.getByText(example.risingText)).toHaveCount(0);
      await expect(glance.getByText(example.moonMayDiffer)).toBeVisible();
    });
  });
}
