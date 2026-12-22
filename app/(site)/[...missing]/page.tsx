import { notFound } from "next/navigation";

/**
 * Any address the site has no page for. The site, the CMS and /map each have
 * their own root layout, so Next has none to draw its 404 in and showed its
 * bare default; caught here, it is drawn by not-found.tsx in the site's own.
 */
export default function Missing() {
  notFound();
}
