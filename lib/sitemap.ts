/**
 * The site's map: every page, which one is a detail page and whose child it
 * is, and the Go to row every page draws from it. docs/SITEMAP.md is the
 * same map for people; change both together. The tabs' names are the CMS's
 * (/keystatic → 00 · Chung → Nav).
 */

import { raw } from "./contentNow";

export type PageId = "home" | "archive" | "works" | "detail";

export type Page = {
  /** The address; `[slug]` is one project's own part. */
  path: string;
  /** The page's name in the Go to row (null: not in the row). */
  label: string | null;
  /** A detail page's list page. Its tab is grey on the detail page and still opens the list. */
  parent: PageId | null;
};

export const PAGES: Record<PageId, Page> = {
  home: { path: "/", get label() { return raw.site.nav.home; }, parent: null },
  archive: { path: "/collect", get label() { return raw.site.nav.archive; }, parent: null },
  works: { path: "/works", get label() { return raw.site.nav.works; }, parent: null },
  detail: { path: "/works/[slug]", label: null, parent: "works" },
};

/** The Go to row's tabs, in order, with the CMS field each one's name comes from. */
const ROW = [["home", "site.nav.home"], ["archive", "site.nav.archive"], ["works", "site.nav.works"]] as const;

export type GoTo = {
  id: PageId;
  label: string;
  /** The tab's CMS field, for the CMS preview (data-field). */
  field: string;
  href: string;
  /**
   * active: the page you are on (grey, not rolled, aria-current=page).
   * parent: the list a detail page belongs to (grey, still a link back).
   * inactive: anywhere else (pink, rolls).
   */
  state: "active" | "parent" | "inactive";
};

/** The Go to row as the page `here` draws it (null: the 404, on no page). */
export function goTo(here: PageId | null): GoTo[] {
  return ROW.map(([id, field]) => {
    const p = PAGES[id];
    const state = id === here ? "active" : here && PAGES[here].parent === id ? "parent" : "inactive";
    // On the home page its own tab goes to its top rather than loading it again.
    const href = id === "home" && here === "home" ? "#home" : p.path;
    return { id, label: p.label!.trim(), field, href, state };
  });
}
