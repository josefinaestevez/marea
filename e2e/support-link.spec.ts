import { expect, test } from "@playwright/test";

for (const { locale, name } of [
  { locale: "en-US", name: "Support Marea" },
  { locale: "es-AR", name: "Apoya Marea" },
]) {
  test.describe(`Tip jar (${locale})`, () => {
    test.use({ locale });

    test("the footer links to it in a new tab", async ({ page }) => {
      await page.goto("/");
      const link = page.getByRole("contentinfo").getByRole("link", { name });
      await expect(link).toHaveAttribute("href", "https://ko-fi.com/e2e-dummy");
      await expect(link).toHaveAttribute("target", "_blank");
      await expect(link).toHaveAttribute("rel", "noopener");
    });
  });
}
