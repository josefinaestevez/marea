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
  // Old sign-in links returned here with a failed callback: the home page's sign-in window shows it.
  if ((await searchParams).auth_error === "1") redirect("/?auth_error=1");
  // Render per request so SUPABASE_SECRET_KEY is read at runtime, not frozen at build.
  await connection();
  return <AccountView accountDeletionEnabled={isAccountDeletionConfigured()} />;
}
