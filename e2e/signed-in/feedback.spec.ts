import { expect, test } from "./fixtures";
import { AccountMenu } from "../pages/account";

test("Feedback replies to the account's email instead of asking for one (#442)", async ({ page, account, db }) => {
  const bodies: unknown[] = [];
  // Never reaches the route, so no email is sent; the route's use of the session is in its unit tests.
  await page.route(
    (url) => url.pathname === "/api/feedback",
    async (route) => {
      bodies.push(route.request().postDataJSON());
      await route.fulfill({ json: { ok: true } });
    }
  );

  await page.goto("/");
  await new AccountMenu(page).signIn(account);
  await page.getByRole("contentinfo").getByRole("link", { name: "Feedback", exact: true }).click();
  await expect(page).toHaveURL(/\/feedback$/);

  await expect(page.getByText(`We’ll reply to ${account.email}.`, { exact: true })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Your email" })).toHaveCount(0);

  await page.getByRole("textbox", { name: "Your message", exact: true }).fill("The wheel is lovely.");
  await page.getByRole("button", { name: "Send feedback", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Thank you", exact: true })).toBeFocused();
  expect(bodies).toEqual([{ type: "general", message: "The wheel is lovely.", email: account.email }]);
  // Feedback saves nothing to the account.
  expect(await db.profiles()).toEqual([]);
  expect(await db.readings()).toEqual([]);
});
