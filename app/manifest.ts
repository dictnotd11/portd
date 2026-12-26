import type { MetadataRoute } from "next";
import { siteName, siteTitle } from "@/lib/site";
import { loadContent } from "@/lib/contentServer";
import { tokens } from "@/lib/tokens";

// What Android uses when the site is added to the home screen. iPhone reads
// app/apple-icon.png (180 × 180) instead; the tab icon is app/icon.png and
// app/favicon.ico. The icon's DICT word runs to its top corner, so it is not
// offered as maskable: a launcher's circle would cut it.
export const revalidate = 60;

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  await loadContent();
  return {
    name: siteTitle(),
    short_name: siteName(),
    start_url: "/",
    display: "browser",
    background_color: tokens.color.bg,
    theme_color: tokens.color.bg,
    icons: [{ src: "/apple-icon.png", sizes: "180x180", type: "image/png", purpose: "any" }],
  };
}
