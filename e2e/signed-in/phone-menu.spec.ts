import { devices } from "@playwright/test";
import { expect, signInFirst, test } from "./fixtures";
import { AccountMenu } from "../pages/account";

// One menu on a phone (#332): the account links sit in the header's menu, under the readings, not in a second one.
// The iPhone 13's screen, without its defaultBrowserType, which only a project can set.
const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices["iPhone 13"];
test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch });

const examples = [
  {
    language: "English",
    locale: "en-US",
    path: "/transits",
    menu: "Menu",
    account: "Account",
    transits: "Transits",
    journal: "My journal",
    accountPage: "Your account",
    signOut: "Sign out",
    signIn: "Sign in",
  },
  {
    language: "Spanish",
    locale: "es-ES",
    path: "/es/transits",
    menu: "Menú",
    account: "Cuenta",
    transits: "Tránsitos",
    journal: "Mi diario",
    accountPage: "Tu cuenta",
    signOut: "Cerrar sesión",
    signIn: "Iniciar sesión",
  },
] as const;

for (const example of examples) {
  test.describe(`Phone header menu (${example.language})`, () => {
    test.use({ locale: example.locale });

    test("has the email and account links under the readings, and no Account menu", async ({ page, account }) => {
      await signInFirst(page, account);
      await page.goto(example.path);
      await expect(page.getByRole("button", { name: example.account, exact: true })).toBeHidden();

      const menuButton = page.getByRole("button", { name: example.menu, exact: true });
      await menuButton.click();
      const menu = page.locator(`[id="${await menuButton.getAttribute("aria-controls")}"]`);
      await expect(menu.getByText(account.email, { exact: true })).toBeVisible();
      const items = menu.locator("a, button");
      await expect(items.first()).toHaveText(example.transits);
      await expect(items.nth(-3)).toHaveText(example.journal);
      await expect(items.nth(-2)).toHaveText(example.accountPage);
      await expect(items.last()).toHaveText(example.signOut);

      await menu.getByRole("link", { name: example.journal, exact: true }).click();
      await expect(page).toHaveURL("/journal");
      await expect(menuButton).toHaveAttribute("aria-expanded", "false");
    });
  });
}

test("signs out from the home page's menu, which then has none", async ({ page, account }) => {
  await signInFirst(page, account);
  await page.goto("/");
  const menu = new AccountMenu(page);
  await expect(menu.menuButton).toBeHidden();
  await menu.phoneMenuButton.click();
  await page.getByRole("button", { name: "Sign out", exact: true }).click();

  await expect(page).toHaveURL("/");
  await expect(menu.signInButton).toBeVisible();
  // Home has no reading links in its bar, so a guest has no menu at all.
  await expect(menu.phoneMenuButton).toHaveCount(0);
  const cookies = await page.context().cookies();
  expect(cookies.filter((cookie) => cookie.name.startsWith("sb-"))).toEqual([]);
});
