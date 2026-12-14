import { expect, test } from "./fixtures";
import { AccountMenu } from "../pages/account";

// Guests don't download the Supabase client (#250); these check that the header still follows the session.

test("a guest's tab shows a sign-in from another tab once the reader comes back to it", async ({
  page,
  db,
  account,
}) => {
  await page.goto("/transits");
  const menu = new AccountMenu(page);
  await expect(menu.signInButton).toBeEnabled();

  const other = await page.context().newPage();
  await other.goto("/");
  await new AccountMenu(other).signIn(account);
  await other.close();

  await page.bringToFront();
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await expect(menu.menuButton).toBeVisible();
  expect(await db.profiles()).toEqual([]);
});

test("a reader with a session is signed in on arrival, and the sign-in page moves on", async ({
  page,
  db,
  account,
}) => {
  await page.goto("/");
  await new AccountMenu(page).signIn(account);

  await page.goto("/chart");
  await expect(new AccountMenu(page).menuButton).toBeVisible();
  await page.goto("/sign-in?next=%2Fjournal");
  await expect(page).toHaveURL(/\/journal$/);
  expect(await db.readings()).toEqual([]);
});
