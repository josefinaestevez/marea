import { expect, test } from "./fixtures/providers";
import { ReadingsPage } from "./pages/readings";

// 15 June 1990 in Paris: Sun in Gemini, Moon in Pisces; at 14:30, Libra rising with Venus in Taurus
// in the 8th house, and Saturn, Uranus and Neptune together in Capricorn and in the 4th house.
for (const example of [
  {
    language: "en",
    locale: "en-US",
    title: "At a glance",
    bigThree: { "Sun in": "Gemini", "Moon in": "Pisces", rising: "Libra" },
    risingLabel: "rising",
    ruler: "Venus, ruler of Libra rising, in Taurus in the 8th house.",
    weight: "Leans toward air signs, for curiosity and connection, and cardinal signs, for a push to start things.",
    weightNoTime: "Leans toward cardinal and mutable signs, for a push to start things and a readiness to adapt.",
    stelliumSign: "Stellium in Capricorn: Saturn, Uranus and Neptune.",
    stelliumHouse: "Stellium in the 4th house: Saturn, Uranus and Neptune.",
    hemisphere: "8 of 10 planets on the western side.",
    needsBirthTime: "The Ascendant, the chart ruler and the hemispheres need a birth time.",
    chartRuler: "Chart ruler",
  },
  {
    language: "es",
    locale: "es-AR",
    title: "De un vistazo",
    bigThree: { "Sol en": "Géminis", "Luna en": "Piscis", "Ascendente en": "Libra" },
    risingLabel: "Ascendente en",
    ruler: "Venus, regente del Ascendente en Libra, en Tauro, en la casa 8.ª.",
    weight:
      "Se inclina hacia los signos de aire, que aportan curiosidad y trato con los demás, y los signos cardinales, que aportan el impulso de empezar cosas.",
    weightNoTime:
      "Se inclina hacia los signos cardinales y mutables, que aportan el impulso de empezar cosas y facilidad para adaptarse.",
    stelliumSign: "Stellium en Capricornio: Saturno, Urano y Neptuno.",
    stelliumHouse: "Stellium en la casa 4.ª: Saturno, Urano y Neptuno.",
    hemisphere: "8 de 10 planetas en el lado occidental.",
    needsBirthTime: "El Ascendente, el regente de la carta y los hemisferios requieren una hora de nacimiento.",
    chartRuler: "Regente de la carta",
  },
] as const) {
  test.describe(`Birth chart at a glance (${example.language})`, () => {
    test.use({ locale: example.locale });

    test("shows the Big Three, chart ruler, balance and emphasis with a birth time", async ({ page }) => {
      await page.goto(example.language === "es" ? "/es/chart" : "/chart");
      const readings = new ReadingsPage(page, example.language);
      await readings.fillBirthDetails();
      await readings.submit("chart");

      const panel = page.getByRole("region", { name: example.title, exact: true });
      await expect(panel).toBeVisible();
      // Each of the Big Three is a line ("Sun in Gemini") whose sign links to the glossary, then its reading (#339).
      for (const [label, sign] of Object.entries(example.bigThree)) {
        const item = panel.getByRole("listitem").filter({ hasText: label }).filter({ hasText: sign });
        await expect(item).toHaveCount(1);
        await expect(item.getByRole("link", { name: new RegExp(`^${sign}`) })).toBeVisible();
      }
      await expect(panel.getByRole("link", { name: new RegExp(`^${example.chartRuler}`) })).toBeVisible();
      await expect(panel).toContainText(example.ruler);
      await expect(panel.getByRole("listitem").filter({ hasText: example.weight })).toHaveCount(1);
      await expect(panel).toContainText(example.stelliumSign);
      await expect(panel).toContainText(example.stelliumHouse);
      await expect(panel).toContainText(example.hemisphere);
      await expect(panel.getByText(example.needsBirthTime)).toHaveCount(0);
    });

    test("leaves out the Ascendant, ruler and hemispheres without a birth time", async ({ page }) => {
      await page.goto(example.language === "es" ? "/es/chart" : "/chart");
      const readings = new ReadingsPage(page, example.language);
      await readings.fillBirthDetails("1990-06-15", "");
      await readings.submit("chart");

      const panel = page.getByRole("region", { name: example.title, exact: true });
      await expect(panel).toBeVisible();
      await expect(panel.getByRole("listitem").filter({ hasText: example.risingLabel })).toHaveCount(0);
      await expect(panel).toContainText(example.needsBirthTime);
      await expect(panel.getByRole("link", { name: new RegExp(`^${example.chartRuler}`) })).toHaveCount(0);
      await expect(panel.getByRole("listitem").filter({ hasText: example.weightNoTime })).toHaveCount(1);
      await expect(panel).toContainText(example.stelliumSign);
      await expect(panel).not.toContainText(example.stelliumHouse);
      await expect(panel).not.toContainText(example.hemisphere);
    });
  });
}
