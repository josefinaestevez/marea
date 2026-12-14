/**
 * Whether the sign-in window and page offer "Continue with Apple" (#218), from `NEXT_PUBLIC_APPLE_SIGN_IN`. Off
 * unless set to `1` or `true`: until the Apple provider is set up in Supabase (docs/sign-in-with-apple.md), the
 * button would leave readers on Supabase's "provider is not enabled" error.
 */
export function appleSignInEnabled(value: string | undefined): boolean {
  const flag = value?.trim().toLowerCase();
  return flag === "1" || flag === "true";
}
