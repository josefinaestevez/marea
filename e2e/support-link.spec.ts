import { expect, test } from "@playwright/test";
import { APP_NAME } from "@/lib/brand";

for (const { locale, name } of [
  { locale: "en-US", name: `Support ${APP_NAME}` },
  { locale: "es-AR", name: `Apoya ${APP_NAME}` },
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
