import { expect, test } from "./fixtures/providers";
import { ReadingsPage } from "./pages/readings";

// The house system and node: one line on the form, Change details included, and read-only in the results bar (#325),
// kept on this device.
for (const example of [
  {
    language: "en",
    locale: "en-US",
    defaults: "Chart settings: Placidus houses · True node",
    nodeOnly: "Chart settings: True node",
    wholeSign: "Chart settings: Whole Sign houses · True node",
    equalMean: "Chart settings: Equal houses · Mean node",
    wholeSignRadio: "Whole Sign",
    equalRadio: "Equal",
    meanRadio: /^Mean/,
    wholeSignNote: "Houses use the Whole Sign system",
    title: "Chart settings",
    changeDetails: "Change details",
    cancel: "Cancel",
    showChart: "Show my birth chart",
    showTransits: "Show my transits",
    synastryForm: "Chart settings: Equal houses",
    transitsBar: "Chart settings: Placidus houses",
    transitHouse: /\d+(st|nd|rd|th) house/,
  },
  {
    language: "es",
    locale: "es-ES",
    defaults: "Configuración de la carta: Placidus · Nodo verdadero",
    nodeOnly: "Configuración de la carta: Nodo verdadero",
    wholeSign: "Configuración de la carta: Signos enteros · Nodo verdadero",
    equalMean: "Configuración de la carta: Casas iguales · Nodo medio",
    wholeSignRadio: "Signos enteros",
    equalRadio: "Casas iguales",
    meanRadio: /^Medio/,
    wholeSignNote: "Las casas usan el sistema Signos enteros",
    title: "Configuración de la carta",
    changeDetails: "Cambiar datos",
    cancel: "Cancelar",
    showChart: "Mostrar mi carta natal",
    showTransits: "Mostrar mis tránsitos",
    synastryForm: "Configuración de la carta: Casas iguales",
    transitsBar: "Configuración de la carta: Placidus",
    transitHouse: /casa \d+\.ª/,
  },
] as const) {
  test.describe(`Chart settings (${example.language})`, () => {
    test.use({ locale: example.locale });
    const path = (page: string) => (example.language === "es" ? `/es/${page}` : `/${page}`);

    test("are picked on the form, changed from Change details and kept for the next chart", async ({ page }) => {
      await page.goto(path("chart"));
      const readings = new ReadingsPage(page, example.language);
      await readings.fillBirthDetails();

      // One line with the defaults, which opens the choices there, as a disclosure.
      const form = page.locator("form");
      await expect(form.getByText(example.defaults)).toBeVisible();
      await expect(form.getByRole("radio", { name: example.wholeSignRadio })).toBeHidden();
      await form.getByRole("button", { name: example.defaults, exact: true }).click();
      await form.getByRole("radio", { name: example.wholeSignRadio }).check();
      await expect(form.getByText(example.wholeSign)).toBeVisible();
      await readings.submit("chart");

      // The chart uses them, and the results bar says so as text, like the other details: no button of its own.
      const bar = page.locator("[data-results-bar]");
      await expect(bar.getByText(example.wholeSign, { exact: true })).toBeVisible();
      await expect(page.getByRole("button", { name: new RegExp(`^${example.title}`) })).toHaveCount(0);
      // The house system's note is with the houses, behind "Go deeper".
      await readings.openGoDeeper();
      await expect(page.getByText(example.wholeSignNote)).toBeVisible();

      // Changed on the Change details form; Cancel leaves the chart as it was.
      const changeDetails = page.getByRole("button", { name: example.changeDetails, exact: true });
      await changeDetails.click();
      await form.getByRole("button", { name: example.wholeSign, exact: true }).click();
      await form.getByRole("radio", { name: example.equalRadio }).check();
      await form.getByRole("radio", { name: example.meanRadio }).check();
      await page.getByRole("button", { name: example.cancel, exact: true }).click();
      await expect(bar.getByText(example.wholeSign, { exact: true })).toBeVisible();

      // Submitted, they recalculate the chart.
      await changeDetails.click();
      await expect(form.getByText(example.wholeSign)).toBeVisible();
      await form.getByRole("button", { name: example.wholeSign, exact: true }).click();
      await form.getByRole("radio", { name: example.equalRadio }).check();
      await form.getByRole("radio", { name: example.meanRadio }).check();
      await page.getByRole("button", { name: example.showChart, exact: true }).click();
      await expect(bar.getByText(example.equalMean, { exact: true })).toBeVisible();

      // Kept for the next chart on this device, and on another page.
      await page.goto(path("solar-return"));
      await expect(page.locator("form").getByText(example.equalMean)).toBeVisible();
      await page.goto(path("synastry"));
      // Synastry shows no nodes.
      await expect(page.getByText(example.synastryForm, { exact: true })).toBeVisible();
    });

    test("show only the node on a solar return without a birth time, which has no houses", async ({ page }) => {
      await page.goto(path("solar-return"));
      const readings = new ReadingsPage(page, example.language);
      await readings.fillBirthDetails("1990-06-15", "");
      await readings.submit("solarReturn");
      await expect(page.locator("[data-results-bar]").getByText(example.nodeOnly, { exact: true })).toBeVisible();
    });

    test("offer only the house system on transits, which places each transit in a house", async ({ page }) => {
      await page.goto(path("transits"));
      const readings = new ReadingsPage(page, example.language);
      await readings.fillBirthDetails();
      // On the form too, without the node: transits show no nodes.
      const form = page.locator("form");
      await form.getByRole("button", { name: example.transitsBar, exact: true }).click();
      await expect(form.getByRole("radio", { name: example.meanRadio })).toHaveCount(0);
      await readings.submit("transits");
      const bar = page.locator("[data-results-bar]");
      await expect(bar.getByText(example.transitsBar, { exact: true })).toBeVisible();
      const card = page.getByRole("article").first();
      await expect(card.getByText(example.transitHouse).first()).toBeVisible();

      // Changed from Change details.
      const wholeSign = example.transitsBar.replace("Placidus", example.wholeSignRadio);
      await page.getByRole("button", { name: example.changeDetails, exact: true }).click();
      await form.getByRole("button", { name: example.transitsBar, exact: true }).click();
      await form.getByRole("radio", { name: example.wholeSignRadio }).check();
      await page.getByRole("button", { name: example.showTransits, exact: true }).click();
      await expect(bar.getByText(wholeSign, { exact: true })).toBeVisible();
    });

    test("aren't offered for transits without a birth time, which have no houses", async ({ page }) => {
      await page.goto(path("transits"));
      const readings = new ReadingsPage(page, example.language);
      await readings.fillBirthDetails("1990-06-15", "");
      await readings.submit("transits");
      await expect(
        page.getByRole("heading", { level: 2, name: /^(Main themes|Active transits|Lo principal|Tránsitos activos)$/ })
      ).toBeVisible();
      await expect(page.locator("[data-results-bar]").getByText(example.title)).toHaveCount(0);
      await expect(page.getByRole("article").getByText(example.transitHouse)).toHaveCount(0);
    });
  });
}
