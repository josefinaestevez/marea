import { expectNoSeriousViolations } from "../fixtures/axe";
import { AccountMenu } from "../pages/account";
import { ReadingsPage } from "../pages/readings";
import { toast } from "../pages/toast";
import { expect, expectUnchanged, test } from "./fixtures";

// A signed-in reader's home (#366, "Your day"): their sky today, the readings, and their journal.

test("opens on the reader's day: their big three, today's strongest transits and their latest readings", async ({
  page,
  db,
  account,
}) => {
  const me = await db.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15" });
  await db.addReading(me, undefined, { calculatedFor: "2026-12-10T12:00:00Z" });
  await db.addReading(null, undefined, {
    calculatedFor: "2026-12-12T12:00:00Z",
    reading: { kind: "synastry", names: ["Ada", "Bea"] },
  });

  await page.goto("/");
  await new AccountMenu(page).signIn(account);
  await expect(page.getByRole("heading", { level: 1, name: "Your day" })).toBeVisible();
  // Born 15 June 1990 at 14:30 in Paris: a Gemini Sun.
  await expect(
    page.getByRole("list", { name: "Your Sun, Moon and Ascendant" }).getByRole("listitem").first()
  ).toContainText("Gemini");
  const today = page.getByRole("region", { name: "Today in your sky" });
  const transits = today.getByRole("listitem");
  await expect(transits.first()).toBeVisible();
  expect(await transits.count()).toBeLessThanOrEqual(3);
  await expect(today.getByRole("link", { name: "See all your transits" })).toHaveAttribute("href", "/transits");

  // The readings, each with a line about the reader.
  const cards = page.getByRole("list", { name: "Readings" }).getByRole("link");
  await expect(cards).toHaveCount(4);
  // Not the strongest again, which Today in your sky already names (#381): how many there are, and what's next.
  await expect(cards.filter({ hasText: "Your transits" })).toHaveAccessibleDescription(
    /^\d+ transits? (is|are) active for you today\.|^A quiet sky/
  );
  await expect(page.getByText(/^Strongest right now: /)).toHaveCount(0);

  // The latest journal entries, newest first.
  const journal = page.getByRole("region", { name: "From your journal" });
  const entries = journal.getByRole("listitem");
  await expect(entries).toHaveCount(2);
  await expect(entries.first()).toContainText("Synastry");
  await expect(entries.nth(1)).toContainText("Transits");
  // Each entry is named by what it shows, so voice control finds it by its words (#379).
  await expect(entries.nth(1).getByRole("link")).toHaveAccessibleName(
    /^Transits\s*Ada \(you\) · December 10, 2026 at \d{1,2}:\d{2}\s[AP]M$/
  );
  await expectNoSeriousViolations(page, test.info(), "your day");
  await entries.nth(1).getByRole("link").click();
  await expect(page).toHaveURL(/\/journal\/[0-9a-f-]+$/);
  await expectUnchanged(() => db.readings().then((rows) => rows.length), 2);
});

test("asks a reader without their own details to add them, here, and says when the journal is empty", async ({
  page,
  db,
  account,
}) => {
  await page.goto("/");
  await new AccountMenu(page).signIn(account);
  await page.goto("/es");
  await expect(page.getByRole("heading", { level: 1, name: "Tu día" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Añade tus datos de nacimiento" })).toBeVisible();
  // The readings in Spanish.
  await expect(page.getByRole("list", { name: "Lecturas" }).getByRole("link")).toHaveCount(4);
  await expect(page.getByText("Todavía no has guardado nada. Las lecturas que guardes aparecerán aquí.")).toBeVisible();
  await expectUnchanged(() => db.profiles(), []);

  // One step: the form opens here, and saving lands on their day (#382).
  await page.getByRole("button", { name: "Añadir mis datos", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Añade tus datos de nacimiento" });
  await dialog.getByRole("textbox", { name: /^Nombre/ }).fill("Ada");
  await new ReadingsPage(page, "es").fillBirthDetails("1990-06-15");
  await dialog.getByRole("button", { name: "Guardar datos", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(toast(page, "Se han guardado tus datos.")).toBeVisible();
  await expect(page).toHaveURL(/\/es$/);
  await expect(page.getByRole("region", { name: "Hoy en tu cielo" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Tu día" })).toBeFocused();
  expect(await db.profiles()).toEqual([
    expect.objectContaining({ name: "Ada", is_self: true, birth_date: "1990-06-15", birth_time: "14:30:00" }),
  ]);
});

test("without a birth time, the Ascendant's ask edits their details on the time field (#384)", async ({
  page,
  db,
  account,
}) => {
  await db.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15", birth_time: null });
  await page.goto("/");
  await new AccountMenu(page).signIn(account);
  await page.getByRole("button", { name: "Add a birth time to see it", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Edit your details" });
  const time = new ReadingsPage(page, "en").birthTime;
  await expect(time).toBeFocused();
  await time.fill("14:30");
  await dialog.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: "Add a birth time to see it", exact: true })).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1, name: "Your day" })).toBeFocused();
  expect(await db.profiles()).toEqual([expect.objectContaining({ name: "Ada", birth_time: "14:30:00" })]);
});

test("offers Try again when the journal list doesn't load", async ({ page, db, account }) => {
  await db.addReading(null, undefined, { calculatedFor: "2026-12-10T12:00:00Z" });
  const readings = /\/rest\/v1\/marea_saved_readings\?/;
  await page.route(readings, (route) =>
    route.request().method() === "GET" ? route.fulfill({ status: 500, json: { message: "down" } }) : route.fallback()
  );
  await page.goto("/");
  await new AccountMenu(page).signIn(account);
  const journal = page.getByRole("region", { name: "From your journal" });
  await expect(journal.getByText("We couldn’t load your journal just now.")).toBeVisible();

  // Back up: Try again lists the entry (#380).
  await page.unroute(readings);
  await journal.getByRole("button", { name: "Try again" }).click();
  await expect(journal.getByRole("listitem")).toHaveCount(1);
});
