import { createClient } from "@supabase/supabase-js";
import { supabaseConfig } from "./config";
import { isSupabaseSecretKey } from "./key";

/**
 * A Supabase client with the secret key, for the few things the reader's own session can't do, such as deleting
 * their account. It bypasses row-level security, so it only ever acts on the user the route has already checked.
 * Null when SUPABASE_SECRET_KEY isn't set (or isn't a secret key).
 */
export function createAdminClient() {
  const secretKey = process.env.SUPABASE_SECRET_KEY;
  if (!supabaseConfig || !isSupabaseSecretKey(secretKey)) return null;
  return createClient(supabaseConfig.url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

/** Whether the server can delete accounts, so the account page only offers it then. Read at request time. */
export function isAccountDeletionConfigured() {
  return Boolean(supabaseConfig) && isSupabaseSecretKey(process.env.SUPABASE_SECRET_KEY);
}
