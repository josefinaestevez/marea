import { expect, test } from "./fixtures/providers";
import { ReadingsPage } from "./pages/readings";

// Today's transits change every day, so these check the sections and their order, not their words.
for (const example of [
  {
    language: "en",
    locale: "en-US",
    startHere: "Start here",
    prompt: "A question for today",
    glance: "Your energy for the day",
    headings: ["Where the weight falls", "Easy or tense", "Slow and quick"],
    cards: /^(Main themes|Active transits)$/,
    howToRead: "What are transits?",
    wheel: /^Two-chart wheel: the birth chart inside, the sky of this reading/,
    wheelLegend: /^Inside: the birth chart, Sun to Saturn, with its houses/,
  },
  {
    language: "es",
    locale: "es-AR",
    startHere: "Para empezar",
    prompt: "Una pregunta para hoy",
    glance: "Tu energía del día",
    headings: ["Dónde recae el peso", "Fluido o tenso", "Lentos y rápidos"],
    cards: /^(Lo principal|Tránsitos activos)$/,
    howToRead: "¿Qué son los tránsitos?",
    wheel: /^Rueda doble: la carta natal dentro, el cielo de esta lectura/,
    wheelLegend: /^Dentro: la carta natal, del Sol a Saturno, con sus casas/,
  },
] as const) {
  test.describe(`Transits: the day at a glance (${example.language})`, () => {
    test.use({ locale: example.locale });

    test("open the reading with one glance, ending on the day's question, before the cards", async ({ page }) => {
      const readings = new ReadingsPage(page, example.language);
      await page.goto(example.language === "es" ? "/es/transits" : "/transits");
      await readings.fillBirthDetails();
      await readings.submit("transits");

      // The wheel: today's sky around the birth chart, with its houses and angles (the details have a birth time).
      const wheel = page.getByRole("img", { name: example.wheel });
      await expect(wheel).toBeVisible();
      await expect(page.getByRole("figure").filter({ has: wheel }).getByText(example.wheelLegend)).toBeVisible();

      const glance = page.getByRole("region", { name: example.glance, exact: true });
      for (const name of example.headings) {
        // A heading that links to the glossary also names where the link opens.
        await expect(glance.getByRole("heading", { level: 3, name: new RegExp(`^${name}`) })).toBeVisible();
      }
      // One opening, not two (#361): no Start here, and the day's question closes the glance.
      await expect(page.getByRole("region", { name: example.startHere, exact: true })).toHaveCount(0);
      const prompt = glance.getByRole("region", { name: example.prompt, exact: true });
      await expect(prompt.getByText(/\?$/)).toBeVisible();

      // What transits are, the wheel, the day at a glance, then the cards.
      const tops = await Promise.all(
        [
          page.getByText(example.howToRead, { exact: true }),
          wheel,
          glance,
          page.getByRole("heading", { level: 2, name: example.cards }),
        ].map(async (locator) => (await locator.boundingBox())!.y)
      );
      expect(tops).toEqual([...tops].sort((a, b) => a - b));
    });
  });
}
