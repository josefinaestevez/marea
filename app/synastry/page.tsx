import { JsonLd } from "@josefinaestevez/ui";
import SynastryView from "@/components/SynastryView";
import { pageMetadata } from "@/lib/page-metadata";
import { pageCopy } from "@/lib/page-copy";
import { getRequestLanguage } from "@/lib/request-language";
import { siteUrl } from "@/lib/site-url";
import { readingData } from "@/lib/structured-data";

export const generateMetadata = pageMetadata((language) => pageCopy[language].meta.synastry.title, false, {
  canonical: "/synastry",
  image: "/synastry/opengraph-image",
  description: (language) => pageCopy[language].meta.synastry.description,
});

export default async function SynastryPage() {
  const { language } = await getRequestLanguage();
  return (
    <>
      <JsonLd data={readingData("synastry", language, siteUrl())} />
      <SynastryView />
    </>
  );
}
