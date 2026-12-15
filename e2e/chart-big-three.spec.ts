import { expect, test } from "./fixtures/providers";
import type { Locator } from "@playwright/test";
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

    // The longer texts sit behind "Read more" under each takeaway in Start here, said once (#304).
    const open = async (page: import("@playwright/test").Page, date?: string, time?: string) => {
      await page.goto(example.language === "es" ? "/es/chart" : "/chart");
      const readings = new ReadingsPage(page, example.language);
      await readings.fillBirthDetails(date, time);
      await readings.submit("chart");
      await expect(readings.startHere).toBeVisible();
      return page.getByRole("region", { name: startHereCopy[example.language].title, exact: true });
    };
    const readMore = (panel: Locator, label: string) =>
      panel.locator("summary").filter({ hasText: `${startHereCopy[example.language].readMore} (${label})` });

    test("keeps a longer text for the Sun, Moon and Ascendant behind Read more", async ({ page }) => {
      const panel = await open(page);
      for (const [label, text] of [
        [example.sun, example.sunText],
        [example.moon, example.moonText],
        [example.rising, example.risingText],
      ]) {
        await expect(panel.getByText(text)).toBeHidden();
        await readMore(panel, label).click();
        await expect(panel.getByText(text)).toBeVisible();
      }
      await expect(panel.getByText(example.moonMayDiffer)).toHaveCount(0);
      // At a glance keeps the signs, without the texts again.
      const glance = page.getByRole("region", { name: example.title, exact: true });
      await expect(glance.getByText(example.sunText)).toHaveCount(0);
    });

    test("leaves out the Ascendant text without a birth time and notes a Moon that may differ", async ({ page }) => {
      const panel = await open(page, "1990-06-16", "");
      await expect(readMore(panel, example.rising)).toHaveCount(0);
      await expect(panel.getByText(example.risingText)).toHaveCount(0);
      await readMore(panel, example.moon).click();
      await expect(panel.getByText(example.moonMayDiffer)).toBeVisible();
    });
  });
}
