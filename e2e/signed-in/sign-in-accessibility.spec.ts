import { expectNoSeriousViolations } from "../fixtures/axe";
import { LANGUAGE_COOKIE } from "@/lib/language";
import { expect, expectUnchanged, test } from "./fixtures";

// The sign-in page needs Supabase (without it, it redirects home), so its axe checks run here rather than in
// e2e/accessibility.spec.ts.
for (const example of [
  {
    language: "en",
    welcome: "Welcome back",
    signUpTab: "Sign up",
    signUp: "Create an account",
    signInTab: "Sign in",
    email: "Email address",
    password: "Password",
    signInFailed: "Couldn’t sign in. Check your email and password.",
    forgotPassword: "Forgot password?",
    resetPassword: "Reset your password",
  },
  {
    language: "es",
    welcome: "Qué bueno verte de nuevo",
    signUpTab: "Regístrate",
    signUp: "Crear una cuenta",
    signInTab: "Iniciar sesión",
    email: "Correo electrónico",
    password: "Contraseña",
    signInFailed: "No hemos podido iniciar sesión. Revisa tu correo y contraseña.",
    forgotPassword: "¿Has olvidado tu contraseña?",
    resetPassword: "Restablece tu contraseña",
  },
] as const) {
  test(`/sign-in in ${example.language}, each form and a failed sign-in, has no serious axe violations`, async ({
    page,
    db,
    account,
  }, testInfo) => {
    await page
      .context()
      .addCookies([{ name: LANGUAGE_COOKIE, value: example.language, url: testInfo.project.use.baseURL! }]);
    await page.goto("/sign-in?next=%2Fjournal");
    await expect(page.locator("html")).toHaveAttribute("lang", example.language);
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 1, name: example.welcome })).toBeVisible();
    await expectNoSeriousViolations(page, testInfo, `/sign-in (${example.language})`);

    // A wrong password, so the error message's colours are checked too.
    await main.getByRole("textbox", { name: example.email }).fill(account.email);
    await main.getByPlaceholder(example.password, { exact: true }).fill(`${account.password}-wrong`);
    await main.locator("form").getByRole("button", { name: example.signInTab, exact: true }).click();
    await expect(main.getByText(example.signInFailed)).toBeVisible();
    await expectNoSeriousViolations(page, testInfo, `/sign-in failed (${example.language})`);

    await main.getByRole("button", { name: example.signUpTab, exact: true }).click();
    await expect(main.getByRole("heading", { level: 1, name: example.signUp })).toBeVisible();
    await expectNoSeriousViolations(page, testInfo, `/sign-in sign-up form (${example.language})`);

    await main.getByRole("button", { name: example.signInTab, exact: true }).first().click();
    await main.getByRole("button", { name: example.forgotPassword }).click();
    await expect(main.getByRole("heading", { level: 1, name: example.resetPassword })).toBeVisible();
    await expectNoSeriousViolations(page, testInfo, `/sign-in password reset (${example.language})`);
    // Nothing was signed in to, so nothing was written.
    await expectUnchanged(() => db.profiles(), []);
    await expectUnchanged(() => db.readings(), []);
  });
}
