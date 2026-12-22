import type { MetadataRoute } from "next";
import { works } from "@/lib/content";
import { SITE_URL } from "@/lib/site";
import { PAGES } from "@/lib/sitemap";

/** docs/SITEMAP.md for search engines: every page, a project by its name. */
export default function sitemap(): MetadataRoute.Sitemap {
  const pages = Object.values(PAGES).filter((p) => !p.path.includes("[")).map((p) => p.path);
  return [...pages, ...works.map((w) => w.href)].map((path) => ({ url: new URL(path, SITE_URL).href }));
}
