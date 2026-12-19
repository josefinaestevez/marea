import { createClient } from "@supabase/supabase-js";
import { PARIS, expect, expectUnchanged, signInFirst, test } from "./fixtures";
import { localSupabase } from "./local-supabase";
import { AccountMenu, labels, SignedInReadings } from "../pages/account";
import { ReadingsPage } from "../pages/readings";
import { toast } from "../pages/toast";

test("Delete my data removes every saved person and reading, and only the reader's", async ({
  page,
  db,
  admin,
  account,
  otherAccount,
}) => {
  const me = await db.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15" });
  const bea = await db.addProfile({ name: "Bea", birth_date: "1985-03-02" });
  await db.addReading(me);
  await db.addReading(bea);
  const stranger = await db.addProfile({ name: "Zoe", is_self: true, birth_date: "1960-01-01" }, otherAccount.id);
  await db.addReading(stranger, otherAccount.id);

  await page.goto("/");
  const menu = new AccountMenu(page);
  await menu.signIn(account);
  await menu.choose("Your account");
  await expect(page).toHaveURL("/account");
  // Your own details have their own section; the list holds everyone else.
  const mine = page.getByRole("button", { name: "Delete my birth details", exact: true });
  const people = page.getByRole("listitem").filter({ has: page.getByRole("button", { name: /^Delete / }) });
  await expect(mine).toBeVisible();
  await expect(people).toHaveCount(1);
  await expect(page.getByText("Ada (you)", { exact: true })).toBeVisible();
  await expect(page.getByText("Bea", { exact: true })).toBeVisible();
  await expect(page.getByText("Zoe")).toHaveCount(0);

  const deleteAll = page.getByRole("button", { name: "Delete my data", exact: true });
  const dialog = page.getByRole("dialog", { name: "Delete all your data?" });
  await deleteAll.click();
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(dialog).toBeHidden();
  await expect(deleteAll).toBeFocused();
  await expect(people).toHaveCount(1);
  await expectUnchanged(() => db.profiles().then((rows) => rows.length), 2);
  await expectUnchanged(() => db.readings().then((rows) => rows.length), 2);

  await deleteAll.click();
  await expect(dialog).toContainText("This can’t be undone.");
  await dialog.getByRole("button", { name: "Delete my data", exact: true }).click();
  await expect(toast(page, "All your saved people and readings were deleted.")).toBeVisible();
  await expect(page.getByText("Your birth details aren’t saved yet.", { exact: false })).toBeVisible();
  await expect(page.getByText("You haven’t saved anyone else yet.", { exact: false })).toBeVisible();
  await expect(mine).toHaveCount(0);
  await expect(people).toHaveCount(0);

  expect(await db.profiles()).toEqual([]);
  expect(await db.readings()).toEqual([]);
  // Another account's data stays, and so does the reader's sign-in.
  expect(await db.profiles(otherAccount.id)).toHaveLength(1);
  expect(await db.readings(otherAccount.id)).toHaveLength(1);
  const { data } = await admin.auth.admin.getUserById(account.id);
  expect(data.user?.email).toBe(account.email);
  await expect(menu.menuButton).toBeVisible();

  // Nothing left to open: the readings page starts from an empty form for the reader's own details.
  await menu.choose("My journal");
  await expect(page.getByText("You haven’t saved any readings yet.")).toBeVisible();
  await page.goto("/transits");
  await expect(new SignedInReadings(page).formPersonChosen).toHaveText(labels.you);
  await expect(page.getByRole("textbox", { name: "Birth date", exact: true })).toHaveValue("");
});

for (const example of [
  {
    language: "en",
    locale: "en-US",
    remove: "Delete Bea",
    title: "Delete Bea?",
    cancel: "Cancel",
    confirm: "Delete",
    people: "Saved people",
  },
  {
    language: "es",
    locale: "es-AR",
    remove: "Eliminar a Bea",
    title: "¿Eliminar a Bea?",
    cancel: "Cancelar",
    confirm: "Eliminar",
    people: "Personas guardadas",
  },
] as const) {
  test.describe(`Deleting a person (${example.language})`, () => {
    test.use({ locale: example.locale });

    test("asks in the app, and keeps their readings", async ({ page, db, account }) => {
      const bea = await db.addProfile({ name: "Bea", birth_date: "1985-03-02" });
      await db.addReading(bea);
      // Signed in through the English sign-in window, then read in the test's language.
      await signInFirst(page, account);
      await page.goto("/account");

      const remove = page.getByRole("button", { name: example.remove, exact: true });
      const dialog = page.getByRole("dialog", { name: example.title });
      await remove.click();
      await dialog.getByRole("button", { name: example.cancel, exact: true }).click();
      await expect(dialog).toBeHidden();
      await expect(remove).toBeFocused();
      await expectUnchanged(() => db.profiles().then((rows) => rows.length), 1);

      await remove.click();
      await dialog.getByRole("button", { name: example.confirm, exact: true }).click();
      await expect(remove).toHaveCount(0);
      await expect(page.getByRole("heading", { name: example.people, exact: true })).toBeFocused();
      expect(await db.profiles()).toEqual([]);
      expect(await db.readings()).toEqual([expect.objectContaining({ profile_id: null })]);
    });
  });
}

