import { localizedHref } from "@/lib/localized-href";
import { expect, test } from "./fixtures/providers";
import { ReadingsPage } from "./pages/readings";

// The jump-to bar on long readings (#313): chips pinned to the top on a phone, an "On this page" list on the left of
// a wide screen, both marking the section being read. 15 June 1990 at 14:30 in Paris, so every section shows.
const phone = { width: 390, height: 844 };
const desktop = { width: 1440, height: 900 };

for (const example of [
  {
    language: "en",
    label: "On this page",
    chips: ["Wheel", "At a glance", "Planets", "Rising sign", "Houses", "Aspects"],
    headings: [
      "Wheel",
      "At a glance",
      "Planets and nodes",
      "Rising sign and Midheaven",
      "Houses",
      "Aspects between your planets",
    ],
    transits: ["Wheel", "The day", "Transits", "Birth chart"],
    synastry: ["Key contacts", "Wheel", "Balance", "Themes", "Houses", "Composite"],
    name: "Name (optional)",
    useDetails: "Use these details",
  },
  {
    language: "es",
    label: "En esta página",
    chips: ["Rueda", "De un vistazo", "Planetas", "Ascendente", "Casas", "Aspectos"],
    headings: [
      "Rueda",
      "De un vistazo",
      "Planetas y nodos",
      "Ascendente y Medio Cielo",
      "Casas",
      "Aspectos entre tus planetas",
    ],
    transits: ["Rueda", "El día", "Tránsitos", "Carta natal"],
    synastry: ["Contactos clave", "Rueda", "Equilibrio", "Temas", "Casas", "Compuesta"],
    name: "Nombre (opcional)",
    useDetails: "Usar estos datos",
  },
] as const) {
  test.describe(`Jump-to bar (${example.language})`, () => {
    test("on a phone, a chip opens Go deeper and lands on its section under the pinned bar", async ({ page }) => {
      await page.setViewportSize(phone);
      await page.goto(localizedHref("/chart", example.language));
      const readings = new ReadingsPage(page, example.language);
      await readings.fillBirthDetails();
      await readings.submit("chart");

      const bar = page.getByRole("navigation", { name: example.label });
      await expect(bar).toHaveCount(1);
      await expect(bar.getByRole("link")).toHaveText([...example.chips]);
      await expect(bar.getByRole("link", { name: example.chips[0] })).toHaveAttribute("aria-current", "location");

      const fold = page.getByTestId("go-deeper").filter({ visible: true });
      await expect(fold).not.toHaveAttribute("open");
      const houses = bar.getByRole("link", { name: example.chips[4], exact: true });
      await houses.click();
      await expect(fold).toHaveAttribute("open", "");
      const heading = page.getByRole("heading", { level: 2, name: example.headings[4], exact: true });
      await expect(heading).toBeFocused();
      await expect(houses).toHaveAttribute("aria-current", "location");
      // Pinned at the top of the window, with the section's heading just below it.
      await expect(async () => {
        const barBox = await bar.boundingBox();
        const headingBox = await heading.boundingBox();
        expect(barBox?.y).toBeCloseTo(0, 0);
        expect(headingBox!.y).toBeGreaterThanOrEqual(barBox!.height);
        expect(headingBox!.y).toBeLessThan(barBox!.height + 40);
      }).toPass();
    });

    test("on a wide screen, the list on the left names each section by its heading", async ({ page }) => {
      await page.setViewportSize(desktop);
      await page.goto(localizedHref("/chart", example.language));
      const readings = new ReadingsPage(page, example.language);
      await readings.fillBirthDetails();
      await readings.submit("chart");

      const list = page.getByRole("navigation", { name: example.label });
      await expect(list.getByRole("link")).toHaveText([...example.headings]);
      const aspects = list.getByRole("link", { name: example.headings[5], exact: true });
      await aspects.click();
      await expect(page.getByRole("heading", { level: 2, name: example.headings[5], exact: true })).toBeFocused();
      await expect(aspects).toHaveAttribute("aria-current", "location");
      // Still in view down the page, beside the reading.
      await expect(list).toBeInViewport();
      expect((await list.boundingBox())!.x).toBeLessThan((await readings.chartGlance.boundingBox())!.x);
    });

    test("transits get the bar too", async ({ page }) => {
      await page.setViewportSize(phone);
      await page.goto(localizedHref("/transits", example.language));
      const readings = new ReadingsPage(page, example.language);
      await readings.fillBirthDetails();
      await readings.submit("transits");
      const bar = page.getByRole("navigation", { name: example.label });
      await expect(bar.getByRole("link")).toHaveText([...example.transits]);
    });

    test("synastry gets the bar too", async ({ page }) => {
      await page.setViewportSize(phone);
      await page.goto(localizedHref("/synastry", example.language));
      const readings = new ReadingsPage(page, example.language);
      await readings.waitForHydration();
      await page.getByLabel(example.name).fill("Ana");
      await readings.fillBirthDetails();
      await page.getByRole("button", { name: example.useDetails, exact: true }).click();
      await page.getByLabel(example.name).fill("Leo");
      await readings.fillBirthDetails("1985-01-02", "");
      await page.getByRole("button", { name: example.useDetails, exact: true }).click();
      const bar = page.getByRole("navigation", { name: example.label });
      await expect(bar.getByRole("link")).toHaveText([...example.synastry]);
    });
  });
}
