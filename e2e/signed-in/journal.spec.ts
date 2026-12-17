import { expect, expectUnchanged, test } from "./fixtures";
import { AccountMenu, labels, SignedInReadings } from "../pages/account";

test.beforeEach(async ({ page, account }) => {
  await page.goto("/");
  await new AccountMenu(page).signIn(account);
});

test("saves today's reading, then opens and deletes it in the journal", async ({ page, db }) => {
  const me = await db.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15" });

  const before = Date.now();
  await page.goto("/transits");
  await page.getByRole("button", { name: labels.saveReading, exact: true }).click();
  await expect(page.getByText(labels.readingSaved)).toBeVisible();

  const [saved] = await db.readings();
  expect(await db.readings()).toEqual([expect.objectContaining({ profile_id: me })]);
  const calculatedFor = new Date(saved.calculated_for);
  expect(calculatedFor.getTime()).toBeGreaterThanOrEqual(before - 1000);
  expect(calculatedFor.getTime()).toBeLessThanOrEqual(Date.now());
  // Dated from the calculation, not the clock now, so the test holds across midnight.
  const heading = `Your transits for ${calculatedFor.toLocaleDateString("en-US", { dateStyle: "long" })}`;
  await expect(page.getByRole("heading", { level: 1, name: heading })).toBeVisible();

  // The browser's "today" pinned to the calculation's, for the same reason.
  await page.clock.setFixedTime(calculatedFor);
  // Today's saved reading is shown as saved when Ada's transits open again.
  await page.reload();
  const savedNote = page.getByText("You saved this reading today.");
  await expect(savedNote).toBeVisible();
  // Right under the dated title, above the day's question.
  const question = page.getByRole("heading", { level: 3, name: "A question for today" });
  expect((await savedNote.boundingBox())!.y).toBeLessThan((await question.boundingBox())!.y);
  const asked = await question.locator("xpath=following-sibling::p").textContent();
  await expect(page.getByRole("button", { name: labels.saveReading, exact: true })).toBeHidden();
  await expectUnchanged(() => db.readings().then((rows) => rows.length), 1);

  await new AccountMenu(page).choose("My journal");
  await expect(page).toHaveURL("/journal");
  // Named like every kind (#330): what it is, whom it's for, then the day.
  const entry = page.getByRole("link", { name: /^Transits · Ada \(you\) · \w+ \d+, \d{4} at \d+:\d{2}\s[AP]M$/ });
  await expect(entry).toHaveCount(1);
  await expect(page.getByRole("button", { name: /^Delete Transits · Ada \(you\) · / })).toBeVisible();
  await entry.click();

  await expect(page).toHaveURL(`/journal/${saved.id}`);
  await expect(page.getByRole("heading", { level: 2, name: heading })).toBeVisible();
  await expect(page.getByText("Ada (you)", { exact: true })).toBeVisible();
  // The journal asks the same question as the transits page did.
  await expect(page.getByRole("heading", { level: 3, name: "A question for today" })).toBeVisible();
  await expect(page.getByText(asked!, { exact: true })).toBeVisible();

  // Cancelling the confirmation keeps it.
  const deleteButton = page.getByRole("button", { name: "Delete reading", exact: true });
  const dialog = page.getByRole("dialog", { name: "Delete this reading?" });
  await deleteButton.click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("This can’t be undone.");
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(deleteButton).toBeFocused();
  await expect(page).toHaveURL(`/journal/${saved.id}`);
  await expectUnchanged(() => db.readings().then((rows) => rows.length), 1);

  await deleteButton.click();
  await dialog.getByRole("button", { name: "Delete reading", exact: true }).click();
  await expect(page).toHaveURL("/journal");
  await expect(page.getByText("You haven’t saved any readings yet.")).toBeVisible();
  // Nothing to filter in an empty journal.
  await expect(page.getByRole("group", { name: "Reading type" })).toBeHidden();
  expect(await db.readings()).toEqual([]);
  // Deleting a reading keeps the person.
  expect(await db.profiles()).toHaveLength(1);
});