test("shows the account in sections, in order", async ({ page, db, account }) => {
  await db.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15" });
  await signInFirst(page, account);
  await page.goto("/account");

  await expect(page.getByRole("heading", { level: 1, name: "Your account" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2 })).toHaveText([
    "You",
    "Saved people",
    "Sign-in",
    "Privacy and data",
  ]);
  const signIn = page.getByRole("region", { name: "Sign-in" });
  await expect(signIn).toContainText(account.email);
  await expect(signIn).toContainText("Email and password");
  await expect(signIn.getByRole("button", { name: "Sign out", exact: true })).toBeVisible();
  await expect(page.getByText("Ada (you)", { exact: true })).toBeVisible();
});

test("My data's old address opens the account page", async ({ page, account }) => {
  await signInFirst(page, account);
  await page.goto("/my-data");
  await expect(page).toHaveURL("/account");
});

test.describe("Changing the password", () => {
  // The account is shared by the worker's tests: give it back its password.
  test.afterEach(async ({ admin, account }) => {
    await admin.auth.admin.updateUserById(account.id, { password: account.password });
  });

  test("sets a new password that signs in", async ({ page, account }) => {
    await signInFirst(page, account);
    await page.goto("/account");

    const change = page.getByRole("button", { name: "Change password", exact: true });
    const form = page.getByRole("form", { name: "Change password" });
    const newPassword = `phase-e2e-new-${crypto.randomUUID()}`;

    await change.click();
    const current = form.getByRole("textbox", { name: "Current password", exact: true });
    await current.fill("not-the-password");
    await form.getByRole("textbox", { name: "New password", exact: true }).fill(newPassword);
    await form.getByRole("textbox", { name: "Confirm new password", exact: true }).fill(newPassword);
    await form.getByRole("button", { name: "Save new password" }).click();
    await expect(form.getByText("That isn’t your current password.")).toBeVisible();

    await current.fill(account.password);
    await form.getByRole("textbox", { name: "Confirm new password", exact: true }).fill("something else");
    await form.getByRole("button", { name: "Save new password" }).click();
    await expect(form.getByText("The passwords don’t match.")).toBeVisible();

    await form.getByRole("textbox", { name: "Confirm new password", exact: true }).fill(newPassword);
    await form.getByRole("button", { name: "Save new password" }).click();
    await expect(toast(page, "Your password was changed.")).toBeVisible();
    await expect(form).toBeHidden();
    await expect(change).toBeFocused();

    // Auth now takes the new password, and not the old one.
    const { url, publishableKey } = localSupabase();
    const auth = createClient(url, publishableKey, { auth: { persistSession: false, autoRefreshToken: false } }).auth;
    expect((await auth.signInWithPassword({ email: account.email, password: newPassword })).error).toBeNull();
    expect((await auth.signInWithPassword({ email: account.email, password: account.password })).error).not.toBeNull();
  });
});

