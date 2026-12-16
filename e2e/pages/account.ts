import { expect, type Page } from "@playwright/test";
import { placeQuery } from "../fixtures/providers";

/** English labels of the signed-in controls (lib/auth-copy.ts, lib/profiles-copy.ts, lib/journal-copy.ts). */
export const labels = {
  account: "Account",
  signIn: "Sign in",
  signOut: "Sign out",
  whoseResults: "Whose results",
  changeDetails: "Change details",
  someoneElse: "Someone else…",
  you: "You",
  keep: "Keep these birth details for next time",
  changesUpdateMine: "Changes here update your saved details.",
  changesUpdate: (name: string) => `Changes here update ${name}’s saved details.`,
  detailsSaved: "Details saved.",
  saveReading: "Save reading",
  readingSaved: "Reading saved.",
  leaveChart: "Save these birth details first?",
  leaveSolarReturn: "Save this solar return first?",
  cancel: "Cancel",
  dontSave: "Don’t save",
  saveDetails: "Save details",
} as const;

/** The sign-in window and account menu in the header. */
export class AccountMenu {
  constructor(private readonly page: Page) {}

  get signInButton() {
    // The only "Sign in" button until the sign-in window opens.
    return this.page.getByRole("button", { name: labels.signIn, exact: true });
  }

  get menuButton() {
    return this.page.getByRole("button", { name: labels.account, exact: true });
  }

  /** The header's menu button, shown on phones (where the account links are in that menu, #332). */
  get phoneMenuButton() {
    return this.page.getByRole("button", { name: "Menu", exact: true });
  }

  /** Signs in with email and password from the page that's open; waits until the header shows Account (on a phone,
   * until Sign in goes away, since the account links are in the menu there). */
  async signIn({ email, password }: { email: string; password: string }) {
    await this.signInButton.click();
    const dialog = this.page.getByRole("dialog");
    await dialog.getByRole("textbox", { name: "Email address" }).fill(email);
    await dialog.getByPlaceholder("Password", { exact: true }).fill(password);
    await dialog.locator("form").getByRole("button", { name: labels.signIn, exact: true }).click();
    await expect(dialog).toBeHidden();
    await expect(this.signInButton).toBeHidden();
    if ((this.page.viewportSize()?.width ?? Infinity) >= 640) await expect(this.menuButton).toBeVisible();
  }

  /** Opens the account menu and chooses an item: a link (My journal, Your account) or Sign out. */
  async choose(item: "My journal" | "Your account" | "Sign out") {
    await this.menuButton.click();
    // The menu, not the account page, which has its own Sign out.
    const menuId = await this.menuButton.getAttribute("aria-controls");
    const menu = this.page.locator(`[id="${menuId}"]`);
    const role = item === "Sign out" ? "button" : "link";
    await menu.getByRole(role, { name: item, exact: true }).click();
  }
}

/** The readings form and results header for a signed-in reader (English). */
export class SignedInReadings {
  constructor(private readonly page: Page) {}

  get birthDate() {
    return this.page.getByRole("textbox", { name: "Birth date", exact: true });
  }

  get birthTime() {
    return this.page.getByLabel("Birth time (optional)", { exact: true });
  }

  get name() {
    return this.page.getByRole("textbox", { name: /^Name/ });
  }

  /** The results bar's person menu button, named "Whose results: <person shown>". */
  get person() {
    return this.page.getByRole("button", { name: new RegExp(`^${labels.whoseResults}: `) });
  }

  /** The open person menu's list of people. */
  get personMenu() {
    return this.page.getByRole("list", { name: labels.whoseResults, exact: true });
  }

  get changeDetails() {
    return this.page.getByRole("button", { name: labels.changeDetails, exact: true });
  }

  /** The form's first field (#329): whose chart it is, the reader, a saved person or someone else. */
  get formPerson() {
    return this.page.getByRole("combobox", { name: "Whose chart?", exact: true });
  }

  /** Who the form's picker shows, by its label. */
  get formPersonChosen() {
    return this.formPerson.locator("option:checked");
  }

  /** New details for someone not saved. */
  async chooseSomeoneElse() {
    await this.formPerson.selectOption({ label: labels.someoneElse });
  }

  /** The birth details summary in the results bar, e.g. "June 15, 1990 · 2:30 PM · Paris…". */
  get resultsDetails() {
    return this.page.getByRole("main").locator("time").first();
  }

  /** Whose results the person menu shows. */
  async shownPerson() {
    const text = await this.person.textContent();
    return text?.replace(`${labels.whoseResults}: `, "");
  }

  /** Waits until React has hydrated the form, so typed values aren't reset by hydration. */
  async waitForHydration() {
    await this.page.waitForFunction(() => {
      const input = document.getElementById("birthDate");
      return Boolean(input && Object.keys(input).some((key) => key.startsWith("__reactProps")));
    });
  }

  async fillBirthDetails(date: string, time = "14:30") {
    await this.waitForHydration();
    await this.birthDate.fill(date);
    await this.birthTime.fill(time);
    await this.page.getByRole("combobox", { name: "Birth place", exact: true }).fill(placeQuery);
    await this.page.getByRole("option", { name: "Paris Île-de-France, France", exact: true }).click();
  }

  /** Submits the form; the label says "my" only for the reader's own details. */
  async submit(view: "transits" | "chart") {
    const name = view === "transits" ? /^Show (my )?transits$/ : /^Show (my )?birth chart$/;
    await this.page.getByRole("button", { name }).click();
  }

  /** Opens the results bar's person menu and chooses someone, which switches at once. */
  async switchTo(label: string) {
    await this.person.click();
    await this.personMenu.getByRole("button", { name: label, exact: true }).click();
  }

  leaveDialog(view: "chart" | "solar-return") {
    const names = {
      chart: labels.leaveChart,
      "solar-return": labels.leaveSolarReturn,
    };
    return this.page.getByRole("dialog", { name: names[view] });
  }
}

/** A date (YYYY-MM-DD) as the results bar shows it in en-US. */
export function longDate(isoDate: string) {
  const [year, month, day] = isoDate.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}
