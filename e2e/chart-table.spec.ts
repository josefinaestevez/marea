import { expect, test } from "./fixtures/providers";
import { expectNoSeriousViolations } from "./fixtures/axe";
import { ReadingsPage } from "./pages/readings";

// 15 June 1990 in Paris at 14:30: Venus in Taurus in the 8th house.
for (const example of [
  {
    language: "en",
    locale: "en-US",
    view: "Chart view",
    wheel: "Wheel",
    table: "Table",
    venus: "Venus",
    taurus: "Taurus",
    house: "8th",
    grid: "Aspect grid",
  },
  {
    language: "es",
    locale: "es-ES",
    view: "Vista de la carta",
    wheel: "Rueda",
    table: "Tabla",
    venus: "Venus",
    taurus: "Tauro",
    house: "8.ª",
    grid: "Cuadrícula de aspectos",
  },
] as const) {
  test.describe(`Chart wheel or table (${example.language})`, () => {
    test.use({ locale: example.locale });

    test("switches the birth chart to a table and keeps the choice for the solar return", async ({
      page,
    }, testInfo) => {
      const prefix = example.language === "es" ? "/es" : "";
      await page.goto(`${prefix}/chart`);
      const readings = new ReadingsPage(page, example.language);
      await readings.fillBirthDetails("1990-06-15", "14:30");
      await readings.submit("chart");

      const view = page.getByRole("group", { name: example.view });
      await expect(view.getByRole("button", { name: example.wheel })).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator("figure svg").filter({ visible: true })).toBeVisible();

      await view.getByRole("button", { name: example.table }).click();
      await expect(page.locator("figure svg").filter({ visible: true })).toHaveCount(0);
      const placements = page.locator('section[aria-labelledby="chart-table-placements"]');
      const venus = placements.getByRole("row", { name: new RegExp(`^${example.venus}`) });
      await expect(venus).toContainText(example.taurus);
      await expect(venus).toContainText(example.house);
      const grid = page.getByRole("table", { name: example.grid });
      await expect(grid.getByRole("cell").filter({ hasText: /\S/ }).first()).toBeVisible();
      await expectNoSeriousViolations(page, testInfo, `chart table (${example.language})`);

      // The choice is kept on this device: the solar return opens as a table too.
      await page.goto(`${prefix}/solar-return`);
      await readings.fillBirthDetails("1990-06-15", "14:30");
      await readings.submit("solarReturn");
      await expect(page.locator('section[aria-labelledby="solar-return-table-placements"]')).toBeVisible();
      await page.getByRole("group", { name: example.view }).getByRole("button", { name: example.wheel }).click();
      await expect(page.locator("figure svg").filter({ visible: true })).toBeVisible();
    });
  });
}
