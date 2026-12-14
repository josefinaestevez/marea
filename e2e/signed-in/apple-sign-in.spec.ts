import type { Page } from "@playwright/test";
import { expect, test } from "./fixtures";

// Sign in with Apple (#218) leaves the app for Supabase's authorize endpoint, which sends the reader on to Apple. The
// local stack has no Apple provider, so the test stops the browser at that endpoint and checks where it was sent:
// the Apple provider, and back to the page it started on through the auth callback.

/**
 * Stops the browser at Supabase's authorize endpoint once the route is in place; `sent` resolves with the URL the
 * browser was sent to. (Wrapped in an object: an async function returning the promise itself would wait for it.)
 */
async function catchAuthorize(page: Page): Promise<{ sent: Promise<URL> }> {
  let resolveUrl: (url: URL) => void = () => {};
  const sent = new Promise<URL>((resolve) => (resolveUrl = resolve));
  await page.route(
    (url) => url.pathname.endsWith("/auth/v1/authorize"),
    async (route) => {
      resolveUrl(new URL(route.request().url()));
      await route.fulfill({ status: 200, contentType: "text/html", body: "<title>Apple</title>" });
    }
  );
  return { sent };
}

function expectAppleRedirect(authorize: URL, next: string) {
  expect(authorize.searchParams.get("provider")).toBe("apple");
  // PKCE: the code comes back to the app's callback, which exchanges it for a session.
  expect(authorize.searchParams.get("code_challenge")).toBeTruthy();
  const redirectTo = new URL(authorize.searchParams.get("redirect_to") ?? "");
  expect(redirectTo.pathname).toBe("/auth/callback");
  expect(redirectTo.searchParams.get("next")).toBe(next);
}

test("the sign-in page starts Sign in with Apple and comes back to the private page", async ({ page, db }) => {
  await page.goto("/journal");
  await expect(page).toHaveURL(`/sign-in?next=${encodeURIComponent("/journal")}`);

  const authorize = await catchAuthorize(page);
  await page.getByRole("main").getByRole("button", { name: "Continue with Apple", exact: true }).click();
  // Back to the sign-in page, which goes on to the journal once the session is accepted (as with Google).
  expectAppleRedirect(await authorize.sent, `/sign-in?next=${encodeURIComponent("/journal")}`);
  // Nobody signed in, so nothing was saved.
  expect(await db.readings()).toEqual([]);
});

test("the sign-in window starts Sign in with Apple in Spanish and comes back to the same page", async ({
  page,
  db,
}) => {
  await page.goto("/es/glossary");
  await page.getByRole("button", { name: "Iniciar sesión", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Continuar con Google", exact: true })).toBeVisible();

  const authorize = await catchAuthorize(page);
  await dialog.getByRole("button", { name: "Continuar con Apple", exact: true }).click();
  expectAppleRedirect(await authorize.sent, "/es/glossary");
  expect(await db.profiles()).toEqual([]);
});
