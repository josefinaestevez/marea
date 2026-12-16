import { confirmLeave, leaveFailed } from "@/lib/leave-guard";
import { signInHref } from "@/lib/private-pages";
import { deleteAccount } from "@/lib/supabase/account";
import { loadAuthBrowserClient } from "@/lib/supabase/browser";
import { supabaseConfig } from "@/lib/supabase/config";

/**
 * Signs out and reloads the home page. Asks first if there's unsaved work on screen; `onStart` runs
 * once the reader agrees, and `onFailed` if they're still signed in.
 */
let signingOut = false;

/** Whether this tab is signing out, and about to load the home page. */
export function isSigningOut() {
  return signingOut;
}

export async function signOutAndReload({ onStart, onFailed }: { onStart: () => void; onFailed: () => void }) {
  if (!supabaseConfig || !(await confirmLeave())) return;
  onStart();
  signingOut = true;
  try {
    const client = await loadAuthBrowserClient();
    if (!client) throw new Error("The Supabase client didn't load");
    const { error } = await client.auth.signOut({ scope: "local" });
    if (error) throw error;
    // A full page load on purpose, so nothing calculated while signed in stays in memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign("/");
  } catch {
    signingOut = false;
    // Still here: the unsaved reading keeps its protection.
    leaveFailed();
    onFailed();
  }
}

/**
 * Deletes the reader's whole account (the account page), then reloads the home page signed out. Counts as signing out
 * meanwhile, so the private page doesn't send the reader to sign in before home loads. `onFailed` runs if the
 * account is still there.
 */
export async function deleteAccountAndReload({ onFailed }: { onFailed: () => void }) {
  signingOut = true;
  const outcome = await deleteAccount();
  if (outcome !== "failed") {
    // Deleted: home, signed out. No session any more (it ended elsewhere): sign in again, back to the account page.
    const next = outcome === "deleted" ? "/" : signInHref(`${window.location.pathname}${window.location.search}`);
    window.location.assign(next);
    return;
  }
  signingOut = false;
  onFailed();
}
