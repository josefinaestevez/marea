import { APP_NAME } from "@/lib/brand";
import { SHARE_IMAGE_SIZE, shareImage } from "@/lib/share-image";

export const alt = APP_NAME;
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

export default function OpenGraphImage() {
  return shareImage();
}
