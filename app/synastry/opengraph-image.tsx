import { pageCopy } from "@/lib/page-copy";
import { getRequestLanguage } from "@/lib/request-language";
import { SHARE_IMAGE_SIZE, shareImage } from "@/lib/share-image";

// The alt text comes from the page's metadata (pageMetadata), which names this image (#414).
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

export default async function SynastryOpenGraphImage() {
  const { language } = await getRequestLanguage();
  return shareImage(pageCopy[language].meta.synastry.imageTitle);
}
