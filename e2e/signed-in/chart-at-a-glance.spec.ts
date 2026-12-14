import { expect, test } from "./fixtures";
import { AccountMenu } from "../pages/account";

test.beforeEach(async ({ page, account }) => {
  await page.goto("/");
  await new AccountMenu(page).signIn(account);
});

test("shows At a glance for a saved person's birth chart, from their saved details", async ({ page, db }) => {
  await db.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15", birth_time: "14:30" });
  expect(await db.profiles()).toEqual([
    expect.objectContaining({ name: "Ada", birth_date: "1990-06-15", birth_time: "14:30:00" }),
  ]);

  await page.goto("/chart");
  const panel = page.getByRole("region", { name: "At a glance", exact: true });
  await expect(panel).toContainText("Venus, ruler of Libra rising, in Taurus in the 8th house.");
  await expect(panel).toContainText("Stellium in the 4th house: Saturn, Uranus and Neptune.");
  await expect(panel).toContainText("8 of 10 planets on the western side (houses 4 to 9).");
});
