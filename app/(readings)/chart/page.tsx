import { JsonLd } from "@josefinaestevez/ui";
import { pageMetadata } from "@/lib/page-metadata";
import { pageCopy } from "@/lib/page-copy";
import { getRequestLanguage } from "@/lib/request-language";
import { siteUrl } from "@/lib/site-url";
import { readingData } from "@/lib/structured-data";

export const generateMetadata = pageMetadata((language) => pageCopy[language].meta.chart.title, false, {
  canonical: "/chart",
  image: "/chart/opengraph-image",
  description: (language) => pageCopy[language].meta.chart.description,
});

/** The page itself is rendered by the (readings) layout's ReadingsView, which picks the view from the path. */
export default async function ChartPage() {
  const { language } = await getRequestLanguage();
  return <JsonLd data={readingData("chart", language, siteUrl())} />;
}
