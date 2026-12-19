import type { Metadata } from "next";
import { headers } from "next/headers";
import HomeView from "@/components/HomeView";
import { JsonLd } from "@josefinaestevez/ui";
import { APP_FULL_NAME } from "@/lib/brand";
import { languageAlternates, localizedHref } from "@/lib/localized-href";
import { socialMetadata } from "@/lib/page-metadata";
import { showsHomeIntro } from "@/lib/home-intro";
import { getRequestLanguage } from "@/lib/request-language";
import { siteUrl } from "@/lib/site-url";
import { websiteData } from "@/lib/structured-data";
import { supabaseConfig } from "@/lib/supabase/config";

export async function generateMetadata(): Promise<Metadata> {
  const { language } = await getRequestLanguage();
  return {
    // The layout's share tags, with this page's own address (og:url).
    ...socialMetadata(language, APP_FULL_NAME, { url: localizedHref("/", language) }),
    alternates: languageAlternates("/", language),
  };
}

export default async function HomePage() {
  const { language } = await getRequestLanguage();
  // Guests open on the intro, with the readings below it (#372); readers with an account on the readings.
  const intro = showsHomeIntro((await headers()).get("cookie") ?? "", supabaseConfig?.url ?? null);
  return (
    <>
      <JsonLd data={websiteData(language, siteUrl())} />
      <HomeView intro={intro} />
    </>
  );
}
