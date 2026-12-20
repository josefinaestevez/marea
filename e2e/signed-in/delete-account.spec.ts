import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { Database, expect, expectUnchanged, signInFirst, test, type Account } from "./fixtures";
import { AccountMenu } from "../pages/account";
import { localSupabase } from "./local-supabase";

/** A throwaway account for one test, since deleting the worker's own account would break the tests after it. */
async function createAccount(admin: SupabaseClient, email: string): Promise<Account> {
  const password = `marea-e2e-${crypto.randomUUID()}`;
  const { data, error } = await admin.auth.admin.createUser({ email, password, email_confirm: true });
  if (error || !data.user) throw error ?? new Error(`Couldn't create ${email}`);
  return { id: data.user.id, email, password };
}

const doomed = test.extend<{ doomed: Account }>({
  doomed: async ({ admin }, provide, testInfo) => {
    const account = await createAccount(admin, `e2e-delete-${testInfo.workerIndex}-${Date.now()}@marea.test`);
    await provide(account);
    // Still there if the test failed before deleting it.
    await admin.auth.admin.deleteUser(account.id).catch(() => {});
  },
});

for (const example of [
  {
    language: "en",
    locale: "en-US",
    home: "/",
    button: "Delete my account",
    title: "Delete your account?",
    cancel: "Cancel",
    signIn: "Sign in",
  },
  {
    language: "es",
    locale: "es-AR",
    home: "/es",
    button: "Eliminar mi cuenta",
    title: "¿Eliminar tu cuenta?",
    cancel: "Cancelar",
    signIn: "Iniciar sesión",
  },
] as const) {
  doomed.describe(`Deleting the account (${example.language})`, () => {
    doomed.use({ locale: example.locale });

    doomed(
      "asks first, then deletes the sign-in and every row, and only the reader's",
      async ({ page, admin, doomed, account }) => {
        const own = new Database(admin, doomed.id);
        const me = await own.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15" });
        await own.addReading(me);
        const mine = new Database(admin, account.id);
        const stranger = await mine.addProfile({ name: "Zoe", is_self: true, birth_date: "1960-01-01" });
        await mine.addReading(stranger);

        await signInFirst(page, doomed);
        await page.goto("/account");
        await expect(page.getByText("Ada", { exact: false }).first()).toBeVisible();

        const remove = page.getByRole("button", { name: example.button, exact: true });
        const dialog = page.getByRole("dialog", { name: example.title });
        await remove.click();
        await dialog.getByRole("button", { name: example.cancel, exact: true }).click();
        await expect(dialog).toBeHidden();
        await expect(remove).toBeFocused();
        await expectUnchanged(async () => Boolean((await admin.auth.admin.getUserById(doomed.id)).data.user), true);

        await remove.click();
        await dialog.getByRole("button", { name: example.button, exact: true }).click();
        await expect(page).toHaveURL(example.home);
        await expect(page.getByRole("button", { name: example.signIn, exact: true })).toBeVisible();

        const { data } = await admin.auth.admin.getUserById(doomed.id);
        expect(data.user).toBeNull();
        expect(await own.profiles()).toEqual([]);
        expect(await own.readings()).toEqual([]);
        // Another account keeps its sign-in and rows.
        expect((await admin.auth.admin.getUserById(account.id)).data.user?.email).toBe(account.email);
        expect(await mine.profiles()).toHaveLength(1);
        expect(await mine.readings()).toHaveLength(1);

        // The private pages now ask to sign in, and the old password no longer works.
        await page.goto("/account");
        await expect(page).toHaveURL(/\/sign-in\?next=/);
        const { url, publishableKey } = localSupabase();
        const visitor = createClient(url, publishableKey, { auth: { persistSession: false } });
        const { error } = await visitor.auth.signInWithPassword({ email: doomed.email, password: doomed.password });
        expect(error).not.toBeNull();
      }
    );
  });
}

doomed("a failed deletion says so and keeps the reader signed in", async ({ page, admin, doomed }) => {
  await page.route("**/api/account", (route) =>
    route.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: "x" }) })
  );
  await signInFirst(page, doomed);
  await page.goto("/account");

  const remove = page.getByRole("button", { name: "Delete my account", exact: true });
  await remove.click();
  await page
    .getByRole("dialog", { name: "Delete your account?" })
    .getByRole("button", { name: "Delete my account", exact: true })
    .click();
  // Next's route announcer is an alert too.
  await expect(page.getByRole("alert").filter({ hasText: "Couldn’t delete your account. Try again." })).toBeVisible();
  await expect(page).toHaveURL("/account");
  await expect(new AccountMenu(page).menuButton).toBeVisible();
  expect((await admin.auth.admin.getUserById(doomed.id)).data.user?.email).toBe(doomed.email);
});
