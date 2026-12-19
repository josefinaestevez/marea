import { pageCopy } from "@/lib/page-copy";
import { getRequestLanguage } from "@/lib/request-language";
import { shareImage } from "@/lib/share-image";

// A route handler rather than an opengraph-image file: inside the (readings) route group, Next serves that file at
// an address with a hash on the end, and the page's metadata names this one (#414). The alt text comes from it too.
export async function GET() {
  const { language } = await getRequestLanguage();
  return shareImage(pageCopy[language].meta.solarReturn.imageTitle);
}
