import { connection } from "next/server";
import MyDataView from "@/components/MyDataView";
import { isGeminiConfigured } from "@/lib/gemini";
import { isAccountDeletionConfigured } from "@/lib/supabase/admin";
import { pageMetadata } from "@/lib/page-metadata";
import { profilesCopy } from "@/lib/profiles-copy";

export const generateMetadata = pageMetadata((language) => profilesCopy[language].title, true);

export default async function MyDataPage() {
  // Render per request so GEMINI_API_KEY and SUPABASE_SECRET_KEY are read at runtime, not frozen at build.
  await connection();
  return <MyDataView summaryEnabled={isGeminiConfigured()} accountDeletionEnabled={isAccountDeletionConfigured()} />;
}
