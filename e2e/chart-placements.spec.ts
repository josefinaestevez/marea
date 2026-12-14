import { expect, test } from "./fixtures/providers";
import { ReadingsPage } from "./pages/readings";

// 15 June 1990 in Paris at 14:30: Venus in Taurus, its own sign, in the 8th house.
for (const example of [
  {
    language: "en",
    locale: "en-US",
    line: "Venus in Taurus in the 8th house: affection, pleasure and what is valued, expressed steadily and sensually, around intimacy, shared resources and change.",
    lineNoTime: "Venus in Taurus: affection, pleasure and what is valued, expressed steadily and sensually.",
    dignity: "Dignity: Domicile",
  },
  {
    language: "es",
    locale: "es-ES",
    line: "Venus en Tauro en la casa 8.ª: afecto, placer y lo que se valora, con un estilo constante y sensorial, en el área de intimidad, recursos compartidos y cambio.",
    lineNoTime: "Venus en Tauro: afecto, placer y lo que se valora, con un estilo constante y sensorial.",
    dignity: "Dignidad: Domicilio",
  },
] as const) {
  test.describe(`Birth chart placements (${example.language})`, () => {
    test.use({ locale: example.locale });

    for (const time of ["14:30", ""] as const) {
      test(`shows a placement's line and dignity ${time ? "with" : "without"} a birth time`, async ({ page }) => {
        await page.goto(example.language === "es" ? "/es/chart" : "/chart");
        const readings = new ReadingsPage(page, example.language);
        await readings.fillBirthDetails("1990-06-15", time);
        await readings.submit("chart");
        await readings.openGoDeeper();

        const planets = page.locator('section[aria-labelledby="chart-planets"]');
        const venus = planets.getByRole("listitem").filter({ hasText: time ? example.line : example.lineNoTime });
        await expect(venus).toHaveCount(1);
        await expect(venus.getByRole("link", { name: example.dignity })).toHaveAttribute("href", /\/glossary#dignity$/);
        if (!time) await expect(planets).not.toContainText(example.line);
      });
    }
  });
}
