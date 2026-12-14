import type { Metadata } from "next";
import type { Language } from "@/lib/language";
import { languageAlternates, localizedHref } from "@/lib/localized-href";
import { getRequestLanguage } from "@/lib/request-language";
import { pageCopy } from "@/lib/page-copy";

import { APP_FULL_NAME, APP_NAME } from "@/lib/brand";

/**
 * The description, Open Graph and Twitter tags. `description` defaults to the site's; `url` is the page's own
 * address (relative, resolved against `metadataBase`), and `image` replaces the site-wide share image.
 */
export function socialMetadata(
  language: Language,
  title: string,
  { description = pageCopy[language].siteDescription, url, image: imageUrl }: SocialOptions = {}
): Metadata {
  // The site-wide image only shows the name; a page's own image also shows its title.
  const image = {
    url: imageUrl ?? "/opengraph-image",
    width: 1200,
    height: 630,
    alt: imageUrl ? title : APP_NAME,
  };

  return {
    description,
    openGraph: {
      type: "website",
      locale: language === "es" ? "es_ES" : "en_US",
      siteName: APP_FULL_NAME,
      title,
      description,
      ...(url ? { url } : {}),
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

interface SocialOptions {
  description?: string;
  url?: string;
  image?: string;
}

/**
 * `canonical` is the page's own path (in English), for public pages: it gives the page its address in the language
 * shown, `hreflang` links to both languages and `og:url`. `description` is the page's own, in the language shown
 * (#248). `image` replaces the site-wide share image.
 */
export function pageMetadata(
  titleFor: (language: Language) => string,
  privatePage = false,
  {
    canonical,
    image,
    description,
  }: { canonical?: string; image?: string; description?: (language: Language) => string } = {}
) {
  return async (): Promise<Metadata> => {
    const { language } = await getRequestLanguage();
    const title = `${titleFor(language)} · ${APP_FULL_NAME}`;
    return {
      title,
      ...socialMetadata(language, title, {
        description: description?.(language),
        url: canonical && localizedHref(canonical, language),
        image: image && localizedHref(image, language),
      }),
      ...(canonical ? { alternates: languageAlternates(canonical, language) } : {}),
      ...(privatePage ? { robots: { index: false, follow: false } } : {}),
    };
  };
}
