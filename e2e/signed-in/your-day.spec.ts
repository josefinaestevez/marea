import { expectNoSeriousViolations } from "../fixtures/axe";
import { AccountMenu } from "../pages/account";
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
  await expect(page.getByText(/^Strongest right now: |^A quiet sky for you today\.$/)).toBeVisible();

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

test("asks a reader without their own details to add them, and says when the journal is empty", async ({
  page,
  db,
  account,
}) => {
  await page.goto("/");
  await new AccountMenu(page).signIn(account);
  await page.goto("/es");
  await expect(page.getByRole("heading", { level: 1, name: "Tu día" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Añade tus datos de nacimiento" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Añadir mis datos" })).toHaveAttribute("href", "/account");
  // The readings in Spanish.
  await expect(page.getByRole("list", { name: "Lecturas" }).getByRole("link")).toHaveCount(4);
  await expect(page.getByText("Todavía no has guardado nada. Las lecturas que guardes aparecerán aquí.")).toBeVisible();
  await expectUnchanged(() => db.profiles(), []);
});

test("offers Try again when the journal list doesn't load", async ({ page, db, account }) => {
  await db.addReading(null, undefined, { calculatedFor: "2026-12-10T12:00:00Z" });
  const readings = /\/rest\/v1\/phase_saved_readings\?/;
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
