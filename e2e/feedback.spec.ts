import type { Page } from "@playwright/test";
import { localizedHref } from "@/lib/localized-href";
import { expect, test } from "./fixtures/providers";
import { APP_FULL_NAME, APP_NAME } from "@/lib/brand";

const API = "/api/feedback";

/** Waits until React has hydrated the form, so a typed message isn't reset and Send runs the form's checks. */
async function waitForHydration(page: Page) {
  await page.waitForFunction(() => {
    const input = document.querySelector("#feedback-message");
    return Boolean(input && Object.keys(input).some((key) => key.startsWith("__reactProps")));
  });
}

for (const example of [
  {
    language: "en",
    locale: "en-US",
    title: "Feedback",
    footer: "Feedback",
    type: "What kind of feedback?",
    idea: "Idea",
    message: "Your message",
    email: "Your email",
    emailMissing: "Add your email, so we can reply.",
    submit: "Send feedback",
    thanks: "Thank you",
    back: `Back to ${APP_NAME}`,
    error: /feedback wasn’t sent/,
    tooShort: "Write at least 3 characters.",
  },
  {
    language: "es",
    locale: "es-AR",
    title: "Comentarios",
    footer: "Comentarios",
    type: "¿Qué tipo de comentario?",
    idea: "Idea",
    message: "Tu mensaje",
    email: "Tu correo",
    emailMissing: "Escribe tu correo para que podamos responderte.",
    submit: "Enviar comentarios",
    thanks: "Gracias",
    back: `Volver a ${APP_NAME}`,
    error: /no se han enviado tus comentarios/,
    tooShort: "Escribe al menos 3 caracteres.",
  },
] as const) {
  test.describe(`Feedback (${example.language})`, () => {
    test.use({ locale: example.locale });

    test("is reached from the footer and sends the type, message and email", async ({ page }) => {
      const bodies: unknown[] = [];
      // Never reaches the route, so no email is sent and Resend is never called.
      await page.route(
        (url) => url.pathname === API,
        async (route) => {
          bodies.push(route.request().postDataJSON());
          await route.fulfill({ json: { ok: true } });
        }
      );

      await page.goto("/");
      await page.getByRole("contentinfo").getByRole("link", { name: example.footer, exact: true }).click();
      await expect(page).toHaveURL(/\/feedback$/);
      await expect(page).toHaveTitle(`${example.title} · ${APP_FULL_NAME}`);
      await expect(page.getByRole("heading", { level: 1, name: example.title, exact: true })).toBeVisible();

      const submit = page.getByRole("button", { name: example.submit, exact: true });
      await waitForHydration(page);
      for (const control of [
        page.getByRole("radio", { name: example.idea, exact: true }).locator(".."),
        page.getByRole("textbox", { name: example.message, exact: true }),
        page.getByRole("textbox", { name: example.email, exact: true }),
        submit,
      ]) {
        expect((await control.boundingBox())?.height).toBeGreaterThanOrEqual(44);
      }

      // The spam trap (#445) is out of sight, out of the tab order and hidden from screen readers.
      const trap = page.locator('input[name="feedback_extra"]');
      await expect(trap).toHaveAttribute("tabindex", "-1");
      await expect(trap).not.toBeInViewport();
      await expect(page.getByRole("textbox")).toHaveCount(2);

      // Send stays enabled (#307): pressed too early, it says what's missing and sends nothing. A guest must give
      // an email too (#443).
      const message = page.getByRole("textbox", { name: example.message, exact: true });
      const email = page.getByRole("textbox", { name: example.email, exact: true });
      const alerts = page.locator("main").getByRole("alert");
      await message.fill("Hi");
      await submit.click();
      await expect(alerts).toHaveText([example.tooShort, example.emailMissing]);
      await expect(message).toBeFocused();
      await expect(message).toHaveAttribute("aria-invalid", "true");
      await expect(email).toHaveAttribute("aria-invalid", "true");
      expect(bodies).toEqual([]);

      await message.fill("It would help to see the Moon phase.");
      await expect(alerts).toHaveText([example.emailMissing]);
      await page.getByText(example.idea, { exact: true }).click();
      await expect(page.getByRole("radio", { name: example.idea, exact: true })).toBeChecked();
      await submit.click();
      await expect(email).toBeFocused();
      expect(bodies).toEqual([]);

      await email.fill("reader@example.com");
      await expect(alerts).toHaveCount(0);
      await submit.click();

      await expect(page.getByRole("heading", { level: 1, name: example.thanks, exact: true })).toBeFocused();
      expect(bodies).toEqual([
        { type: "idea", message: "It would help to see the Moon phase.", email: "reader@example.com" },
      ]);
      await page.getByRole("link", { name: example.back, exact: true }).click();
      await expect(page).toHaveURL(localizedHref("/", example.language));
    });

    test("shows an alert and keeps the message when sending fails", async ({ page }) => {
      await page.route(
        (url) => url.pathname === API,
        (route) => route.fulfill({ status: 503, json: { error: "Feedback not configured" } })
      );
      await page.goto("/feedback");
      const message = page.getByRole("textbox", { name: example.message, exact: true });
      await waitForHydration(page);
      await message.fill("Please keep this text.");
      await page.getByRole("textbox", { name: example.email, exact: true }).fill("reader@example.com");
      await page.getByRole("button", { name: example.submit, exact: true }).click();

      await expect(page.locator("main").getByRole("alert")).toHaveText(example.error);
      await expect(message).toHaveValue("Please keep this text.");
    });
  });
}
