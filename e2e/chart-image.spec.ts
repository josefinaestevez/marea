import { readFile } from "node:fs/promises";
import { expect, test } from "./fixtures/providers";
import { ReadingsPage } from "./pages/readings";

for (const example of [
  { language: "en", locale: "en-US", button: "Download image", file: "birth-chart.png" },
  { language: "es", locale: "es-ES", button: "Descargar imagen", file: "carta-natal.png" },
] as const) {
  test.describe(`Birth chart image (${example.language})`, () => {
    test.use({ locale: example.locale });

    test("downloads the chart as a 9:16 image", async ({ page }) => {
      await page.goto(example.language === "es" ? "/es/chart" : "/chart");
      const readings = new ReadingsPage(page, example.language);
      await readings.fillBirthDetails();
      await readings.submit("chart");

      const downloading = page.waitForEvent("download");
      await page.getByRole("button", { name: example.button, exact: true }).click();
      const download = await downloading;
      expect(download.suggestedFilename()).toBe(example.file);

      const png = await readFile((await download.path())!);
      expect(png.subarray(1, 4).toString()).toBe("PNG");
      expect({ width: png.readUInt32BE(16), height: png.readUInt32BE(20) }).toEqual({ width: 1080, height: 1920 });
    });
  });
}
