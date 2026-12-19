"use client";

import { anonymousPageUrl } from "@/lib/analytics";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";

/** Vercel Web Analytics (#397) and Speed Insights (#406), sending only anonymous page addresses. */
export function VercelAnalytics() {
  return (
    <>
      <Analytics beforeSend={(event) => ({ ...event, url: anonymousPageUrl(event.url) })} />
      <SpeedInsights beforeSend={(event) => ({ ...event, url: anonymousPageUrl(event.url) })} />
    </>
  );
}
