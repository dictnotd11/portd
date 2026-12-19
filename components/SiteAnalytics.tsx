"use client";

import { Analytics } from "@vercel/analytics/next";
import { inCmsPreview } from "@/lib/cmsPreview";

/** Vercel page views, except the CMS preview's (lib/cmsPreview.ts). */
export default function SiteAnalytics() {
  return <Analytics beforeSend={(e) => (inCmsPreview() ? null : e)} />;
}
