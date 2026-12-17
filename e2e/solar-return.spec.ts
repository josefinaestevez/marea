import { returnContactText } from "@/lib/interpretations/chart-pairs";
import { localizedHref } from "@/lib/localized-href";
import { expect, test } from "./fixtures/providers";
import { ReadingsPage } from "./pages/readings";

for (const example of [
  {
    language: "en",
    locale: "en-US",
    returnDate: /June 1[45], 2025/,
    chartTab: "Birth chart",
    title: "Your solar return",
    placeLabel: "Place of the solar return",
    year: "Year",
    yearShown: "Year: 2025",
    birthplace: "(birthplace)",
    moment: "Moment of the return",
    startHere: "Start here",
    glance: "The year at a glance",
    question: "A question to sit with",
    wheel: /^Chart wheel of the solar return/,
    planets: "Planets and nodes",
    readList: "How to read this list",
    yearList: "at the moment of your solar return",
    intro: "What is a solar return?",
    introText: "A solar return is the chart for the exact moment",
    chartTitle: "Your birth chart",
    compareTitle: "The year against the birth chart",
    biWheel: /Two-chart wheel: the birth chart inside/,
    thisYear: "This year",
    against: "Against my birth chart",
    highlights: "Highlights",
    focusText: /in the year’s own chart the Sun is in the \d+(st|nd|rd|th) house/,
    ascendantIn: /The year’s Ascendant lands in the birth chart’s \d+(st|nd|rd|th) house/,
    inNatalHouses: "Where the year falls in the birth chart",
    house: /\d+(st|nd|rd|th) house · .*Ascendant/,
    allAspects: /^All \d+ aspects to the birth chart$/,
    crossAspect: /Year’s \w+ .+ birth \w+/,
    keyContact: /^Year’s Moon .*trine birth Mercury/,
    noNatalHouses: "The birth chart’s houses need a birth time",
    themes: "Themes that repeat",
    themeLines: [
      /^4th house \(.+\): the Sun in the year’s chart and the year’s ruler \(Jupiter\) in the year’s chart\.$/,
    ],
    keyContacts: "Key contacts",
    firstContact: /^Year’s Saturn .*opposition birth Ascendant \(on the birth Descendant\)Angle · 1\.2° orb$/,
    onAngles: "On the birth chart’s angles",
    emphasisedHouse:
      /^6th house · .*Emphasised.*Year’s Ascendant: meeting the world.*Year’s Saturn: structure, commitment and responsibility/,
  },
  {
    language: "es",
    locale: "es-AR",
    returnDate: /1[45] de junio de 2025/,
    chartTab: "Carta natal",
    title: "Tu revolución solar",
    placeLabel: "Lugar de la revolución solar",
    year: "Año",
    yearShown: "Año: 2025",
    birthplace: "(lugar de nacimiento)",
    moment: "Momento del retorno",
    startHere: "Para empezar",
    glance: "El año de un vistazo",
    question: "Una pregunta para pensar",
    wheel: /^Rueda de la revolución solar/,
    planets: "Planetas y nodos",
    readList: "Cómo leer esta lista",
    yearList: "en el momento de tu revolución solar",
    intro: "¿Qué es una revolución solar?",
    introText: "La revolución solar es la carta del momento exacto",
    chartTitle: "Tu carta natal",
    compareTitle: "El año frente a la carta natal",
    biWheel: /Rueda doble: la carta natal dentro/,
    thisYear: "Este año",
    against: "Frente a mi carta natal",
    highlights: "Lo más destacado",
    focusText: /en la propia carta del año, el Sol está en la casa \d+\.ª/,
    ascendantIn: /El Ascendente del año cae en la casa \d+\.ª natal/,
    inNatalHouses: "Dónde cae el año en la carta natal",
    house: /Casa \d+\.ª · .*Ascendente/,
    allAspects: /^Los \d+ aspectos con la carta natal$/,
    crossAspect: /\S+ del año .+ \S+ natal/,
    keyContact: /^Luna del año .*trígono Mercurio natal/,
    noNatalHouses: "Las casas de la carta natal requieren una hora",
    themes: "Temas que se repiten",
    themeLines: [
      /^Casa 4\.ª \(.+\): el Sol en la carta del año y el regente del año \(Júpiter\) en la carta del año\.$/,
    ],
    keyContacts: "Contactos clave",
    firstContact: /^Saturno del año .*oposición Ascendente natal \(en el Descendente natal\)Ángulo · 1,2° orbe$/,
    onAngles: "En los ángulos de la carta natal",
    emphasisedHouse:
      /^Casa 6\.ª · .*Destacada.*Ascendente del año: la forma de presentarse al mundo.*Saturno del año: estructura, compromiso y responsabilidad/,
  },
] as const) {
  test.describe(`Solar return (${example.language})`, () => {
    test.use({ locale: example.locale });

    test("casts the return for the current year, then another year, at the birthplace", async ({ page }) => {
      const readings = new ReadingsPage(page, example.language);
      await page.goto("/solar-return");
      await readings.fillBirthDetails();
      await readings.submit("solarReturn");

      await expect(page.getByRole("heading", { level: 1, name: example.title })).toBeVisible();
      await expect(page.getByText(example.moment, { exact: true })).toBeVisible();
      await expect(page.getByText(example.birthplace)).toBeVisible();
      // Like the birth chart (#347): the wheel, then one opening, the year at a glance, closed by the question.
      const glance = page.getByRole("region", { name: example.glance, exact: true });
      await expect(glance).toBeVisible();
      await expect(glance.getByRole("heading", { name: example.question, exact: true })).toBeVisible();
      await expect(page.getByRole("heading", { name: example.startHere, exact: true })).toHaveCount(0);
      const wheel = await page.getByRole("img", { name: example.wheel }).boundingBox();
      expect(wheel!.y).toBeLessThan((await glance.boundingBox())!.y);
      // Planets and nodes: one How to read this list, worded for the year.
      await readings.openGoDeeper();
      const planets = page
        .locator("section")
        .filter({ has: page.getByRole("heading", { name: example.planets, exact: true }) });
      const readList = planets.locator("summary").filter({ hasText: example.readList });
      await expect(readList).toHaveCount(1);
      await readList.click();
      await expect(planets.locator("details[open]")).toContainText(example.yearList);
      // What a solar return is waits, closed, at the top (#293).
      await expect(page.getByText(example.introText)).toBeHidden();
      await page.locator("summary").filter({ hasText: example.intro }).click();
      await expect(page.getByText(example.introText)).toBeVisible();

      // Another year from the same form as the birth details.
      await readings.changeReturn({ year: "2025" });
      // 15 June 1990 at 14:30 in Paris: the return falls on or next to the birthday.
      await expect(page.getByText(example.returnDate)).toBeVisible();
      await expect(page.getByText(example.yearShown)).toBeVisible();

      // Back to the first results (through the form): the year they were cast for, not the last one picked.
      await page.goBack();
      await page.goBack();
      await expect(page.getByText(example.moment, { exact: true })).toBeVisible();
      await expect(page.getByText(example.yearShown)).toBeHidden();
    });

    test("casts the return for another place, and back to the birthplace", async ({ page }) => {
      const readings = new ReadingsPage(page, example.language);
      const bodies: Record<string, unknown>[] = [];
      page.on("request", (request) => {
        if (new URL(request.url()).pathname === "/api/solar-return") bodies.push(request.postDataJSON());
      });
      await page.goto("/solar-return");
      await readings.fillBirthDetails();
      await readings.submit("solarReturn");
      await expect(page.getByText(example.moment, { exact: true })).toBeVisible();
      expect(bodies.at(-1)).not.toHaveProperty("returnLat");

      await readings.changeReturn({ place: "Paris" });
      await expect(page.getByText(example.birthplace)).toBeHidden();
      await expect(page.getByText(example.moment, { exact: true })).toBeVisible();
      expect(bodies.at(-1)).toMatchObject({ returnLat: 48.8566, returnLon: 2.3522 });

      // Emptied, the place is the birthplace again.
      await readings.changeReturn({ place: null });
      await expect(page.getByText(example.birthplace)).toBeVisible();
      await expect(page.getByText(example.moment, { exact: true })).toBeVisible();
      expect(bodies.at(-1)).not.toHaveProperty("returnLat");
    });

    test("reads the year against the birth chart, one wheel at a time", async ({ page }) => {
      const readings = new ReadingsPage(page, example.language);
      await page.goto("/solar-return");
      await readings.fillBirthDetails();
      // 2025 at the birthplace (Paris, 15 June 1990 at 14:30): a fixed return whose contacts the test can name.
      await page.getByLabel(example.year, { exact: true }).selectOption("2025");
      await readings.submit("solarReturn");
      await expect(page.getByText(example.returnDate)).toBeVisible();

      // The year's own chart first; the comparison is a switch away.
      const thisYear = page.getByRole("button", { name: example.thisYear, exact: true });
      const against = page.getByRole("button", { name: example.against, exact: true });
      await expect(thisYear).toHaveAttribute("aria-pressed", "true");
      await expect(page.getByRole("region", { name: example.glance, exact: true })).toBeVisible();
      await expect(page.getByRole("region", { name: example.compareTitle })).toBeHidden();

      await against.click();
      await expect(against).toHaveAttribute("aria-pressed", "true");
      const compare = page.getByRole("region", { name: example.compareTitle });
      await expect(compare.getByRole("img", { name: example.biWheel })).toBeVisible();
      await expect(page.getByRole("img", { name: /^Chart wheel of the solar return/ })).toBeHidden();
      await expect(page.getByRole("region", { name: example.glance, exact: true })).toBeHidden();

      const highlights = compare.getByRole("region", { name: example.highlights });
      await expect(highlights).toContainText(example.focusText);
      await expect(highlights).toContainText(example.ascendantIn);
      const themes = highlights.getByRole("region", { name: example.themes });
      await expect(themes.getByRole("listitem")).toHaveText([...example.themeLines]);
      const keyContacts = highlights.getByRole("region", { name: example.keyContacts });
      await expect(keyContacts.getByRole("listitem")).toHaveCount(5);
      await expect(keyContacts.getByRole("listitem").first()).toHaveText(example.firstContact);

      // Neptune and Saturn opposite the birth Ascendant, Jupiter on the birth Midheaven.
      const onAngles = compare.getByRole("region", { name: example.onAngles });
      await expect(onAngles.getByRole("listitem")).toHaveCount(3);

      const houses = compare.getByRole("region", { name: example.inNatalHouses });
      await expect(houses.getByRole("listitem").filter({ hasText: example.house })).toHaveCount(1);
      await expect(houses.getByRole("listitem").filter({ hasText: example.emphasisedHouse })).toHaveCount(1);

      const all = compare.getByText(example.allAspects);
      await expect(all).toBeVisible();
      await all.click();
      expect(await compare.locator("details li").count()).toBeGreaterThan(5);
      await expect(compare.locator("details li").first()).toContainText(example.crossAspect);
      // What a contact can mean (#209): shown under each contact, in the key contacts and the full list (#342).
      const meaning = returnContactText("Moon", "Mercury", "trine", example.language, true)!;
      await expect(keyContacts.getByRole("listitem").filter({ hasText: example.keyContact })).toContainText(meaning);
      const moonMercury = compare.locator("details li").filter({ hasText: example.keyContact });
      await expect(moonMercury.getByText(meaning)).toBeVisible();

      await thisYear.click();
      await expect(page.getByRole("region", { name: example.glance, exact: true })).toBeVisible();
    });

    test("explains that the birth chart's houses need a birth time, and still ranks the key contacts", async ({
      page,
    }) => {
      const readings = new ReadingsPage(page, example.language);
      await page.goto("/solar-return");
      await readings.fillBirthDetails("1990-06-15", "");
      await readings.submit("solarReturn");

      await page.getByRole("button", { name: example.against, exact: true }).click();
      const compare = page.getByRole("region", { name: example.compareTitle });
      await expect(compare.getByRole("img", { name: example.biWheel })).toBeVisible();
      await expect(compare.getByRole("note")).toContainText(example.noNatalHouses);
      await expect(compare.getByRole("region", { name: example.keyContacts }).getByRole("listitem")).toHaveCount(5);
      // Without a birth time there are no birth angles, and the return's own houses are too uncertain to repeat.
      await expect(compare.getByRole("region", { name: example.onAngles })).toHaveCount(0);
      await expect(compare.getByRole("region", { name: example.themes })).toHaveCount(0);
    });

    test("keeps the details when moving to the birth chart tab", async ({ page }) => {
      const readings = new ReadingsPage(page, example.language);
      await page.goto("/solar-return");
      await readings.fillBirthDetails();
      await readings.submit("solarReturn");
      await expect(page.getByRole("heading", { level: 1, name: example.title })).toBeVisible();

      await page.getByRole("link", { name: example.chartTab, exact: true }).first().click();
      await expect(page).toHaveURL(localizedHref("/chart", example.language));
      await expect(page.getByRole("heading", { level: 1, name: example.chartTitle })).toBeVisible();
    });
  });
}

test("shows a retry when the solar return fails", async ({ page }) => {
  const readings = new ReadingsPage(page, "en");
  await page.route("**/api/solar-return", (route) => route.fulfill({ status: 500, json: { error: "x" } }));
  await page.goto("/solar-return");
  await readings.fillBirthDetails();
  await readings.submit("solarReturn");

  await expect(page.getByText("We couldn’t calculate this solar return right now.")).toBeVisible();
  await page.unroute("**/api/solar-return");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByText("Moment of the return", { exact: true })).toBeVisible();
});
