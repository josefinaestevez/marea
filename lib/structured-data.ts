/** schema.org descriptions of the public pages, in the language the page is shown in, at that language's address. */
import { GLOSSARY, GLOSSARY_TERMS, glossaryAnchor } from "@/lib/glossary";
import { glossaryCopy } from "@/lib/glossary-copy";
import type { Language } from "@/lib/language";
import { localizedHref } from "@/lib/localized-href";
import { pageCopy } from "@/lib/page-copy";

import { APP_FULL_NAME, INSTAGRAM_URL } from "@/lib/brand";
export function websiteData(language: Language, siteUrl: string) {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: APP_FULL_NAME,
    url: new URL(localizedHref("/", language), siteUrl).href,
    description: pageCopy[language].siteDescription,
    inLanguage: language,
    // Ties the site to its Instagram profile for search engines (#431).
    sameAs: [INSTAGRAM_URL],
  };
}

export function glossaryData(language: Language, siteUrl: string) {
  const url = new URL(localizedHref("/glossary", language), siteUrl).href;
  return {
    "@context": "https://schema.org",
    "@type": "DefinedTermSet",
    name: glossaryCopy[language].title,
    description: glossaryCopy[language].intro,
    url,
    inLanguage: language,
    hasDefinedTerm: GLOSSARY_TERMS.map((term) => ({
      "@type": "DefinedTerm",
      name: GLOSSARY[term][language].name,
      description: GLOSSARY[term][language].definition,
      url: `${url}#${glossaryAnchor(term)}`,
    })),
  };
}

/** The reading pages, under the key their copy uses, and their path. */
export const READING_PAGES = {
  transits: "/transits",
  chart: "/chart",
  solarReturn: "/solar-return",
  synastry: "/synastry",
} as const;

export type ReadingPage = keyof typeof READING_PAGES;

/** A reading page as the free web tool it is (#251). */
export function readingData(page: ReadingPage, language: Language, siteUrl: string) {
  const { title, description } = pageCopy[language].meta[page];
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: `${title} · ${APP_FULL_NAME}`,
    description,
    url: new URL(localizedHref(READING_PAGES[page], language), siteUrl).href,
    applicationCategory: "LifestyleApplication",
    operatingSystem: "Any",
    isAccessibleForFree: true,
    inLanguage: language,
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };
}
