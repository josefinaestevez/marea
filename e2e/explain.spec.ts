import { localizedHref } from "@/lib/localized-href";
import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures/providers";
import { ReadingsPage } from "./pages/readings";

// "What this means" (#23): every section of a reading explains itself, with static text linked to the glossary.
for (const example of [
  {
    language: "en",
    locale: "en-US",
    natalPositions: "Your natal positions",
    planets: "Planets and nodes",
    explain: "What this means",
    wheel: "What is a chart wheel?",
    intro: "What is a birth chart?",
    introText: "Your birth (natal) chart is a map of the sky",
    what: "What it is.",
    why: "Why it matters.",
    // Explanations link terms to the glossary, so these stop short of the links.
    readTransits: "How to read a transit",
    transitText: "Each card is a",
    readList: "How to read this list",
    planetText: "Each row shows where a planet was",
    born: "when you were born",
    housesText: "Each row shows a house, the sign and degree where it starts",
    approximate: /^Marked ≈: this involves the/,
  },
  {
    language: "es",
    locale: "es-AR",
    natalPositions: "Tus posiciones natales",
    planets: "Planetas y nodos",
    explain: "Qué significa esto",
    wheel: "¿Qué es la rueda de la carta?",
    intro: "¿Qué es una carta natal?",
    introText: "Tu carta natal es un mapa del cielo",
    what: "Qué es.",
    why: "Por qué importa.",
    readTransits: "Cómo leer un tránsito",
    transitText: "Cada tarjeta es un",
    readList: "Cómo leer esta lista",
    planetText: "Cada fila muestra dónde estaba un planeta",
    born: "cuando naciste",
    housesText: "Cada fila muestra una casa, el signo y el grado donde empieza",
    approximate: /^Marcado con ≈: involucra la/,
  },
] as const) {
  test.describe(`What this means (${example.language})`, () => {
    test.use({ locale: example.locale });

    async function showResults(page: Page, view: "transits" | "chart", time = "14:30") {
      await page.goto(`/${view}`);
      const readings = new ReadingsPage(page, example.language);
      await readings.fillBirthDetails("1990-06-15", time);
      await readings.submit(view);
      if (view === "chart") await readings.openGoDeeper();
      const heading = view === "transits" ? example.natalPositions : example.planets;
      await expect(page.getByRole("heading", { name: heading, exact: true })).toBeVisible();
    }

    test("explains the transit cards once above them, and the natal positions as a list", async ({ page }) => {
      await showResults(page, "transits");

      // One "How to read a transit" above the cards, none on each card (#362).
      const toggle = page.locator("summary").filter({ hasText: example.readTransits });
      await expect(toggle).toHaveCount(1);
      const explanation = page.locator("details").filter({ has: toggle });
      const text = explanation.getByText(example.transitText);
      await expect(text).toBeHidden();
      await toggle.click();
      await expect(text).toBeVisible();
      await expect(explanation).toContainText(example.born);
      await expect(explanation.getByText(example.what, { exact: true })).toBeVisible();
      await expect(explanation.getByText(example.why, { exact: true })).toBeVisible();
      // Terms link to their glossary entries.
      await expect(
        explanation.locator(`a[href^="${localizedHref("/glossary", example.language)}#"]`).first()
      ).toBeVisible();
      expect((await toggle.boundingBox())!.y).toBeLessThan((await page.getByRole("article").first().boundingBox())!.y);
      await toggle.click();
      await expect(text).toBeHidden();

      await new ReadingsPage(page, example.language).showAllTransits();
      await expect(page.locator("article summary")).toHaveCount(0);

      const positions = page
        .locator("section")
        .filter({ has: page.getByRole("heading", { name: example.natalPositions, exact: true }) });
      await positions.locator("summary").filter({ hasText: example.readList }).click();
      await expect(positions.locator("details[open]")).toContainText(example.what);
    });

    test("explains each part of the birth chart", async ({ page }) => {
      await showResults(page, "chart");

      // What a birth chart is waits, closed, at the top (#293).
      const intro = page.getByText(example.introText);
      await expect(intro).toBeHidden();
      await page.locator("summary").filter({ hasText: example.intro }).click();
      await expect(intro).toBeVisible();

      // The wheel's toggle asks what it is (#293); the angles, the houses and the aspects each have one.
      await expect(page.locator("summary").filter({ hasText: example.wheel })).toHaveCount(1);
      const toggles = page.locator("summary").filter({ hasText: example.explain });
      await expect(toggles).toHaveCount(3);

      // The planets and nodes are explained once, for the whole list, not once per row (#306, #345).
      const planets = page
        .locator("section")
        .filter({ has: page.getByRole("heading", { name: example.planets, exact: true }) });
      const readList = planets.locator("summary").filter({ hasText: example.readList });
      await expect(readList).toHaveCount(1);
      await readList.click();
      await expect(planets.getByText(example.planetText)).toBeVisible();
      await expect(planets.locator("details[open]")).toContainText(example.born);

      const houses = page.getByText(example.housesText);
      await expect(houses).toBeHidden();
      // The innermost details holding the text: "Go deeper" holds it too.
      await page.locator("details").filter({ has: houses }).last().locator("summary").click();
      await expect(houses).toBeVisible();
    });

    test("marks explanations that depend on a missing birth time", async ({ page }) => {
      await showResults(page, "chart", "");
      const planets = page
        .locator("section")
        .filter({ has: page.getByRole("heading", { name: example.planets, exact: true }) });
      // The Moon's row is approximate, so the list's explanation says so.
      await planets.locator("summary").filter({ hasText: example.readList }).click();
      await expect(planets.getByText(example.approximate)).toBeVisible();
    });
  });
}
