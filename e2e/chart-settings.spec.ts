import { expect, test } from "./fixtures/providers";
import { ReadingsPage } from "./pages/readings";

// The house system and node: one line on the form, and in the results bar, kept on this device.
for (const example of [
  {
    language: "en",
    locale: "en-US",
    defaults: "Chart settings: Placidus houses · True node",
    wholeSign: "Chart settings: Whole Sign houses · True node",
    equalMean: "Chart settings: Equal houses · Mean node",
    wholeSignRadio: "Whole Sign",
    equalRadio: "Equal",
    meanRadio: /^Mean/,
    wholeSignNote: "Houses use the Whole Sign system",
    dialog: "Chart settings",
    close: "Close",
    synastryForm: "Chart settings: Equal houses",
    transitsBar: "Chart settings: Placidus houses",
    transitHouse: /\d+(st|nd|rd|th) house/,
  },
  {
    language: "es",
    locale: "es-ES",
    defaults: "Configuración de la carta: Placidus · Nodo verdadero",
    wholeSign: "Configuración de la carta: Signos enteros · Nodo verdadero",
    equalMean: "Configuración de la carta: Casas iguales · Nodo medio",
    wholeSignRadio: "Signos enteros",
    equalRadio: "Casas iguales",
    meanRadio: /^Medio/,
    wholeSignNote: "Las casas usan el sistema Signos enteros",
    dialog: "Configuración de la carta",
    close: "Cerrar",
    synastryForm: "Configuración de la carta: Casas iguales",
    transitsBar: "Configuración de la carta: Placidus",
    transitHouse: /casa \d+\.ª/,
  },
] as const) {
  test.describe(`Chart settings (${example.language})`, () => {
    test.use({ locale: example.locale });
    const path = (page: string) => (example.language === "es" ? `/es/${page}` : `/${page}`);

    test("are picked on the form, changed from the results bar and kept for the next chart", async ({ page }) => {
      await page.goto(path("chart"));
      const readings = new ReadingsPage(page, example.language);
      await readings.fillBirthDetails();

      // One line with the defaults; Change opens the choices there.
      const form = page.locator("form");
      await expect(form.getByText(example.defaults)).toBeVisible();
      await expect(form.getByRole("radio", { name: example.wholeSignRadio })).toBeHidden();
      // The line opens the choices, as a disclosure.
      await form.getByRole("button", { name: example.defaults, exact: true }).click();
      await form.getByRole("radio", { name: example.wholeSignRadio }).check();
      await expect(form.getByText(example.wholeSign)).toBeVisible();
      await readings.submit("chart");

      // The chart uses them, and the results bar says so.
      const settings = page.getByRole("button", { name: example.wholeSign, exact: true });
      await expect(settings).toBeVisible();
      // The house system's note is with the houses, behind "Go deeper".
      await readings.openGoDeeper();
      await expect(page.getByText(example.wholeSignNote)).toBeVisible();

      // Changed from the results bar: the dialog applies them at once.
      await settings.click();
      const dialog = page.getByRole("dialog", { name: example.dialog });
      await dialog.getByRole("radio", { name: example.equalRadio }).check();
      await dialog.getByRole("radio", { name: example.meanRadio }).check();
      await dialog.getByRole("button", { name: example.close }).click();
      await expect(dialog).toBeHidden();
      await expect(page.getByRole("button", { name: example.equalMean, exact: true })).toBeFocused();

      // Kept for the next chart on this device, and on another page.
      await page.goto(path("solar-return"));
      await expect(page.locator("form").getByText(example.equalMean)).toBeVisible();
      await page.goto(path("synastry"));
      // Synastry shows no nodes.
      await expect(page.getByText(example.synastryForm, { exact: true })).toBeVisible();
    });

    test("offer the house system on a solar return without a birth time, which still has houses", async ({ page }) => {
      await page.goto(path("solar-return"));
      const readings = new ReadingsPage(page, example.language);
      await readings.fillBirthDetails("1990-06-15", "");
      await readings.submit("solarReturn");
      await page.getByRole("button", { name: example.defaults, exact: true }).click();
      const dialog = page.getByRole("dialog", { name: example.dialog });
      await expect(dialog.getByRole("radio", { name: example.wholeSignRadio })).toBeEnabled();
    });

    test("offer only the house system on transits with a birth time, which places each transit in a house", async ({
      page,
    }) => {
      await page.goto(path("transits"));
      const readings = new ReadingsPage(page, example.language);
      await readings.fillBirthDetails();
      await expect(page.locator("form").getByText(example.defaults)).toHaveCount(0);
      await readings.submit("transits");
      const settings = page.getByRole("button", { name: example.transitsBar, exact: true });
      await expect(settings).toBeVisible();
      const card = page.getByRole("article").first();
      await expect(card.getByText(example.transitHouse).first()).toBeVisible();

      await settings.click();
      const dialog = page.getByRole("dialog", { name: example.dialog });
      // Transits show no nodes.
      await expect(dialog.getByRole("radio", { name: example.meanRadio })).toHaveCount(0);
      await dialog.getByRole("radio", { name: example.wholeSignRadio }).check();
      await dialog.getByRole("button", { name: example.close }).click();
      await expect(
        page.getByRole("button", { name: example.transitsBar.replace("Placidus", example.wholeSignRadio) })
      ).toBeVisible();
    });

    test("aren't offered for transits without a birth time, which have no houses", async ({ page }) => {
      await page.goto(path("transits"));
      const readings = new ReadingsPage(page, example.language);
      await readings.fillBirthDetails("1990-06-15", "");
      await readings.submit("transits");
      await expect(
        page.getByRole("heading", { level: 2, name: /^(Main themes|Active transits|Lo principal|Tránsitos activos)$/ })
      ).toBeVisible();
      await expect(page.getByRole("button", { name: example.defaults.split(":")[0], exact: false })).toHaveCount(0);
      await expect(page.getByRole("article").getByText(example.transitHouse)).toHaveCount(0);
    });
  });
}
