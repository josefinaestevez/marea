import { expect, test } from "./fixtures/providers";
import { ReadingsPage } from "./pages/readings";

// 15 June 1990 at 14:30 in Paris, the 2025 return cast at the birthplace: Pisces rising, its ruler
// Jupiter in Cancer in the 4th house, the Sun 2.9° from the IC and the Moon in the 12th house.
for (const example of [
  {
    language: "en",
    locale: "en-US",
    year: "Year",
    title: "The year at a glance",
    rising: "Pisces rising this year",
    ruler:
      "Jupiter, ruler of Pisces rising, in Cancer in the year’s 4th house: much of the year may go to home, family and roots.",
    rulerLink: "Ruler of the year",
    angularLink: "Angular planets",
    angular: "Sun in the 4th house, 2.9° from the IC: identity, vitality and purpose.",
    moon: "Moon in the 12th house: the year’s emotional focus, on rest, solitude and the hidden.",
    balance: "The year’s elements and modalities",
    placement: /^This year’s Sun in Gemini in the 4th house: /,
    placementNoTime: /^This year’s Sun in Gemini: /,
    needsBirthTime: "Without a birth time the return could be off by up to half a day",
    approximate: "the return moment is only close: it could be off by up to half a day",
    needsPlace: "need a place",
    yearMoon: /^Moon in \S+ this year/,
  },
  {
    language: "es",
    locale: "es-AR",
    year: "Año",
    title: "El año de un vistazo",
    rising: "Ascendente en Piscis este año",
    ruler:
      "Júpiter, regente del Ascendente en Piscis, en Cáncer, en la casa 4.ª del año: buena parte del año puede ir al área de hogar, familia y raíces.",
    rulerLink: "Regente del año",
    angularLink: "Planetas angulares",
    angular: "Sol en la casa 4.ª, a 2,9° del Fondo del Cielo (IC): identidad, vitalidad y propósito.",
    moon: "Luna en la casa 12.ª: el foco emocional del año, en descanso, soledad y lo que permanece oculto.",
    balance: "Elementos y modalidades del año",
    placement: /^Sol del año en Géminis en la casa 4\.ª: /,
    placementNoTime: /^Sol del año en Géminis: /,
    needsBirthTime: "Sin hora de nacimiento, el retorno puede desviarse hasta medio día",
    approximate: "es solo aproximado: puede desviarse hasta medio día",
    needsPlace: "necesitan un lugar",
    yearMoon: /^Luna en \S+ este año/,
  },
] as const) {
  test.describe(`Solar return at a glance (${example.language})`, () => {
    test.use({ locale: example.locale });

    test("reads the year's Ascendant, ruler, angular planets, houses and balance", async ({ page }) => {
      const readings = new ReadingsPage(page, example.language);
      await page.goto(example.language === "es" ? "/es/solar-return" : "/solar-return");
      await readings.fillBirthDetails();
      await page.getByLabel(example.year, { exact: true }).selectOption("2025");
      await readings.submit("solarReturn");

      const panel = page.getByRole("region", { name: example.title, exact: true });
      await expect(panel.getByRole("heading", { name: example.rising })).toBeVisible();
      await expect(panel).toContainText(example.ruler);
      await expect(panel.getByRole("link", { name: new RegExp(`^${example.rulerLink}`) })).toBeVisible();
      await expect(panel.getByRole("link", { name: new RegExp(`^${example.angularLink}`) })).toBeVisible();
      await expect(panel.getByRole("listitem").filter({ hasText: example.angular })).toHaveCount(1);
      await expect(panel.getByRole("listitem").filter({ hasText: example.moon })).toHaveCount(1);
      await expect(panel.getByRole("heading", { name: example.balance })).toBeVisible();
      await expect(panel.getByText(example.needsBirthTime)).toHaveCount(0);
      // Each planet's line in the list below (behind "Go deeper") is framed as the year's.
      await readings.openGoDeeper();
      await expect(page.getByText(example.placement)).toBeVisible();
    });

    test("keeps the balance but leaves out the angles and houses without a birth time", async ({ page }) => {
      const readings = new ReadingsPage(page, example.language);
      await page.goto(example.language === "es" ? "/es/solar-return" : "/solar-return");
      await readings.fillBirthDetails("1990-06-15", "");
      await readings.submit("solarReturn");

      const panel = page.getByRole("region", { name: example.title, exact: true });
      await expect(panel.getByRole("note").filter({ hasText: example.needsBirthTime })).toBeVisible();
      // The moment is marked approximate, and nothing asks for a place, which wouldn't bring the houses.
      await expect(page.getByRole("note").filter({ hasText: example.approximate })).toBeVisible();
      await expect(page.getByRole("note").filter({ hasText: example.needsPlace })).toHaveCount(0);
      await expect(panel.getByRole("heading", { name: example.balance })).toBeVisible();
      // The year's Moon stands in for the houses (Start here's line, #347).
      await expect(panel.getByRole("heading", { name: example.yearMoon })).toBeVisible();
      await expect(panel.getByRole("link", { name: new RegExp(`^${example.rulerLink}`) })).toHaveCount(0);
      await expect(panel.getByRole("link", { name: new RegExp(`^${example.angularLink}`) })).toHaveCount(0);
      // Nor are the houses in the planets' lines below.
      await readings.openGoDeeper();
      await expect(page.getByText(example.placementNoTime)).toBeVisible();
    });

    test("isn't shown against the birth chart", async ({ page }) => {
      const readings = new ReadingsPage(page, example.language);
      await page.goto(example.language === "es" ? "/es/solar-return" : "/solar-return");
      await readings.fillBirthDetails();
      await readings.submit("solarReturn");
      const panel = page.getByRole("region", { name: example.title, exact: true });
      await expect(panel).toBeVisible();
      await page
        .getByRole("button", { name: example.language === "es" ? "Frente a mi carta natal" : "Against my birth chart" })
        .click();
      await expect(panel).toBeHidden();
    });
  });
}
