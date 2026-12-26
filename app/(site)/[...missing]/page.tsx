import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { words } from "@/lib/content";
import { loadContent } from "@/lib/contentServer";

// Next reads the title off this page once it has loaded, not off not-found.tsx:
// without it the tab went back to the home page's name (bug H19).
export const generateMetadata = async (): Promise<Metadata> => (await loadContent(), { title: words.notFound.seo.title });

/**
 * Any address the site has no page for. The site, the CMS and /map each have
 * their own root layout, so Next has none to draw its 404 in and showed its
 * bare default; caught here, it is drawn by not-found.tsx in the site's own.
 */
export default function Missing() {
  notFound();
}
