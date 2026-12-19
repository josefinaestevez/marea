import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import { expect, expectUnchanged, linkInEmailTo, test, userByEmail } from "./fixtures";
import { expectNoSeriousViolations } from "../fixtures/axe";
import { AccountMenu } from "../pages/account";
import { ReadingsPage } from "../pages/readings";
import { toast } from "../pages/toast";
import { LANGUAGE_COOKIE } from "../../lib/language";

/** Signs in with the sign-in page's own form (not the header's window). */
async function signInOnPage(
  page: Page,
  { email, password }: { email: string; password: string },
  labels = { email: "Email address", password: "Password", signIn: "Sign in" }
) {
  const main = page.getByRole("main");
  await main.getByRole("textbox", { name: labels.email }).fill(email);
  await main.getByPlaceholder(labels.password, { exact: true }).fill(password);
  await main.locator("form").getByRole("button", { name: labels.signIn, exact: true }).click();
}

test("a signed-out visitor of a private page signs in on the sign-in page and comes back to it", async ({
  page,
  db,
  account,
}) => {
  await db.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15" });

  await page.goto("/account?from=email");
  await expect(page).toHaveURL(`/sign-in?next=${encodeURIComponent("/account?from=email")}`);
  await expect(page.getByRole("heading", { level: 1, name: "Welcome back" })).toBeVisible();
  await expectNoSeriousViolations(page, test.info(), "/sign-in");

  await signInOnPage(page, account);
  await expect(page).toHaveURL("/account?from=email");
  await expect(page.getByText("Ada (you)", { exact: true })).toBeVisible();
  await expectUnchanged(() => db.profiles().then((rows) => rows.length), 1);
});

/** A guest's Start on the home page, their details, and "Your sky" (#374). */
async function openYourSky(page: Page, language: "en" | "es") {
  const labels = {
    en: { start: "Start", submit: "See my sky", sky: "Your sky" },
    es: { start: "Empezar", submit: "Ver mi cielo", sky: "Tu cielo" },
  }[language];
  await page.waitForFunction(() => {
    const start = document.querySelector("main a[href$='/transits']");
    return Boolean(start && Object.keys(start).some((key) => key.startsWith("__reactProps")));
  });
  await page.getByRole("link", { name: labels.start, exact: true }).click();
  await new ReadingsPage(page, language).fillBirthDetails();
  await page.getByRole("button", { name: labels.submit, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: labels.sky })).toBeVisible();
}

/** The sign-in page the sky's Create account link opens: back to the account page with the kept sky's nonce. */
const SIGN_UP_FROM_SKY = new RegExp(
  `/sign-in\\?next=${encodeURIComponent("/account?keep_sky=")}[0-9a-f-]{36}&mode=signUp$`
);

test("a guest's Create account link under their sky leads through sign-in to their details, filled in", async ({
  page,
  db,
  account,
}) => {
  await page.goto("/");
  // A guest's sky lasts as long as the tab (#374), so it offers an account to keep it.
  await openYourSky(page, "en");
  await expect(page.getByRole("heading", { level: 2, name: "Keep your sky" })).toBeVisible();
  await page.getByRole("link", { name: "Create a free account", exact: true }).click();
  // The details are kept in this browser for the account page (#385).
  await expect(page).toHaveURL(SIGN_UP_FROM_SKY);
  expect(await page.evaluate(() => localStorage.getItem("pendingSky"))).toContain("1990-06-15");
  // It opens on Create an account (#358); an existing account switches to Sign in.
  await expect(page.getByRole("heading", { level: 1, name: "Create an account" })).toBeVisible();
  await page.getByRole("main").getByRole("button", { name: "Sign in", exact: true, pressed: false }).click();

  await signInOnPage(page, account);
  // The account page opens on "Add your birth details", filled in; the nonce and the stored copy are gone.
  const dialog = page.getByRole("dialog", { name: "Add your birth details" });
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/\/account$/);
  await expect(dialog.getByLabel("Birth date")).toHaveValue("1990-06-15");
  await expect(dialog.getByLabel(/^Birth time/)).toHaveValue("14:30");
  expect(await page.evaluate(() => localStorage.getItem("pendingSky"))).toBeNull();
  await dialog.getByRole("textbox", { name: "Name" }).fill("Ada");
  await dialog.getByRole("button", { name: "Save details", exact: true }).click();
  await expect(toast(page, "Your details were saved.")).toBeVisible();
  await expect(dialog).toHaveCount(0);

  await expect
    .poll(() => db.profiles())
    .toEqual([
      expect.objectContaining({ name: "Ada", is_self: true, birth_date: "1990-06-15", birth_time: "14:30:00" }),
    ]);
  await expectUnchanged(() => db.readings(), []);
});

