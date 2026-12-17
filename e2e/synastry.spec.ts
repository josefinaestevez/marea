import { localizedHref } from "@/lib/localized-href";
import { expect, test } from "./fixtures/providers";
import { ReadingsPage } from "./pages/readings";

for (const example of [
  {
    language: "en",
    title: "Synastry",
    name: "Name (optional)",
    first: "First person",
    second: "Second person",
    useDetails: "Use these details",
    results: "Ana and Leo",
    swapped: "Leo and Ana",
    wheel: /Two-chart wheel: Ana’s chart inside, Leo’s in the outer ring/,
    themes: ["Attraction", "Communication", "Support", "Friction"],
    themesTitle: "How the two charts meet",
    keyContacts: "Key contacts",
    meaningToggle: "What this can mean",
    allAspects: /^All \d+ aspects, by theme$/,
    compositeAspects: /^(All \d+ aspects|1 aspect)$/,
    aspect: /^(Ana’s \w+) .+ (Leo’s \w+)/,
    anaInLeo: "Ana’s planets in Leo’s houses",
    leoHouses: "Leo’s houses need a birth time.",
    leoInAna: "Leo’s planets in Ana’s houses",
    house: /\d+(st|nd|rd|th) house · /,
    sunRole: "Sun: identity, vitality and purpose",
    balance: "Elements and modalities",
    together: "Together",
    togetherLine: /^Together, the two lean most toward .+ signs\.$/,
    leoOnAna: "Leo’s planets on Ana’s Ascendant and Midheaven",
    anaOnLeo: "Ana’s planets on Leo’s Ascendant and Midheaven",
    swap: "Swap inside and outside",
    changeDetails: "Change details",
    change: "Change Ana",
    composite: "The relationship as one chart",
    compositeSun: /Sun · .+ \d+°\d{2}′.*identity, vitality and purpose/,
    compositeNoHouses: "The composite’s houses need both birth times.",
    compositeHouse: /Sun · .+ \d+°\d{2}′ · \d+(st|nd|rd|th) house/,
  },
  {
    language: "es",
    title: "Sinastría",
    name: "Nombre (opcional)",
    first: "Primera persona",
    second: "Segunda persona",
    useDetails: "Usar estos datos",
    results: "Ana y Leo",
    swapped: "Leo y Ana",
    wheel: /Rueda doble: la carta de Ana dentro, la de Leo en el anillo exterior/,
    themes: ["Atracción", "Comunicación", "Apoyo", "Fricción"],
    themesTitle: "Cómo se encuentran las dos cartas",
    keyContacts: "Contactos clave",
    meaningToggle: "Qué puede significar",
    allAspects: /^Los \d+ aspectos, por tema$/,
    compositeAspects: /^(Los \d+ aspectos|1 aspecto)$/,
    aspect: /^(\S+ de Ana) .+ (\S+ de Leo)/,
    anaInLeo: "Planetas de Ana en las casas de Leo",
    leoHouses: "Las casas de Leo necesitan una hora de nacimiento.",
    leoInAna: "Planetas de Leo en las casas de Ana",
    house: /Casa \d+\.ª · /,
    sunRole: "Sol: identidad, vitalidad y propósito",
    balance: "Elementos y modalidades",
    together: "En conjunto",
    togetherLine: /^En conjunto, las dos se inclinan sobre todo hacia signos .+\.$/,
    leoOnAna: "Planetas de Leo en el Ascendente y el Medio Cielo de Ana",
    anaOnLeo: "Planetas de Ana en el Ascendente y el Medio Cielo de Leo",
    swap: "Intercambiar dentro y fuera",
    changeDetails: "Cambiar datos",
    change: "Cambiar Ana",
    composite: "La relación como una sola carta",
    compositeSun: /Sol · .+ \d+°\d{2}′.*identidad, vitalidad y propósito/,
    compositeNoHouses: "Las casas de la carta compuesta necesitan las dos horas de nacimiento.",
    compositeHouse: /Sol · .+ \d+°\d{2}′ · Casa \d+\.ª/,
  },
] as const) {
  test.describe(`Synastry (${example.language})`, () => {
    test("compares two people entered in the form", async ({ page }) => {
      const readings = new ReadingsPage(page, example.language);
      await page.goto(localizedHref("/synastry", example.language));
      await expect(page.getByRole("heading", { level: 1, name: example.title })).toBeVisible();

      // The first person, with a birth time.
      await readings.waitForHydration();
      await page.getByLabel(example.name).fill("Ana");
      await readings.fillBirthDetails();
      await page.getByRole("button", { name: example.useDetails, exact: true }).click();

      // Then the second, without one: focus moves to their step.
      await expect(page.getByRole("heading", { name: example.second })).toBeFocused();
      await expect(page.getByText("Ana", { exact: true })).toBeVisible();
      await page.getByLabel(example.name).fill("Leo");
      await readings.fillBirthDetails("1985-01-02", "");
      await page.getByRole("button", { name: example.useDetails, exact: true }).click();

      const results = page.getByRole("heading", { level: 2, name: example.results });
      await expect(results).toBeFocused();
      await expect(page.getByRole("img", { name: example.wheel })).toBeVisible();
      // The strongest contacts come first, each with its theme: at most five.
      const keyContacts = page.getByRole("region", { name: example.keyContacts });
      await expect(keyContacts.getByRole("heading", { level: 3 })).toHaveText(example.keyContacts);
      const contacts = keyContacts.getByRole("listitem");
      await expect(contacts.first()).toContainText(example.aspect);
      await expect(contacts.first()).toContainText(new RegExp(example.themes.join("|")));
      expect(await contacts.count()).toBeLessThanOrEqual(5);
      // Each aspect among them says what it can mean, without AI.
      await expect(keyContacts.getByRole("listitem").getByRole("paragraph").first()).toHaveText(/\S{3,}.+\./);
      // The themes, houses and composite are under Go deeper, as on the other readings (#312).
      await readings.openGoDeeper();
      // The theme lists sit behind one closed toggle, as All aspects (#351), with each meaning under its line.
      const themes = page.getByRole("region", { name: example.themesTitle });
      await expect(page.getByRole("heading", { level: 4, name: example.themes[0], exact: true })).toBeHidden();
      await themes.getByText(example.allAspects).click();
      await expect(themes.getByRole("listitem").getByRole("paragraph").first()).toHaveText(/\S{3,}.+\./);
      await expect(themes.getByText(example.meaningToggle)).toHaveCount(0);
      for (const theme of example.themes) {
        await expect(page.getByRole("heading", { level: 4, name: theme, exact: true })).toBeVisible();
      }
      await expect(page.getByRole("listitem").filter({ hasText: example.aspect }).first()).toBeVisible();
      // Leo has a birthplace but no birth time, so no houses of his own; Ana's planets can't be placed in them.
      await expect(page.getByRole("heading", { name: example.anaInLeo })).toBeVisible();
      await expect(page.getByText(example.leoHouses)).toBeVisible();
      await expect(page.getByRole("heading", { name: example.leoInAna })).toBeVisible();
      await expect(page.getByRole("listitem").filter({ hasText: example.house }).first()).toBeVisible();
      // Each person's element and modality balance, and the two together.
      const balance = page.getByRole("region", { name: example.balance });
      await expect(balance.getByRole("columnheader", { name: "Ana" })).toBeVisible();
      await expect(balance.getByRole("columnheader", { name: "Leo" })).toBeVisible();
      await expect(balance.getByRole("columnheader", { name: example.together })).toBeVisible();
      await expect(balance.getByRole("listitem").filter({ hasText: example.togetherLine })).toBeVisible();
      // Each placed planet says what it brings to that house.
      await expect(page.getByRole("listitem").filter({ hasText: example.sunRole }).last()).toBeVisible();
      // Ana has a birth time, so Leo's planets can be on her angles; Leo has none, so no list for his.
      await expect(page.getByRole("heading", { name: example.leoOnAna })).toBeVisible();
      await expect(page.getByRole("heading", { name: example.anaOnLeo })).toHaveCount(0);

      // The composite: one chart from the midpoints, each planet with its sign and role; no houses without
      // Leo's birth time.
      const composite = page.getByRole("region", { name: example.composite });
      await expect(composite.getByRole("heading", { level: 3 })).toHaveText(example.composite);
      await expect(composite.getByRole("img")).toBeVisible();
      await expect(composite.getByRole("listitem").filter({ hasText: example.compositeSun })).toBeVisible();
      await expect(composite.getByText(example.compositeNoHouses)).toBeVisible();
      // Its aspects sit behind one toggle too (#353), each meaning under its line; no list keeps a toggle per item.
      await composite.getByText(example.compositeAspects).click();
      await expect(composite.getByRole("listitem").getByRole("paragraph").first()).toHaveText(/\S{3,}.+\./);
      await expect(page.getByText(example.meaningToggle)).toHaveCount(0);

      // Swapping puts Leo inside.
      await page.getByRole("button", { name: example.swap }).click();
      await expect(page.getByRole("heading", { level: 2, name: example.swapped })).toBeVisible();

      // Changing a person reopens their details as entered: one Change details in the bar asks whose (#310).
      await page.getByRole("button", { name: example.changeDetails, exact: true }).click();
      await page.getByRole("button", { name: example.change }).click();
      await expect(page.getByRole("heading", { name: example.second })).toBeFocused();
      await expect(page.getByLabel(example.name)).toHaveValue("Ana");
      await expect(readings.birthDate).toHaveValue("1990-06-15");
    });

    test("gives the composite houses when both birth times are known", async ({ page }) => {
      const readings = new ReadingsPage(page, example.language);
      await page.goto(localizedHref("/synastry", example.language));
      await readings.waitForHydration();
      await readings.fillBirthDetails();
      await page.getByRole("button", { name: example.useDetails, exact: true }).click();
      await expect(page.getByRole("heading", { name: example.second })).toBeFocused();
      await readings.fillBirthDetails("1985-01-02", "08:15");
      await page.getByRole("button", { name: example.useDetails, exact: true }).click();

      await readings.openGoDeeper();
      const composite = page.getByRole("region", { name: example.composite });
      await expect(composite.getByRole("listitem").filter({ hasText: example.compositeHouse })).toBeVisible();
      await expect(composite.getByText(example.compositeNoHouses)).toHaveCount(0);
    });
  });
}

