import type { MetadataRoute } from "next";
import { works } from "@/lib/content";
import { loadContent } from "@/lib/contentServer";
import { SITE_URL } from "@/lib/site";
import { PAGES } from "@/lib/sitemap";

/** docs/SITEMAP.md for search engines: every page, a project by its name. */
export const revalidate = 60;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await loadContent();
  const pages = Object.values(PAGES).filter((p) => !p.path.includes("[")).map((p) => p.path);
  return [...pages, ...works.map((w) => w.href)].map((path) => ({ url: new URL(path, SITE_URL).href }));
}