test.describe("Saved people", () => {
  test("adds a person, and your own details, from the account page", async ({ page, db, account }) => {
    await signInFirst(page, account);
    await page.goto("/account");
    const readings = new SignedInReadings(page);

    await expect(page.getByText("Your birth details aren’t saved yet.", { exact: false })).toBeVisible();
    await page.getByRole("button", { name: "Add a person", exact: true }).click();
    let dialog = page.getByRole("dialog", { name: "Add a person" });
    await dialog.getByRole("textbox", { name: /^Name/ }).fill("Bea");
    await readings.fillBirthDetails("1985-03-02", "09:15");
    await dialog.getByRole("button", { name: "Save details", exact: true }).click();
    await expect(dialog).toBeHidden();
    // 12-hour times in English, as everywhere else.
    await expect(page.getByText("Born: March 2, 1985 · 9:15 AM · Paris", { exact: false })).toBeVisible();

    await page.getByRole("button", { name: "Add your details", exact: true }).click();
    dialog = page.getByRole("dialog", { name: "Add your birth details" });
    await dialog.getByRole("textbox", { name: /^Name/ }).fill("Ada");
    await readings.fillBirthDetails("1990-06-15");
    await dialog.getByRole("button", { name: "Save details", exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByText("Ada (you)", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add your details", exact: true })).toHaveCount(0);

    expect(await db.profiles()).toEqual([
      expect.objectContaining({
        name: "Ada",
        is_self: true,
        birth_date: "1990-06-15",
        birth_time: "14:30:00",
        ...PARIS,
      }),
      expect.objectContaining({ name: "Bea", is_self: false, birth_date: "1985-03-02", birth_time: "09:15:00" }),
    ]);
  });

  test("a taken name keeps the add dialog open, and its close button leaves without saving", async ({
    page,
    db,
    account,
  }) => {
    await db.addProfile({ name: "Bea", birth_date: "1985-03-02" });
    await signInFirst(page, account);
    await page.goto("/account");

    const add = page.getByRole("button", { name: "Add a person", exact: true });
    await add.click();
    const dialog = page.getByRole("dialog", { name: "Add a person" });
    await dialog.getByRole("textbox", { name: /^Name/ }).fill("Bea");
    await new SignedInReadings(page).fillBirthDetails("1970-01-01");
    await dialog.getByRole("button", { name: "Save details", exact: true }).click();
    await expect(dialog.getByText("You already saved someone with that name.")).toBeVisible();

    await dialog.getByRole("button", { name: "Close", exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(add).toBeFocused();
    expect(await db.profiles()).toEqual([expect.objectContaining({ name: "Bea", birth_date: "1985-03-02" })]);
  });

  test("an empty name says so under the field, in the page's language", async ({ page, db, account }) => {
    await signInFirst(page, account);
    // Private pages have no /es address: the language comes from the last page visited.
    await page.goto("/es");
    await page.goto("/account");
    await page.getByRole("button", { name: "Añadir tus datos", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Añade tus datos de nacimiento" });
    await new ReadingsPage(page, "es").fillBirthDetails("1990-06-15");
    await dialog.getByRole("button", { name: "Guardar datos", exact: true }).click();

    // The app's own error, not the browser's bubble (#378).
    const name = dialog.getByRole("textbox", { name: /^Nombre/ });
    await expect(dialog.getByRole("alert")).toHaveText("Añade un nombre para guardar estos datos.");
    await expect(name).toBeFocused();
    await name.fill("Ada");
    await expect(dialog.getByRole("alert")).toHaveCount(0);
    await dialog.getByRole("button", { name: "Guardar datos", exact: true }).click();
    await expect(dialog).toBeHidden();
    expect(await db.profiles()).toEqual([expect.objectContaining({ name: "Ada", is_self: true })]);
  });

  test("opens a saved person's transits and birth chart", async ({ page, db, account }) => {
    await db.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15" });
    await db.addProfile({ name: "Bea", birth_date: "1985-03-02" });
    await signInFirst(page, account);
    await page.goto("/account");
    const readings = new SignedInReadings(page);

    await page.getByRole("link", { name: "Bea’s transits", exact: true }).click();
    await expect(page).toHaveURL("/transits");
    await expect(readings.person).toHaveText(/Bea$/);

    await page.goto("/account");
    await page.getByRole("link", { name: "Bea’s birth chart", exact: true }).click();
    await expect(page).toHaveURL("/chart");
    await expect(readings.person).toHaveText(/Bea$/);
    // Opening a reading saves nothing.
    expect(await db.profiles()).toHaveLength(2);
    expect(await db.readings()).toEqual([]);
  });

  test("an edit's buttons stay in view on a phone", async ({ page, db, account }) => {
    await page.setViewportSize({ width: 390, height: 664 });
    await db.addProfile({ name: "Bea", birth_date: "1985-03-02" });
    await signInFirst(page, account);
    await page.goto("/account");

    await page.getByRole("button", { name: "Edit Bea", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Edit Bea’s details" });
    await expect(dialog.getByRole("button", { name: "Save changes", exact: true })).toBeInViewport();
    await expect(dialog.getByRole("button", { name: "Cancel", exact: true })).toBeInViewport();
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(dialog).toBeHidden();
    expect(await db.profiles()).toEqual([expect.objectContaining({ name: "Bea", birth_date: "1985-03-02" })]);
  });
});

test("adding your own details keeps focus in their section", async ({ page, db, account }) => {
  await signInFirst(page, account);
  await page.goto("/account");

  await page.getByRole("button", { name: "Add your details", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Add your birth details" });
  await dialog.getByRole("textbox", { name: /^Name/ }).fill("Ada");
  await new SignedInReadings(page).fillBirthDetails("1990-06-15");
  await dialog.getByRole("button", { name: "Save details", exact: true }).click();
  await expect(dialog).toBeHidden();
  // The button that opened the dialog is gone with the new row.
  await expect(page.getByRole("heading", { name: "You", exact: true })).toBeFocused();
  await expect(page.getByText("Ada (you)", { exact: true })).toBeVisible();
  expect(await db.profiles()).toEqual([expect.objectContaining({ name: "Ada", is_self: true })]);
});
