import { expect, type Page } from "@playwright/test";
import type { Language } from "@/lib/language";
import { startHereCopy } from "@/lib/start-here-copy";
import { placeQuery } from "../fixtures/providers";

const formLabels = {
  en: {
    date: "Birth date",
    time: "Birth time (optional)",
    place: "Birth place",
    option: "Paris Île-de-France, France",
    transits: "Show my transits",
    chart: "Show my birth chart",
    solarReturn: "Show my solar return",
    changeDetails: "Change details",
    year: "Year",
    returnPlace: "Place of the solar return",
    showReturn: /^Show (my )?solar return$/,
    dontSave: "Don’t save",
  },
  es: {
    date: "Fecha de nacimiento",
    time: "Hora de nacimiento (opcional)",
    place: "Lugar de nacimiento",
    option: "París Isla de Francia, Francia",
    transits: "Mostrar mis tránsitos",
    chart: "Mostrar mi carta natal",
    solarReturn: "Mostrar mi revolución solar",
    changeDetails: "Cambiar datos",
    year: "Año",
    returnPlace: "Lugar de la revolución solar",
    showReturn: /^Mostrar (mi )?revolución solar$/,
    dontSave: "No guardar",
  },
} as const;

export class ReadingsPage {
  constructor(
    private readonly page: Page,
    private readonly language: Language
  ) {}

  get birthDate() {
    return this.page.getByRole("textbox", { name: formLabels[this.language].date, exact: true });
  }

  get birthTime() {
    return this.page.getByLabel(formLabels[this.language].time, { exact: true });
  }

  get place() {
    return this.page.getByRole("combobox", { name: formLabels[this.language].place, exact: true });
  }

  get placeOption() {
    return this.page.getByRole("option", { name: formLabels[this.language].option, exact: true });
  }

  /** Types the stubbed place query, which searches once typing pauses, leaving the list open. */
  async searchPlace() {
    await this.place.fill(placeQuery);
  }

  /** Waits until React has hydrated the form, so typed values aren't reset by hydration. */
  async waitForHydration() {
    await this.page.waitForFunction(() => {
      // The second synastry person's form prefixes its ids.
      const input = document.querySelector('input[id$="birthDate"]');
      return Boolean(input && Object.keys(input).some((key) => key.startsWith("__reactProps")));
    });
  }

  /** Fills the form; an empty `time` leaves the birth time out. */
  async fillBirthDetails(date = "1990-06-15", time = "14:30") {
    await this.waitForHydration();
    await this.birthDate.fill(date);
    if (time) await this.birthTime.fill(time);
    await this.searchPlace();
    await this.placeOption.click();
  }

  /** Opens "N more transits", when the reading has more than its main themes; returns whether it did. */
  async showAllTransits() {
    const more = this.page.locator("summary").filter({ hasText: /\d+ (more transits?|tránsitos? más)$/ });
    if ((await more.count()) === 0) return false;
    await more.click();
    return true;
  }

  async submit(view: "transits" | "chart" | "solarReturn") {
    await this.page.getByRole("button", { name: formLabels[this.language][view], exact: true }).click();
  }

  /** The heading of the plain-language opening of the birth chart and the solar return. */
  get startHere() {
    return this.page.getByRole("heading", { name: startHereCopy[this.language].title, exact: true });
  }

  /** Opens "Go deeper", where the planets, houses and aspects are, on the birth chart or the solar return. */
  async openGoDeeper() {
    // The birth chart and the solar return can both be mounted, one of them hidden.
    const fold = this.page.getByTestId("go-deeper").filter({ visible: true });
    if ((await fold.getAttribute("open")) === null) await fold.locator("summary").first().click();
    await expect(fold).toHaveAttribute("open", "");
  }

  /**
   * From solar return results: Change details, then another year and/or place (null: the birthplace), and
   * cast it again. The year and place are on the same form as the birth details.
   */
  async changeReturn({ year, place }: { year?: string; place?: string | null }) {
    const labels = formLabels[this.language];
    await this.page.getByRole("button", { name: labels.changeDetails, exact: true }).click();
    // Signed in, an unsaved return asks to be saved first; these changes replace it.
    const yearField = this.page.getByLabel(labels.year, { exact: true });
    const dontSave = this.page.getByRole("button", { name: labels.dontSave, exact: true });
    await expect(yearField.or(dontSave)).toBeVisible();
    if (await dontSave.isVisible()) await dontSave.click();
    if (year) await yearField.selectOption(year);
    const returnPlace = this.page.getByRole("combobox", { name: labels.returnPlace });
    if (place === null) await returnPlace.fill("");
    else if (place) {
      await returnPlace.fill(place);
      // The place search's suggestions (the year list has options too).
      await this.page.getByRole("listbox").getByRole("option").first().click();
    }
    await this.page.getByRole("button", { name: labels.showReturn }).click();
  }
}
