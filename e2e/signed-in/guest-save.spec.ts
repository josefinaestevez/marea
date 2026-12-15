import { expect, test } from "./fixtures";
import { labels } from "../pages/account";
import { ReadingsPage } from "../pages/readings";

test("a signed-out reader's Save button opens the sign-in window, and the reading is saved once signed in", async ({
  page,
  account,
  db,
}) => {
  await page.goto("/transits");
  const readings = new ReadingsPage(page, "en");
  await readings.fillBirthDetails();
  await readings.submit("transits");
  await expect(page.getByRole("heading", { name: "Your natal positions", exact: true })).toBeVisible();

  const save = page.getByRole("button", { name: labels.saveReading, exact: true });
  await expect(save).toBeVisible();
  await expect(page.getByText("Sign in or create an account to save this reading to your journal.")).toBeVisible();

  await save.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("textbox", { name: "Email address" }).fill(account.email);
  await dialog.getByPlaceholder("Password", { exact: true }).fill(account.password);
  await dialog.locator("form").getByRole("button", { name: labels.signIn, exact: true }).click();
  await expect(dialog).toBeHidden();

  // The reading on screen stays, and the save asked for is finished without pressing Save again (#320).
  await expect(page.getByRole("heading", { name: "Your natal positions", exact: true })).toBeVisible();
  await expect(page.getByText("Sign in or create an account to save this reading to your journal.")).toBeHidden();
  await expect(page.getByText("You’re signed in. Reading saved.", { exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Saved in your journal" })).toBeVisible();
  await expect(save).toBeHidden();
  await expect.poll(async () => (await db.readings()).length).toBe(1);
});
