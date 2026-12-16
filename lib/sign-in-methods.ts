import type { User } from "@supabase/supabase-js";

/** The ways an account can sign in, in the order the account page lists them. */
export const SIGN_IN_METHODS = ["email", "google", "apple"] as const;
export type SignInMethod = (typeof SIGN_IN_METHODS)[number];

/**
 * How a reader signs in, from Supabase Auth's `app_metadata` (`providers`, or `provider` on older accounts):
 * email and password, Google, Apple, or several once they're linked. Unknown providers are left out.
 */
export function signInMethods(user: Pick<User, "app_metadata">): SignInMethod[] {
  const { providers, provider } = user.app_metadata ?? {};
  const listed: unknown[] = Array.isArray(providers) ? providers : provider ? [provider] : [];
  return SIGN_IN_METHODS.filter((method) => listed.includes(method));
}
