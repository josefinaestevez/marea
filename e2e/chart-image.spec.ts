import { readFile } from "node:fs/promises";
import { expect, test } from "./fixtures/providers";
import { ReadingsPage } from "./pages/readings";

/** A browser that can share files, as desktop Safari and Chrome on macOS can; the shared files' names are recorded. */
const SHARE_FILES = () => {
  const shared: string[] = [];
  Object.assign(window, { sharedFiles: shared });
  Object.assign(navigator, {
    canShare: (data?: ShareData) => Boolean(data?.files?.length),
    share: async (data: ShareData) => {
      shared.push(...(data.files ?? []).map((file) => `${file.name} ${file.type}`));
    },
  });
};

for (const example of [
  { language: "en", locale: "en-US", button: "Download image", share: "Share image", file: "birth-chart.png" },
  { language: "es", locale: "es-ES", button: "Descargar imagen", share: "Compartir imagen", file: "carta-natal.png" },
] as const) {
  test.describe(`Birth chart image (${example.language})`, () => {
    test.use({ locale: example.locale });

    test("downloads the chart as a 9:16 image", async ({ page }) => {
      // Even where the browser could share it: on a computer the image goes to the downloads (#280).
      await page.addInitScript(SHARE_FILES);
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
      expect(await page.evaluate(() => (window as unknown as { sharedFiles: string[] }).sharedFiles)).toEqual([]);
    });

    test.describe("on a phone", () => {
      test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

      test("opens the share sheet with the image", async ({ page }) => {
        await page.addInitScript(SHARE_FILES);
        await page.goto(example.language === "es" ? "/es/chart" : "/chart");
        const readings = new ReadingsPage(page, example.language);
        await readings.fillBirthDetails();
        await readings.submit("chart");

        // The emulated phone's main input is touch, which is what picks the share sheet.
        expect(await page.evaluate(() => matchMedia("(pointer: coarse)").matches)).toBe(true);
        const downloads: unknown[] = [];
        page.on("download", (download) => downloads.push(download));
        await page.getByRole("button", { name: example.share, exact: true }).click();
        await expect
          .poll(() => page.evaluate(() => (window as unknown as { sharedFiles: string[] }).sharedFiles))
          .toEqual([`${example.file} image/png`]);
        await page.waitForTimeout(1000); // a download from the same press would have started by now
        expect(downloads).toEqual([]);
      });
    });
  });
}
