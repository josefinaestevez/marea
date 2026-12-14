import { createAuthBrowserClient } from "./browser";

export const ACCOUNT_API = "/api/account";

/**
 * Deletes the signed-in reader's whole account on the server (app/api/account), then signs this browser out.
 * True once the account is gone, even if the local sign-out failed: the server already cleared the session cookies.
 */
export async function deleteAccount(): Promise<boolean> {
  try {
    const response = await fetch(ACCOUNT_API, { method: "DELETE", credentials: "same-origin" });
    if (!response.ok) return false;
  } catch {
    return false;
  }
  try {
    await createAuthBrowserClient()?.auth.signOut({ scope: "local" });
  } catch {
    // The account is gone either way.
  }
  return true;
}
