import { randomUUID } from "node:crypto";
import { LANGUAGE_COOKIE } from "../../lib/language";
import { expect, expectUnchanged, linkInEmailTo, test, userByEmail } from "./fixtures";
import { AccountMenu, labels } from "../pages/account";
import { ReadingsPage } from "../pages/readings";
import { toast } from "../pages/toast";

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
  // Confirmed in a toast, with what the journal keeps and a link to the saved reading (#356).
  await expect(toast(page, /^You’re signed in\. Reading saved\. /)).toBeVisible();
  // The line is the confirmation: no link to the journal takes Save's place (#324).
  await expect(page.getByRole("link", { name: "Saved in your journal" })).toHaveCount(0);
  await expect(save).toBeHidden();
  await expect.poll(async () => (await db.readings()).length).toBe(1);
});

// Google and Apple leave the page (#348): the reading is kept in this browser and saved once the reader is back,
// signed in. The local stack has no Google provider, so the test stops at Supabase's authorize endpoint, signs in with
// a password instead, and then opens the page the auth callback would have come back to.
test("a guest's save survives a Google sign-in that leaves the page", async ({ page, account, db }) => {
  await page.goto("/transits");
  const readings = new ReadingsPage(page, "en");
  await readings.fillBirthDetails();
  await readings.submit("transits");
  await page.getByRole("button", { name: labels.saveReading, exact: true }).click();

  let caught: (url: URL) => void = () => {};
  const sent = new Promise<URL>((resolve) => (caught = resolve));
  await page.route(
    (url) => url.pathname.endsWith("/auth/v1/authorize"),
    async (route) => {
      caught(new URL(route.request().url()));
      await route.fulfill({ status: 200, contentType: "text/html", body: "<title>Google</title>" });
    }
  );
  await page.getByRole("dialog").getByRole("button", { name: "Continue with Google", exact: true }).click();
  const authorize = await sent;
  expect(authorize.searchParams.get("provider")).toBe("google");
  // Back to the same page, carrying the save's nonce: only this sign-in finishes it.
  const next = new URL(authorize.searchParams.get("redirect_to")!).searchParams.get("next")!;
  expect(next).toMatch(/^\/transits\?finish_save=[0-9a-f-]{36}$/);
  expect(await db.readings()).toEqual([]);

  // Signing in without it (from the header, say) saves nothing.
  await page.goto(`/sign-in?next=${encodeURIComponent("/transits")}`);
  const main = page.getByRole("main");
  await main.getByRole("textbox", { name: "Email address" }).fill(account.email);
  await main.getByPlaceholder("Password", { exact: true }).fill(account.password);
  await main.locator("form").getByRole("button", { name: labels.signIn, exact: true }).click();
  await expect(page).toHaveURL("/transits");
  await expect(new AccountMenu(page).menuButton).toBeVisible();
  await expectUnchanged(() => db.readings().then((rows) => rows.length), 0);

  // Coming back from Google: the auth callback lands on `next` signed in.
  await page.goto(next);
  // Back signed in, the reading is saved and opened from the journal: the page came back without it.
  await expect.poll(async () => (await db.readings()).length).toBe(1);
  const [saved] = await db.readings();
  await expect(page).toHaveURL(`/journal/${saved.id}`);
  // The saved reading, open: not linked to a person, so worded for anyone.
  await expect(page.getByRole("heading", { level: 2, name: /^Transits for / })).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete reading", exact: true })).toBeVisible();

  // Taken once: coming back to the page doesn't save it again.
  await page.goto(next);
  await expect(new AccountMenu(page).menuButton).toBeVisible();
  await expectUnchanged(() => db.readings().then((rows) => rows.length), 1);
  // The nonce, used, leaves the address.
  await expect(page).toHaveURL("/transits");
});

test("a guest's save survives creating an account, in Spanish", async ({ page, admin }) => {
  const email = `guest-save-${randomUUID()}@phase.test`;
  try {
    await page.context().addCookies([{ name: LANGUAGE_COOKIE, value: "es", url: test.info().project.use.baseURL! }]);
    await page.goto("/es/transits");
    const readings = new ReadingsPage(page, "es");
    await readings.fillBirthDetails();
    await readings.submit("transits");
    await page.getByRole("button", { name: "Guardar lectura", exact: true }).click();

    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Regístrate", exact: true }).click();
    await dialog.getByRole("textbox", { name: "Correo electrónico" }).fill(email);
    await dialog.getByPlaceholder("Contraseña", { exact: true }).fill(`pw-${randomUUID()}`);
    await dialog.getByRole("button", { name: "Crear una cuenta", exact: true }).click();
    await expect(dialog.getByText("Revisa tu correo", { exact: true })).toBeVisible();
    // Closing the window keeps the save for the link.
    await dialog.getByRole("button", { name: "Cerrar", exact: true }).first().click();
    await expect(dialog).toBeHidden();

    // The link opens in another tab of the same browser.
    const link = await linkInEmailTo(email, /confirm/i);
    const tab = await page.context().newPage();
    await tab.goto(link);
    const user = await userByEmail(admin, email);
    const readingsOf = async () => {
      const { data, error } = await admin.from("phase_saved_readings").select("id").eq("user_id", user!.id);
      if (error) throw error;
      return data;
    };
    await expect.poll(async () => (await readingsOf()).length).toBe(1);
    const [saved] = await readingsOf();
    await expect(tab).toHaveURL(new RegExp(`/journal/${saved.id}$`));
    await expect(tab.getByRole("button", { name: "Eliminar lectura", exact: true })).toBeVisible();
  } finally {
    const user = await userByEmail(admin, email);
    if (user) await admin.auth.admin.deleteUser(user.id);
  }
});
