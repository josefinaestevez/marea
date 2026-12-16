import { permanentRedirect } from "next/navigation";

/** My data became the account page (#321); old links and bookmarks go there. */
export default function MyDataPage() {
  permanentRedirect("/account");
}
