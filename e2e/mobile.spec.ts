import { expect, test } from "./fixtures/providers";
import { ReadingsPage } from "./pages/readings";

// iPhone 16 Pro Max (#120). Chromium can't draw iOS Safari's inputs, so this checks the rules that
// override them and that the fields line up.
test.describe("large phone", () => {
  test.use({ viewport: { width: 440, height: 956 }, isMobile: true, hasTouch: true });

  test("the birth form's fields line up on a large phone", async ({ page }) => {
    await page.goto("/transits");
    const date = page.locator("#birthDate");
    const time = page.locator("#birthTime");
    await expect(date).toBeVisible();

    for (const field of [date, time]) await expect(field).toHaveCSS("appearance", "none");
    const [dateBox, timeBox, placeBox] = await Promise.all(
      [date, time, page.locator("#birthPlace")].map(async (field) => (await field.boundingBox())!)
    );
    expect(timeBox.width).toBe(dateBox.width);
    expect(timeBox.height).toBe(dateBox.height);
    expect(placeBox.height).toBe(dateBox.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(440);
  });
});

test.describe("small phone", () => {
  test.use({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });

  test("a long name in synastry wraps instead of widening the page", async ({ page }) => {
    const readings = new ReadingsPage(page, "en");
    await page.goto("/synastry");
    await readings.waitForHydration();
    for (const name of ["Ana", "Maximiliana".repeat(7)]) {
      await page.getByLabel("Name (optional)").fill(name);
      await readings.fillBirthDetails();
      await page.getByRole("button", { name: "Use these details", exact: true }).click();
    }
    await expect(page.getByRole("heading", { level: 2, name: /^Ana and/ })).toBeFocused();
    await expect(page.getByRole("region", { name: "Key contacts" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375);
  });

  test("the header nav fades its right edge until it's scrolled to the end", async ({ page }) => {
    await page.goto("/transits");
    const nav = page.getByRole("navigation", { name: "Main" });
    const fade = () => nav.evaluate((el) => getComputedStyle(el).getPropertyValue("--nav-fade"));
    await expect.poll(fade).not.toBe("0px");
    await nav.evaluate((el) => el.scrollTo({ left: el.scrollWidth, behavior: "instant" }));
    await expect.poll(fade).toBe("0px");
    await expect(nav.getByRole("link", { name: "Synastry" })).toBeInViewport({ ratio: 1 });
  });
});
