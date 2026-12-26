"use client";

import { takeContent, type Served } from "@/lib/contentNow";

/**
 * Round everything the site draws: before any of it is drawn, on the server
 * and again in the browser, the content becomes `now`, what the CMS has saved
 * since the build (null: nothing, the build's own stands). lib/contentNow.ts.
 */
export default function ContentNow({ now, children }: { now: Served | null; children: React.ReactNode }) {
  takeContent(now);
  return children;
}
