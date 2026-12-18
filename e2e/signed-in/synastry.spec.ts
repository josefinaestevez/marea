import { expect, PARIS, test } from "./fixtures";
import { AccountMenu } from "../pages/account";
import { ReadingsPage } from "../pages/readings";
import { toast } from "../pages/toast";

test.beforeEach(async ({ page, account }) => {
  await page.goto("/");
  await new AccountMenu(page).signIn(account);
});

test("saves a comparison of two saved people, then opens and deletes it in the journal", async ({ page, db }) => {
  const ada = await db.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15" });
  const leo = await db.addProfile({ name: "Leo", is_self: false, birth_date: "1985-01-02", birth_time: null });

  await page.goto("/synastry");
  // Both dropdowns show at once (#282): Ada (the reader) first, and someone else second.
  const first = page.getByRole("region", { name: "First person" });
  const second = page.getByRole("region", { name: "Second person" });
  await expect(first.getByRole("combobox", { name: "Whose chart?" })).toHaveValue(ada);
  await expect(second.getByRole("combobox", { name: "Whose chart?" })).toHaveValue(leo);
  await page.getByRole("button", { name: "Compare", exact: true }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Ada and Leo" })).toBeVisible();

  await page.getByRole("button", { name: "Save comparison", exact: true }).click();
  await expect(toast(page, "Comparison saved.")).toBeVisible();

  const [saved] = await db.readings();
  expect(await db.readings()).toEqual([expect.objectContaining({ profile_id: null })]);
  const snapshot = await db.readingSnapshot(saved.id);
  expect(snapshot).toMatchObject({
    kind: "synastry",
    names: ["Ada", "Leo"],
  });
  expect(snapshot).not.toHaveProperty("summary");
  for (const key of ["birthDate", "birthPlace", "birthTime", "lat", "lon"]) expect(snapshot).not.toHaveProperty(key);
  expect(JSON.stringify(snapshot)).not.toContain(PARIS.birth_place);

  // Saving the same comparison again replaces the row; swapping the two is another comparison.
  await page.getByRole("button", { name: "Swap inside and outside" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Leo and Ada" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save comparison", exact: true })).toBeVisible();
  expect(await db.readings()).toHaveLength(1);
  // Back to the saved order: it shows as saved.
  await page.getByRole("button", { name: "Swap inside and outside" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Ada and Leo" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save comparison", exact: true })).toBeHidden();
  expect(await db.readings()).toHaveLength(1);

  await new AccountMenu(page).choose("My journal");
  const entry = page.getByRole("link", { name: /^Synastry · Ada and Leo · / });
  await expect(entry).toHaveCount(1);
  await entry.click();

  await expect(page).toHaveURL(`/journal/${saved.id}`);
  await expect(page.getByRole("heading", { level: 2, name: "Synastry: Ada and Leo" })).toBeVisible();
  await expect(page.getByRole("img", { name: /Two-chart wheel: Ada’s chart inside, Leo’s/ })).toBeVisible();
  await new ReadingsPage(page, "en").openGoDeeper();
  // The themes are behind one toggle, as All aspects (#351).
  await page
    .getByRole("region", { name: "How the two charts meet" })
    .getByText(/^All \d+ aspects, by theme$/)
    .click();
  await expect(page.getByRole("heading", { level: 4, name: "Attraction", exact: true })).toBeVisible();
  // Key contacts are ranked from the saved aspects, so a saved comparison shows them too.
  await expect(page.getByRole("region", { name: "Key contacts" }).getByRole("listitem").first()).toContainText(
    /^Ada’s \w+ .+ Leo’s \w+/
  );
  // A saved comparison isn't cast again.
  await expect(page.getByRole("button", { name: "Swap inside and outside" })).toBeHidden();

  await page.getByRole("button", { name: "Delete reading", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Delete this reading?" })
    .getByRole("button", { name: "Delete reading", exact: true })
    .click();
  await expect(page).toHaveURL("/journal");
  expect(await db.readings()).toEqual([]);
});

test("saving a comparison adds the person typed in to the saved people", async ({ page, db }) => {
  await db.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15" });

  await page.goto("/synastry");
  // Ada (the reader) first, then someone typed in, compared from their form.
  const second = page.getByRole("region", { name: "Second person" });
  const readings = new ReadingsPage(page, "en");
  await expect(second.getByRole("combobox", { name: "Whose chart?" })).toHaveValue("new");
  await page.getByLabel("Name (optional)").fill("Sam");
  await readings.fillBirthDetails("1985-01-02", "");
  await second.getByRole("button", { name: "Compare", exact: true }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Ada and Sam" })).toBeVisible();

  await page.getByRole("button", { name: "Save comparison", exact: true }).click();
  await expect(toast(page, "Comparison saved.")).toBeVisible();
  await expect(toast(page, "Sam was added to your saved people, so you can pick them next time.")).toBeVisible();

  // Sam is saved with the details typed in; Ada isn't saved twice.
  await expect.poll(async () => (await db.profiles()).map((p) => p.name).sort()).toEqual(["Ada", "Sam"]);
  const sam = (await db.profiles()).find((p) => p.name === "Sam");
  expect(sam).toMatchObject({ is_self: false, birth_date: "1985-01-02", birth_time: null });
  const [saved] = await db.readings();
  // Ada, the first person, is the reader: the journal words it for her.
  expect(await db.readingSnapshot(saved.id)).toMatchObject({ names: ["Ada", "Sam"], forSelf: true });

  // Saving the same comparison again (back in the saved order after a swap) adds no one.
  await page.getByRole("button", { name: "Swap inside and outside" }).click();
  await page.getByRole("button", { name: "Swap inside and outside" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Ada and Sam" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Save comparison", exact: true })).toBeHidden();
  expect(await db.profiles()).toHaveLength(2);

  // Next time, Sam can be picked, and is picked second.
  await page.goto("/synastry");
  const next = page.getByRole("region", { name: "Second person" }).getByRole("combobox", { name: "Whose chart?" });
  await expect(next.getByRole("option", { name: "Sam" })).toBeAttached();
});

test("saving a comparison leaves out someone typed in without a name", async ({ page, db }) => {
  await db.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15" });

  await page.goto("/synastry");
  await new ReadingsPage(page, "en").fillBirthDetails("1985-01-02", "");
  await page
    .getByRole("region", { name: "Second person" })
    .getByRole("button", { name: "Compare", exact: true })
    .click();
  await expect(page.getByRole("heading", { level: 2, name: "Ada and Person 2" })).toBeVisible();

  await page.getByRole("button", { name: "Save comparison", exact: true }).click();
  await expect(toast(page, "Comparison saved.")).toBeVisible();
  expect(await db.readings()).toHaveLength(1);
  // No "Person 2" among the saved people, and nothing said about adding anyone.
  expect((await db.profiles()).map((p) => p.name)).toEqual(["Ada"]);
  await expect(toast(page, /added to your saved people/)).toBeHidden();
});

test("the reader's own details saved without a name are You, never a name in the reading (#317)", async ({
  page,
  db,
}) => {
  const me = await db.addProfile({ name: "Me", is_self: true, birth_date: "1990-06-15" });
  await db.addProfile({ name: "Leo", is_self: false, birth_date: "1985-01-02", birth_time: null });

  await page.goto("/synastry");
  const first = page.getByRole("region", { name: "First person" });
  const whose = first.getByRole("combobox", { name: "Whose chart?" });
  await expect(whose).toHaveValue(me);
  await expect(whose.locator("option:checked")).toHaveText("You");

  // Left empty, the reading calls them Person 1, as anyone compared without a name, and nothing is saved.
  const yourName = first.getByRole("textbox", { name: /^Your name/ });
  await expect(yourName).toHaveValue("");
  await page.getByRole("button", { name: "Compare", exact: true }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Person 1 and Leo" })).toBeVisible();
  await expect(page.getByText(/\bMe’s\b/)).toHaveCount(0);
  expect((await db.profiles()).find((p) => p.id === me)).toMatchObject({ name: "Me" });

  // Named here, the reading uses the name, and it's saved to the reader's details so it's asked once.
  await page.getByRole("button", { name: "Change details", exact: true }).click();
  await page.getByRole("button", { name: "Change Person 1" }).click();
  await first.getByRole("textbox", { name: /^Your name/ }).fill("Ada");
  await page.getByRole("button", { name: "Compare", exact: true }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Ada and Leo" })).toBeVisible();
  await new ReadingsPage(page, "en").openGoDeeper();
  await expect(page.getByRole("region", { name: "Key contacts" }).getByRole("listitem").first()).toContainText(
    /^Ada’s \w+ .+ Leo’s \w+/
  );
  await expect.poll(async () => (await db.profiles()).find((p) => p.id === me)?.name).toBe("Ada");
  await page.getByRole("button", { name: "Change details", exact: true }).click();
  await page.getByRole("button", { name: "Change Ada" }).click();
  await expect(whose.locator("option:checked")).toHaveText("Ada (you)");
  await expect(first.getByRole("textbox", { name: /^Your name/ })).toHaveCount(0);
});
