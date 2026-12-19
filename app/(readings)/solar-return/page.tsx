import { JsonLd } from "@josefinaestevez/ui";
import { pageMetadata } from "@/lib/page-metadata";
import { pageCopy } from "@/lib/page-copy";
import { getRequestLanguage } from "@/lib/request-language";
import { siteUrl } from "@/lib/site-url";
import { readingData } from "@/lib/structured-data";

export const generateMetadata = pageMetadata((language) => pageCopy[language].meta.solarReturn.title, false, {
  canonical: "/solar-return",
  image: "/solar-return/opengraph-image",
  description: (language) => pageCopy[language].meta.solarReturn.description,
});

/** The page itself is rendered by the (readings) layout's TransitsView, which picks the view from the path. */
export default async function SolarReturnPage() {
  const { language } = await getRequestLanguage();
  return <JsonLd data={readingData("solarReturn", language, siteUrl())} />;
}
