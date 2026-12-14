import type { Metadata } from "next";
import HomeView from "@/components/HomeView";
import JsonLd from "@/components/JsonLd";
import { APP_FULL_NAME } from "@/lib/brand";
import { languageAlternates, localizedHref } from "@/lib/localized-href";
import { socialMetadata } from "@/lib/page-metadata";
import { getRequestLanguage } from "@/lib/request-language";
import { siteUrl } from "@/lib/site-url";
import { websiteData } from "@/lib/structured-data";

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
  return (
    <>
      <JsonLd data={websiteData(language, siteUrl())} />
      <HomeView />
    </>
  );
}
