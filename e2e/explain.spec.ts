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
    transitText: "This card is a",
    planetText: "This line shows where the",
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
    transitText: "Esta tarjeta muestra un",
    planetText: "Esta línea muestra dónde estaba",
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

    test("opens and closes What this means on transit cards and the natal positions", async ({ page }) => {
      await showResults(page, "transits");

      const card = page.getByRole("article").first();
      const toggle = card.locator("summary").filter({ hasText: example.explain });
      await expect(toggle).toHaveCount(1);
      const text = card.getByText(example.transitText);
      await expect(text).toBeHidden();
      await toggle.click();
      await expect(text).toBeVisible();
      await expect(card.locator("details[open]")).toContainText(example.born);
      await expect(card.getByText(example.what, { exact: true })).toBeVisible();
      await expect(card.getByText(example.why, { exact: true })).toBeVisible();
      // Terms link to their glossary entries.
      await expect(
        card.locator(`details[open] a[href^="${localizedHref("/glossary", example.language)}#"]`).first()
      ).toBeVisible();
      await toggle.click();
      await expect(text).toBeHidden();

      // Every card has its own, named for screen readers after the transit.
      await new ReadingsPage(page, example.language).showAllTransits();
      const cards = await page.getByRole("article").count();
      await expect(page.locator("article summary").filter({ hasText: example.explain })).toHaveCount(cards);

      const positions = page
        .locator("section")
        .filter({ has: page.getByRole("heading", { name: example.natalPositions, exact: true }) });
      await positions.locator("summary").filter({ hasText: example.explain }).click();
      await expect(positions.locator("details[open]")).toContainText(example.what);
    });

    test("explains each part of the birth chart", async ({ page }) => {
      await showResults(page, "chart");

      // What a birth chart is waits, closed, at the top (#293).
      const intro = page.getByText(example.introText);
      await expect(intro).toBeHidden();
      await page.locator("summary").filter({ hasText: example.intro }).click();
      await expect(intro).toBeVisible();

      // The wheel's toggle asks what it is (#293); ten planets, the nodes, the angles, the houses and the aspects.
      await expect(page.locator("summary").filter({ hasText: example.wheel })).toHaveCount(1);
      const toggles = page.locator("summary").filter({ hasText: example.explain });
      await expect(toggles).toHaveCount(14);

      const planets = page
        .locator("section")
        .filter({ has: page.getByRole("heading", { name: example.planets, exact: true }) });
      const sun = planets.getByRole("listitem").first();
      await sun.locator("summary").filter({ hasText: example.explain }).click();
      await expect(sun.getByText(example.planetText)).toBeVisible();
      await expect(sun.locator("details[open]")).toContainText(example.born);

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
      const moon = planets.getByRole("listitem").nth(1);
      await moon.locator("summary").filter({ hasText: example.explain }).click();
      await expect(moon.getByText(example.approximate)).toBeVisible();

      // The Sun barely moves in half a day: no note.
      const sun = planets.getByRole("listitem").first();
      await sun.locator("summary").filter({ hasText: example.explain }).click();
      await expect(sun.locator("details[open]")).toBeVisible();
      await expect(sun.getByText(example.approximate)).toHaveCount(0);
    });
  });
}
