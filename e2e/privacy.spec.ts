import { localizedHref } from "@/lib/localized-href";
import { privacyCopy } from "@/lib/privacy-copy";
import { MAKER_NAME } from "@/lib/brand";
import { expect, test } from "./fixtures/providers";

for (const { language, locale } of [
  { language: "en", locale: "en-US" },
  { language: "es", locale: "es-AR" },
] as const) {
  const copy = privacyCopy[language];

  test.describe(`Privacy page (${language})`, () => {
    test.use({ locale });

    test("is linked from the footer", async ({ page }) => {
      await page.goto("/");
      const link = page.getByRole("contentinfo").getByRole("link", { name: copy.title, exact: true });
      await expect(link).toHaveAttribute("href", localizedHref("/privacy", language));
      await link.click();
      await expect(page).toHaveURL(localizedHref("/privacy", language));
      await expect(page.getByRole("heading", { level: 1, name: copy.title, exact: true })).toBeVisible();
    });

    // Without JavaScript, as a crawler that doesn't run it reads the page.
    test.describe(() => {
      test.use({ javaScriptEnabled: false });

      test("names who looks after the data and how to reach them, without JavaScript", async ({ page }) => {
        await page.context().clearCookies();
        await page.goto(localizedHref("/privacy", language));
        for (const section of [copy.guest, copy.account, copy.services, copy.cookies, copy.contact]) {
          await expect(page.getByRole("heading", { level: 2, name: section.title, exact: true })).toBeVisible();
        }
        await expect(page.getByText(MAKER_NAME)).toBeVisible();
        await expect(page.getByRole("main").getByRole("link", { name: copy.contact.link })).toHaveAttribute(
          "href",
          "/feedback"
        );
      });
    });
  });
}
