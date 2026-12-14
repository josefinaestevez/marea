export function isSupabasePublishableKey(value: string | undefined): value is string {
  return typeof value === "string" && /^sb_publishable_[A-Za-z0-9_-]+$/.test(value);
}

/** A secret key (Settings → API Keys), which bypasses row-level security: server only, never `NEXT_PUBLIC_`. */
export function isSupabaseSecretKey(value: string | undefined): value is string {
  return typeof value === "string" && /^sb_secret_[A-Za-z0-9_-]+$/.test(value);
}
