import { expect, expectUnchanged, test } from "./fixtures";
import { AccountMenu, labels, SignedInReadings } from "../pages/account";

test.beforeEach(async ({ page, account }) => {
  await page.goto("/");
  await new AccountMenu(page).signIn(account);
});

test("Transits never asks before leaving an unsaved reading (#331)", async ({ page, db }) => {
  await db.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15" });
  const nav = page.getByRole("navigation");

  await page.goto("/transits");
  await expect(page.getByRole("button", { name: labels.saveReading, exact: true })).toBeVisible();

  // A link off the page leaves at once, saving nothing.
  await nav.getByRole("link", { name: "Birth chart", exact: true }).click();
  await expect(page).toHaveURL("/chart");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1, name: "Your birth chart" })).toBeVisible();

  // Back on Transits the reading can still be saved; the account menu leaves without asking too.
  await nav.getByRole("link", { name: "Transits", exact: true }).click();
  await expect(page.getByRole("button", { name: labels.saveReading, exact: true })).toBeVisible();
  await new AccountMenu(page).choose("My journal");
  await expect(page).toHaveURL("/journal");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expectUnchanged(() => db.readings(), []);
});

test("Birth chart asks before leaving unsaved details: Cancel, Don't save, Save", async ({ page, db }) => {
  await db.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15" });
  const readings = new SignedInReadings(page);
  const nav = page.getByRole("navigation");
  const dialog = readings.leaveDialog("chart");

  await page.goto("/chart");
  await expect.poll(() => readings.shownPerson()).toBe("Ada (you)");
  // Ada's details are saved, so there's nothing to ask about.
  await readings.switchTo(labels.someoneElse);
  await readings.fillBirthDetails("1979-11-23");
  await readings.name.fill("Cleo");
  await readings.submit("chart");
  await expect.poll(() => readings.shownPerson()).toBe("Cleo");

  // Cancel: stays on the chart, nothing saved.
  await nav.getByRole("link", { name: "Transits", exact: true }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("textbox", { name: /^Name/ })).toHaveValue("Cleo");
  await dialog.getByRole("button", { name: labels.cancel, exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(page).toHaveURL("/chart");
  await expect.poll(() => readings.shownPerson()).toBe("Cleo");
  await expectUnchanged(() => db.profiles().then((rows) => rows.length), 1);

  // Don't save (here from Change details): back to the form with the details, nothing saved.
  await readings.changeDetails.click();
  await dialog.getByRole("button", { name: labels.dontSave, exact: true }).click();
  await expect(readings.birthDate).toHaveValue("1979-11-23");
  await expectUnchanged(() => db.profiles().then((rows) => rows.length), 1);

  // Save: stores the details under the name given, then leaves.
  await readings.name.fill("Cleo");
  await readings.submit("chart");
  await expect.poll(() => readings.shownPerson()).toBe("Cleo");
  await nav.getByRole("link", { name: "Transits", exact: true }).click();
  await dialog.getByRole("textbox", { name: /^Name/ }).fill("Cleo M.");
  await dialog.getByRole("button", { name: labels.saveDetails, exact: true }).click();
  await expect(page).toHaveURL("/transits");
  await expect.poll(() => readings.shownPerson()).toBe("Cleo M.");
  expect(await db.profiles()).toEqual([
    expect.objectContaining({ name: "Ada", is_self: true }),
    expect.objectContaining({ name: "Cleo M.", is_self: false, birth_date: "1979-11-23" }),
  ]);
});

test("Back and Forward bring back an unsaved reading", async ({ page, db }) => {
  await db.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15" });
  const save = page.getByRole("button", { name: labels.saveReading, exact: true });

  // Reached through the home page, so Back stays inside the app (no page load, no prompt).
  await page.getByRole("link", { name: "Your transits", exact: true }).click();
  await expect(save).toBeVisible();
  // Back on the home page, Your day asks for today's transits itself; wait for that before listening.
  const homeTransits = page.waitForResponse((response) => response.url().endsWith("/api/transits"));
  await page.goBack();
  await expect(page).toHaveURL("/");
  await homeTransits;

  let calculated = false;
  page.on("request", (request) => {
    if (request.url().endsWith("/api/transits")) calculated = true;
  });
  await page.goForward();
  await expect(save).toBeVisible();
  expect(calculated).toBe(false);
});

test("Save details on Birth chart saves the details without leaving", async ({ page, db }) => {
  await db.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15" });
  const readings = new SignedInReadings(page);

  await page.goto("/chart");
  await expect.poll(() => readings.shownPerson()).toBe("Ada (you)");
  // Ada's details are saved already, so there is nothing to save.
  await expect(page.getByRole("button", { name: labels.saveDetails, exact: true })).toBeHidden();

  await readings.switchTo(labels.someoneElse);
  await readings.fillBirthDetails("1979-11-23");
  await readings.name.fill("Cleo");
  await readings.submit("chart");
  await expect.poll(() => readings.shownPerson()).toBe("Cleo");

  // Next to Change details; the dialog only asks whether to save, with no way to "leave".
  await page.getByRole("button", { name: labels.saveDetails, exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Save these birth details?" });
  await expect(dialog.getByRole("button", { name: labels.dontSave, exact: true })).toBeHidden();
  await dialog.getByRole("textbox", { name: /^Name/ }).fill("Cleo M.");
  await dialog.getByRole("button", { name: labels.saveDetails, exact: true }).click();
  await expect(dialog).toBeHidden();

  await expect(page).toHaveURL("/chart");
  await expect(page.getByRole("button", { name: labels.saveDetails, exact: true })).toBeHidden();
  // The button it was opened from has gone, so focus moves on to Change details (#302).
  await expect(readings.changeDetails).toBeFocused();
  expect(await db.profiles()).toEqual([
    expect.objectContaining({ name: "Ada", is_self: true }),
    expect.objectContaining({ name: "Cleo M.", is_self: false, birth_date: "1979-11-23" }),
  ]);
});
