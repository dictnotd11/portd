import { pictureUrl, words } from "./content";

/** The site's address: link previews, canonical links, robots and sitemap. */
export const SITE_URL = "https://portd-nu.vercel.app";

/** The browser tab, Google and shared links: /keystatic → 00 · Chung → Tab và Google. */
export const siteTitle = () => words.site.seo.title;
export const siteAbout = () => words.site.seo.description;
export const siteName = () => words.site.name.nick;

/**
 * The picture a link to the site shows where it is shared (Zalo, Facebook,
 * LinkedIn…): the Hero, 1200 × 630. A project's page shows the project's own.
 */
export const shareImage = () => ({ url: pictureUrl(words.site.seo.share), width: 1200, height: 630, alt: siteTitle() });
