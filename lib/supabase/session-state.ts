/** Whether Supabase refused a password sign-in because the account's email isn't confirmed yet. */
export function isEmailNotConfirmed(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: unknown }).code === "email_not_confirmed";
}
