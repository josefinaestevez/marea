import { loadAuthBrowserClient } from "./browser";

export const ACCOUNT_API = "/api/account";

/**
 * Deletes the signed-in reader's whole account on the server (app/api/account), then signs this browser out.
 * "deleted" once the account is gone, even if the local sign-out failed: the server already cleared the session
 * cookies. "signedOut" when the server found no session (it ended elsewhere), so trying again can't help.
 */
export async function deleteAccount(): Promise<"deleted" | "signedOut" | "failed"> {
  try {
    const response = await fetch(ACCOUNT_API, { method: "DELETE", credentials: "same-origin" });
    if (response.status === 401) return "signedOut";
    if (!response.ok) return "failed";
  } catch {
    return "failed";
  }
  try {
    await (await loadAuthBrowserClient())?.auth.signOut({ scope: "local" });
  } catch {
    // The account is gone either way.
  }
  return "deleted";
}
