import { expect, test } from "./fixtures";
import { AccountMenu } from "../pages/account";
import { ReadingsPage } from "../pages/readings";
import { toast } from "../pages/toast";

test.beforeEach(async ({ page, account }) => {
  await page.goto("/");
  await new AccountMenu(page).signIn(account);
});

test("a saved solar return shows the year at a glance in the journal", async ({ page, db }) => {
  // 15 June 1990 at 14:30 in Paris: the 2025 return at the birthplace has Pisces rising.
  await db.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15" });
  await page.goto("/solar-return");
  await new ReadingsPage(page, "en").changeReturn({ year: "2025" });
  await expect(page.getByText(/June 1[45], 2025/)).toBeVisible();
  await page.getByRole("button", { name: "Save solar return", exact: true }).click();
  await expect(toast(page, "Solar return saved.")).toBeVisible();

  const [saved] = await db.readings();
  expect(await db.readingSnapshot(saved.id)).toMatchObject({ kind: "solar-return", year: 2025 });
  await page.goto(`/journal/${saved.id}`);

  const panel = page.getByRole("region", { name: "The year at a glance", exact: true });
  await expect(panel.getByRole("heading", { name: "Pisces rising this year" })).toBeVisible();
  await expect(panel).toContainText("Jupiter, ruler of Pisces rising, in Cancer in the year’s 4th house");
  await expect(panel.getByRole("heading", { name: "The year’s elements and modalities" })).toBeVisible();
  // The planets are behind "Go deeper" on a saved return too.
  await new ReadingsPage(page, "en").openGoDeeper();
  await expect(page.getByText(/^This year’s Sun in Gemini in the 4th house: /)).toBeVisible();
});
