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
  const question = page.getByRole("heading", { level: 2, name: "A question for today" });
  expect((await savedNote.boundingBox())!.y).toBeLessThan((await question.boundingBox())!.y);
  const asked = await question.locator("xpath=following-sibling::p").textContent();
  await expect(page.getByRole("button", { name: labels.saveReading, exact: true })).toBeHidden();
  await expectUnchanged(() => db.readings().then((rows) => rows.length), 1);

  await new AccountMenu(page).choose("My journal");
  await expect(page).toHaveURL("/journal");
  // Saved transits are titled by their kind, like solar returns and synastries.
  const entry = page.getByRole("link", { name: /^Transits · .* · Ada \(you\)$/ });
  await expect(entry).toHaveCount(1);
  await expect(page.getByRole("button", { name: /^Delete Transits · .* · Ada \(you\)$/ })).toBeVisible();
  await entry.click();

  await expect(page).toHaveURL(`/journal/${saved.id}`);
  await expect(page.getByRole("heading", { level: 2, name: heading })).toBeVisible();
  await expect(page.getByText("Ada (you)", { exact: true })).toBeVisible();
  // The journal asks the same question as the transits page did.
  await expect(page.getByRole("heading", { level: 2, name: "A question for today" })).toBeVisible();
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
  const backWays = [
    () => page.getByRole("button", { name: labels.cancel, exact: true }).click(),
    () => page.getByRole("button", { name: "Back to the results", exact: true }).click(),
    () => page.goBack(),
  ];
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
