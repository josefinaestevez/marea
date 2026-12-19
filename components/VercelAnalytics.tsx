"use client";

import { anonymousPageUrl } from "@/lib/analytics";
import { Analytics } from "@vercel/analytics/next";

/** Vercel Web Analytics, sending only anonymous page addresses (#397). */
export function VercelAnalytics() {
  return <Analytics beforeSend={(event) => ({ ...event, url: anonymousPageUrl(event.url) })} />;
}