test("a Spanish guest's Create account link under their sky keeps Spanish through sign-in", async ({
  page,
  db,
  account,
}) => {
  await page.goto("/es");
  await openYourSky(page, "es");
  await page.getByRole("link", { name: "Crear una cuenta gratuita", exact: true }).click();
  await expect(page).toHaveURL(SIGN_UP_FROM_SKY);
  await expect(page.getByRole("heading", { level: 1, name: "Crear una cuenta" })).toBeVisible();
  await page.getByRole("main").getByRole("button", { name: "Iniciar sesión", exact: true, pressed: false }).click();

  await signInOnPage(page, account, { email: "Correo electrónico", password: "Contraseña", signIn: "Iniciar sesión" });
  await expect(page.getByRole("heading", { level: 1, name: "Tu cuenta" })).toBeVisible();
  // Cancel leaves nothing saved, and the form doesn't come back on a reload.
  const dialog = page.getByRole("dialog", { name: "Añade tus datos de nacimiento" });
  await dialog.getByRole("button", { name: "Cancelar", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(/\/account$/);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Tu cuenta" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Añadir tus datos" })).toBeVisible();
  await expect(dialog).toHaveCount(0);
  await expectUnchanged(() => db.profiles(), []);
  await expectUnchanged(() => db.readings(), []);
});

test("a new email account made from the sky finds the details filled in after its confirmation link", async ({
  page,
  admin,
}) => {
  const email = `sky-reader-${randomUUID()}@phase.test`;
  try {
    await page.goto("/");
    await openYourSky(page, "en");
    await page.getByRole("link", { name: "Create a free account", exact: true }).click();
    const main = page.getByRole("main");
    await main.getByRole("textbox", { name: "Email address" }).fill(email);
    await main.getByPlaceholder("Password", { exact: true }).fill(`pw-${randomUUID()}`);
    await main.getByRole("button", { name: "Create an account", exact: true }).click();
    await expect(main.getByText("Check your email", { exact: true })).toBeFocused();

    // The link leaves for the auth callback and comes back to the account page, in another load of the app.
    await page.goto(await linkInEmailTo(email, /confirm/i));
    const dialog = page.getByRole("dialog", { name: "Add your birth details" });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByLabel("Birth date")).toHaveValue("1990-06-15");
    await expect(page).toHaveURL(/\/account$/);
  } finally {
    const user = await userByEmail(admin, email);
    if (user) await admin.auth.admin.deleteUser(user.id);
  }
});

test("a reader whose own details are saved isn't asked again by a sky kept for sign-up", async ({
  page,
  db,
  account,
}) => {
  await db.addProfile({ name: "Ada", is_self: true, birth_date: "1985-01-01" });
  await page.goto("/");
  await openYourSky(page, "en");
  await page.getByRole("link", { name: "Create a free account", exact: true }).click();
  await page.getByRole("main").getByRole("button", { name: "Sign in", exact: true, pressed: false }).click();
  await signInOnPage(page, account);
  await expect(page.getByText("Ada (you)", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/account$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(await page.evaluate(() => localStorage.getItem("pendingSky"))).toBeNull();
  await expectUnchanged(() => db.profiles().then((rows) => rows.map((row) => row.birth_date)), ["1985-01-01"]);
});

test("a guest who signs in on the home page's intro goes on to the readings, and later visits skip the intro", async ({
  page,
  db,
  account,
}) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Start", exact: true })).toBeVisible();
  await new AccountMenu(page).signIn(account);
  // An account means they know the app (#366): the intro gives way to their day.
  await expect(page.getByRole("heading", { level: 1, name: "Your day" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Open my journal" })).toBeVisible();

  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Your day" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Start", exact: true })).toHaveCount(0);
  await expectUnchanged(() => db.readings(), []);
});

test("the redirect and the sign-in page keep the reader's Spanish", async ({ page, db, account }) => {
  await page.context().addCookies([{ name: LANGUAGE_COOKIE, value: "es", url: test.info().project.use.baseURL! }]);

  await page.goto("/es/journal");
  await expect(page).toHaveURL(`/sign-in?next=${encodeURIComponent("/journal")}`);
  await expect(page.getByRole("heading", { level: 1, name: "Qué bueno verte de nuevo" })).toBeVisible();

  await signInOnPage(page, account, { email: "Correo electrónico", password: "Contraseña", signIn: "Iniciar sesión" });
  await expect(page).toHaveURL("/journal");
  await expect(page.getByRole("heading", { level: 1, name: "Mi diario" })).toBeVisible();
  await expectUnchanged(() => db.readings(), []);
});

test("a signed-in reader skips the sign-in page, and only goes to pages on the site", async ({ page, db, account }) => {
  await page.goto("/");
  await new AccountMenu(page).signIn(account);

  await page.goto(`/sign-in?next=${encodeURIComponent("/account")}`);
  await expect(page).toHaveURL("/account");

  await page.goto(`/sign-in?next=${encodeURIComponent("//evil.example")}`);
  await expect(page).toHaveURL("/");
  await expectUnchanged(() => db.profiles(), []);
});

test("signing out on a private page leads to the sign-in page when it is opened again", async ({
  page,
  db,
  account,
}) => {
  await page.goto("/");
  const menu = new AccountMenu(page);
  await menu.signIn(account);
  await menu.choose("My journal");
  await expect(page).toHaveURL("/journal");
  await menu.choose("Sign out");
  await expect(page).toHaveURL("/");

  await page.goto("/journal");
  await expect(page).toHaveURL(`/sign-in?next=${encodeURIComponent("/journal")}`);
  await expectUnchanged(() => db.readings(), []);
});
