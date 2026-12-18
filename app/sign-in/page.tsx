import { redirect } from "next/navigation";
import SignInView from "@/components/SignInView";
import { authCopy } from "@/lib/auth-copy";
import { pageMetadata } from "@/lib/page-metadata";
import { NEXT_PARAM, SIGN_UP_PARAM, SIGN_UP_VALUE } from "@/lib/private-pages";
import { signInReturnPath } from "@/lib/safe-redirect";
import { supabaseConfig } from "@/lib/supabase/config";

export const generateMetadata = pageMetadata((language) => authCopy[language].signIn, true);

/**
 * Where proxy.ts sends signed-out visitors of private pages, with the page they asked for in `next`. Once
 * signed in, here or already, the reader goes to `next` if it is a same-origin path, otherwise home. With
 * `mode=signUp` (home's "Create account", #358) the form opens on Create an account.
 */
export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  // Without the Supabase settings there is nothing to sign in to.
  if (!supabaseConfig) redirect("/");
  const params = await searchParams;
  // The first of a repeated parameter, as URLSearchParams.get reads it in proxy.ts and the auth callback.
  const first = (name: string) => [params[name]].flat()[0] ?? null;
  return (
    <SignInView
      returnTo={signInReturnPath(first(NEXT_PARAM))}
      callbackFailed={first("auth_error") === "1"}
      startSignUp={first(SIGN_UP_PARAM) === SIGN_UP_VALUE}
    />
  );
}
