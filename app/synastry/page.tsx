import SynastryView from "@/components/SynastryView";
import { pageMetadata } from "@/lib/page-metadata";
import { synastryCopy } from "@/lib/synastry-copy";

export const generateMetadata = pageMetadata((language) => synastryCopy[language].metaTitle, false, {
  canonical: "/synastry",
});

export default function SynastryPage() {
  return <SynastryView />;
}
