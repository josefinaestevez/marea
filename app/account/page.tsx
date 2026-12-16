import { redirect } from "next/navigation";
import { connection } from "next/server";
import AccountView from "@/components/AccountView";
import { accountCopy } from "@/lib/account-copy";
import { isAccountDeletionConfigured } from "@/lib/supabase/admin";
import { pageMetadata } from "@/lib/page-metadata";

export const generateMetadata = pageMetadata((language) => accountCopy[language].title, true);

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ auth_error?: string | string[] }>;
}) {
  // Old sign-in links returned here with a failed callback. A signed-out visitor sees it on the sign-in page
  // (proxy.ts); a reader who is signed in by now needs no error, so it's dropped from the address.
  if ((await searchParams).auth_error !== undefined) redirect("/account");
  // Render per request so SUPABASE_SECRET_KEY is read at runtime, not frozen at build.
  await connection();
  return <AccountView accountDeletionEnabled={isAccountDeletionConfigured()} />;
}
