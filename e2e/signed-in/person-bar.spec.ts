import { expect, expectUnchanged, test } from "./fixtures";
import { AccountMenu, labels, longDate, SignedInReadings } from "../pages/account";

test.beforeEach(async ({ page, account }) => {
  await page.goto("/");
  await new AccountMenu(page).signIn(account);
});

test("switches person from the menu, and Change details opens the person shown", async ({ page, db }) => {
  await db.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15" });
  const bea = await db.addProfile({ name: "Bea", birth_date: "1985-03-02", birth_time: "08:05" });
  const before = await db.profiles();
  const readings = new SignedInReadings(page);

  await page.goto("/chart");
  await expect.poll(() => readings.shownPerson()).toBe("Ada (you)");
  await expect(page.getByRole("heading", { level: 1, name: "Your birth chart" })).toBeVisible();

  // The arrow keys only move through the people (WCAG 3.2.2); Escape closes the menu without switching.
  await readings.person.focus();
  await page.keyboard.press("ArrowDown");
  const ada = readings.personMenu.getByRole("button", { name: "Ada (you)", exact: true });
  await expect(ada).toBeFocused();
  await expect(ada).toHaveAttribute("aria-current", "true");
  await page.keyboard.press("ArrowDown");
  await expect(readings.personMenu.getByRole("button", { name: "Bea", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(readings.personMenu).toBeHidden();
  await expect(readings.person).toBeFocused();
  await expect(readings.resultsDetails).toHaveText(longDate("1990-06-15"));

  // Choosing someone switches at once.
  await readings.switchTo("Bea");
  await expect(readings.resultsDetails).toHaveText(longDate("1985-03-02"));
  await expect.poll(() => readings.shownPerson()).toBe("Bea");
  await expect(page.getByRole("heading", { level: 1, name: "Birth chart" })).toBeVisible();

  // The results are shared with Transits, still Bea's.
  await page.getByRole("navigation").getByRole("link", { name: "Transits", exact: true }).click();
  await expect(page).toHaveURL("/transits");
  await expect(page.getByRole("heading", { level: 1, name: /^Transits for / })).toBeVisible();
  await expect.poll(() => readings.shownPerson()).toBe("Bea");
  // The heading comes with the chart; wait for today's transits, which are what leaving would lose.
  await expect(page.getByRole("button", { name: labels.saveReading, exact: true })).toBeVisible();

  await readings.changeDetails.click();
  // Today's transits for Bea aren't saved: leaving the results asks first.
  await readings.leaveDialog("transits").getByRole("button", { name: labels.dontSave }).click();
  await expect(readings.formPerson).toHaveValue(bea);
  await expect(readings.birthDate).toHaveValue("1985-03-02");
  await expect(readings.birthTime).toHaveValue("08:05");

  // Back on the form; switching changes nothing that's saved.
  await expectUnchanged(() => db.profiles(), before);
  await expectUnchanged(() => db.readings(), []);
});

test("Back after someone new returns to the form, then to the reader's own chart", async ({ page, db }) => {
  await db.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15" });
  const readings = new SignedInReadings(page);

  await page.goto("/chart");
  await expect(readings.resultsDetails).toHaveText(longDate("1990-06-15"));
  await readings.switchTo(labels.someoneElse);
  await expect(readings.birthDate).toHaveValue("");

  // Cancel goes back to Ada's chart, unchanged.
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(readings.resultsDetails).toHaveText(longDate("1990-06-15"));
  await expect.poll(() => readings.shownPerson()).toBe("Ada (you)");

  await readings.switchTo(labels.someoneElse);
  await readings.fillBirthDetails("1985-03-02");
  await readings.submit("chart");
  await expect(readings.resultsDetails).toHaveText(longDate("1985-03-02"));

  // Back: the form with the new person's details, then Ada's chart, not a mix of the two.
  await page.goBack();
  await expect(readings.birthDate).toHaveValue("1985-03-02");
  await expect(readings.formPerson).toHaveValue("new");
  await page.goBack();
  await expect(readings.resultsDetails).toHaveText(longDate("1990-06-15"));
  await expect.poll(() => readings.shownPerson()).toBe("Ada (you)");
  await expect(page.getByRole("heading", { level: 1, name: "Your birth chart" })).toBeVisible();

  // Forward: the new person again.
  await page.goForward();
  await page.goForward();
  await expect(readings.resultsDetails).toHaveText(longDate("1985-03-02"));
  await expect(page.getByRole("heading", { level: 1, name: "Birth chart" })).toBeVisible();

  // Leaving without saving them: Back doesn't bring them back, and opens the reader's own chart.
  await page.getByRole("contentinfo").getByRole("link", { name: "Glossary", exact: true }).click();
  await readings.leaveDialog("chart").getByRole("button", { name: labels.dontSave }).click();
  await expect(page).toHaveURL("/glossary");
  await page.goBack();
  await expect(readings.resultsDetails).toHaveText(longDate("1990-06-15"));
});

test("Someone else… in the person bar goes back to an empty form", async ({ page, db }) => {
  await db.addProfile({ name: "Ada", is_self: true, birth_date: "1990-06-15" });
  const readings = new SignedInReadings(page);

  await page.goto("/chart");
  await expect.poll(() => readings.shownPerson()).toBe("Ada (you)");
  await readings.switchTo(labels.someoneElse);

  await expect(page.getByRole("heading", { level: 1, name: "Birth chart" })).toBeVisible();
  await expect(readings.formPerson).toHaveValue("new");
  await expect(readings.birthDate).toHaveValue("");
  await expect(readings.person).toBeHidden();
  await expectUnchanged(() => db.profiles().then((rows) => rows.length), 1);
});
