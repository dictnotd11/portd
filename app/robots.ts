import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

/** The owner's own pages and the APIs are not for search engines. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/keystatic", "/map", "/lab", "/api/"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