test("a long name wraps in the list on a phone", async ({ page, db }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await db.addReading(await db.addProfile({ name: "N".repeat(80), is_self: true, birth_date: "1990-06-15" }));

  await page.goto("/journal");
  await expect(page.getByRole("link", { name: /N{80}/ })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
});

test("filters the journal by kind and person, grouped by month (#330)", async ({ page, db }) => {
  const ada = await db.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15" });
  const bea = await db.addProfile({ name: "Bea", birth_date: "1985-03-02" });
  const synastry = (names: [string, string]) => ({ kind: "synastry", names });
  await db.addReading(ada, undefined, { calculatedFor: "2026-12-10T12:00:00Z" });
  await db.addReading(null, undefined, { calculatedFor: "2026-12-01T12:00:00Z", reading: synastry(["Ada", "Bea"]) });
  await db.addReading(bea, undefined, { calculatedFor: "2026-11-05T12:00:00Z" });
  await db.addReading(null, undefined, { calculatedFor: "2026-10-01T12:00:00Z", reading: synastry(["Cy", "Dee"]) });
  await db.addReading(ada, undefined, {
    calculatedFor: "2026-06-15T10:00:00Z",
    reading: { kind: "solar-return", year: 2026, timezone: "Europe/Madrid" },
  });

  await page.goto("/journal");
  const rows = page.getByRole("main").getByRole("listitem").getByRole("link");
  const months = page.getByRole("main").getByRole("heading", { level: 2 });
  const kinds = page.getByRole("group", { name: "Reading type" });
  const person = page.getByLabel("Person", { exact: true });
  // Every kind named the same way, under its month.
  await expect
    .poll(() => rows.evaluateAll((links) => links.map((link) => link.getAttribute("aria-label"))))
    .toEqual([
      // Named with the time where two could be saved the same day.
      expect.stringMatching(/^Transits · Ada \(you\) · December 10, 2026 at \d/),
      expect.stringMatching(/^Synastry · Ada and Bea · December 1, 2026 at \d/),
      expect.stringMatching(/^Transits · Bea · November 5, 2026 at \d/),
      expect.stringMatching(/^Synastry · Cy and Dee · October 1, 2026 at \d/),
      "Solar return 2026 · Ada (you) · June 15, 2026",
    ]);
  await expect(months).toHaveText(["December 2026", "November 2026", "October 2026", "June 2026"]);

  await kinds.getByRole("button", { name: "Synastry", exact: true }).click();
  await expect(page).toHaveURL("/journal?type=synastry");
  await expect(rows).toHaveCount(2);
  // A synastry is found by the people it names.
  await person.selectOption({ label: "Bea" });
  await expect(page).toHaveURL(`/journal?type=synastry&person=${bea}`);
  await expect(rows).toHaveAccessibleName(/^Synastry · Ada and Bea · December 1, 2026 at /);

  // Every kind for Bea: her transits and the synastry naming her.
  await kinds.getByRole("button", { name: "All", exact: true }).click();
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(1)).toHaveAccessibleName(/^Transits · Bea · November 5, 2026 at /);

  // Back from a reading returns to the same list.
  await rows.nth(1).click();
  await expect(page).toHaveURL(/\/journal\/[0-9a-f-]+$/);
  await page.goBack();
  await expect(page).toHaveURL(`/journal?person=${bea}`);
  await expect(person).toHaveValue(bea);
  await expect(rows).toHaveCount(2);

  await kinds.getByRole("button", { name: "Solar returns", exact: true }).click();
  await expect(page.getByText("No saved readings match these filters.")).toBeVisible();
  await person.selectOption({ label: "Ada (you)" });
  await expect(rows).toHaveAccessibleName("Solar return 2026 · Ada (you) · June 15, 2026");
  await expect(months).toHaveText(["June 2026"]);

  // In Spanish too.
  await page.goto("/es");
  await page.getByRole("link", { name: "Abrir mi diario", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Mi diario" })).toBeVisible();
  await page.getByRole("group", { name: "Tipo de lectura" }).getByRole("button", { name: "Tránsitos" }).click();
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toHaveAccessibleName(/^Tránsitos · Ada \(tú\) · 10 de diciembre de 2026 a las \d/);
  await expect(months).toHaveText(["Diciembre de 2026", "Noviembre de 2026"]);
});

test("paging moves focus to the journal heading", async ({ page, db }) => {
  await Promise.all(Array.from({ length: 21 }, () => db.addReading(null)));

  await page.goto("/journal");
  const heading = page.getByRole("heading", { level: 1 });
  for (const button of ["More readings", "Previous readings"]) {
    await page.getByRole("button", { name: button }).click();
    await expect(heading).toBeFocused();
  }
});

test("the home page's journal link opens the journal, in English and Spanish", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Open my journal", exact: true }).click();
  await expect(page).toHaveURL("/journal");
  await expect(page.getByRole("heading", { level: 1, name: "My journal" })).toBeVisible();

  await page.goto("/es");
  await expect(
    page.getByText("Las lecturas, revoluciones solares y sinastrías que guardes se quedan en tu diario.")
  ).toBeVisible();
  await page.getByRole("link", { name: "Abrir mi diario", exact: true }).click();
  await expect(page).toHaveURL("/journal");
  await expect(page.getByRole("heading", { level: 1, name: "Mi diario" })).toBeVisible();
});

test("saved transits stay saved after Change details and back (#291)", async ({ page, db }) => {
  await db.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15" });
  await page.goto("/transits");
  const save = page.getByRole("button", { name: labels.saveReading, exact: true });
  await save.click();
  await expect(page.getByText(labels.readingSaved)).toBeVisible();
  await expect.poll(() => db.readings().then((rows) => rows.length)).toBe(1);

  const changeDetails = page.getByRole("button", { name: labels.changeDetails, exact: true });
  const backWays = [() => page.getByRole("button", { name: labels.cancel, exact: true }).click(), () => page.goBack()];
  for (const goBack of backWays) {
    await changeDetails.click();
    await expect(changeDetails).toBeHidden();
    await goBack();
    await expect(changeDetails).toBeVisible();
    // Still saved: no Save button, and no second journal row.
    await expect(page.getByText(labels.readingSaved)).toBeAttached();
    await expect(save).toBeHidden();
    await expectUnchanged(() => db.readings().then((rows) => rows.length), 1);
  }

  // Opened again as today's saved reading, it stays shown as saved after Change details and Back too.
  const [saved] = await db.readings();
  await page.clock.setFixedTime(new Date(saved.calculated_for));
  await page.reload();
  const savedNote = page.getByText("You saved this reading today.");
  await expect(savedNote).toBeVisible();
  await changeDetails.click();
  await page.getByRole("button", { name: labels.cancel, exact: true }).click();
  await expect(savedNote).toBeVisible();
  await expect(save).toBeHidden();
  await expectUnchanged(() => db.readings().then((rows) => rows.length), 1);

  // Nothing unsaved, so leaving Transits doesn't ask.
  await new AccountMenu(page).choose("My journal");
  await expect(page).toHaveURL("/journal");
});

test("each person's transits keep their own saved state on Back, Forward and after the journal (#291)", async ({
  page,
  db,
}) => {
  const ada = await db.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15" });
  const bea = await db.addProfile({ name: "Bea", birth_date: "1985-03-02" });
  const readings = new SignedInReadings(page);
  const save = page.getByRole("button", { name: labels.saveReading, exact: true });
  const saved = page.getByText(labels.readingSaved);
  const people = () => db.readings().then((rows) => rows.map((row) => row.profile_id).sort());

  await page.goto("/transits");
  await save.click();
  await expect(saved).toBeAttached();
  await readings.switchTo("Bea");
  await expect.poll(() => readings.shownPerson()).toBe("Bea");
  await expect(save).toBeVisible();

  // Back to Ada: still saved, and Bea's unsaved reading didn't unmark it.
  await page.goBack();
  await expect.poll(() => readings.shownPerson()).toBe("Ada (you)");
  await expect(saved).toBeAttached();
  await expect(save).toBeHidden();
  // Forward to Bea: still unsaved, and Ada's saved reading didn't mark it.
  await page.goForward();
  await expect.poll(() => readings.shownPerson()).toBe("Bea");
  await expect(save).toBeVisible();
  await save.click();
  await expect(saved).toBeAttached();
  await expect.poll(people).toEqual([ada, bea].sort());

  // Back to Ada: shown as saved, and Bea's journal entry isn't overwritten with Ada's reading.
  await page.goBack();
  await expect.poll(() => readings.shownPerson()).toBe("Ada (you)");
  await expect(saved).toBeAttached();
  await expect(save).toBeHidden();
  await expectUnchanged(people, [ada, bea].sort());

  // Off to the journal (nothing unsaved, so no question) and Back: still saved.
  await new AccountMenu(page).choose("My journal");
  await expect(page).toHaveURL("/journal");
  await page.goBack();
  await expect.poll(() => readings.shownPerson()).toBe("Ada (you)");
  await expect(saved).toBeAttached();
  await expect(save).toBeHidden();
});

test("today's saved reading deleted elsewhere is offered to save again after Back (#291)", async ({ page, db }) => {
  await db.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15" });
  const save = page.getByRole("button", { name: labels.saveReading, exact: true });
  await page.goto("/transits");
  await save.click();
  await expect(page.getByText(labels.readingSaved)).toBeAttached();
  const [row] = await db.readings();
  await page.clock.setFixedTime(new Date(row.calculated_for));
  await page.reload();
  const savedNote = page.getByText("You saved this reading today.");
  await expect(savedNote).toBeVisible();

  // Deleted in the journal, then Back: no longer claimed as saved, and saving it again keeps one row.
  await new AccountMenu(page).choose("My journal");
  await page.getByRole("button", { name: /^Delete Transits · / }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /^Delete/ })
    .click();
  await expect.poll(() => db.readings().then((rows) => rows.length)).toBe(0);
  await page.goBack();
  await expect(save).toBeVisible();
  await expect(savedNote).toBeHidden();
  await save.click();
  await expect(page.getByText(labels.readingSaved)).toBeAttached();
  await expect.poll(() => db.readings()).toEqual([expect.objectContaining({ id: row.id })]);
});