test("offers to try again when the comparison fails", async ({ page }) => {
  await page.route("**/api/synastry", (route) => route.fulfill({ status: 500, json: { error: "x" } }));
  const readings = new ReadingsPage(page, "en");
  await page.goto("/synastry");
  await readings.fillBirthDetails();
  await page.getByRole("button", { name: "Use these details", exact: true }).click();
  await readings.fillBirthDetails("1985-01-02", "");
  await page.getByRole("button", { name: "Use these details", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toContainText(
    "We couldn’t compare these charts right now."
  );

  await page.unroute("**/api/synastry");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Person 1 and Person 2" })).toBeVisible();
  await expect(page.getByRole("region", { name: "Key contacts" })).toBeVisible();
});

test("reopens a person the comparison turned down, showing what to fix", async ({ page }) => {
  await page.route("**/api/synastry", (route) =>
    route.fulfill({
      status: 400,
      json: { error: "x", field: "birthDate", birthDateError: "tooEarly", person: "b" },
    })
  );
  const readings = new ReadingsPage(page, "en");
  await page.goto("/synastry");
  await readings.fillBirthDetails();
  await page.getByRole("button", { name: "Use these details", exact: true }).click();
  await page.getByLabel("Name (optional)").fill("Leo");
  await readings.fillBirthDetails("1985-01-02", "");
  await page.getByRole("button", { name: "Use these details", exact: true }).click();

  await expect(page.getByText("Leo’s birth details need a change before the charts can be compared.")).toBeVisible();
  await page.getByRole("alert").getByRole("button", { name: "Change Leo" }).click();
  // Focus goes straight to the field to fix.
  await expect(readings.birthDate).toBeFocused();
  await expect(page.getByLabel("Name (optional)")).toHaveValue("Leo");
  await expect(page.getByText("The birth date must be January 1, 1800 or later.")).toBeVisible();
});
