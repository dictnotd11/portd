/**
 * The content the site is showing, and how it changes without a new build
 * (owner, 2026-12-27: a Save must show at once, as in WordPress).
 *
 * The files in /content are built in, and stand until the CMS saves after the
 * build. From then on the server reads the saved files from GitHub
 * (lib/contentServer.ts) and leaves them on `globalThis`: there for the
 * server's own drawing, and in the page's <head> for the browser, before any
 * of the site's code runs. This module takes them from there.
 *
 * Whatever is worked out from the content when a module loads (`works`, a
 * run's length…) goes through `fromContent`, which works it out again when
 * the content changes. A plain `const` would keep what the server read first.
 */
import site from "@/content/site.json";
import about from "@/content/about.json";
import hero from "@/content/hero.json";
import services from "@/content/services.json";
import works from "@/content/works.json";
import collectList from "@/content/collectList.json";
import lively from "@/content/lively.json";
import flight from "@/content/flight.json";
import contact from "@/content/contact.json";
import gallery from "@/content/gallery.json";
import detail from "@/content/detail.json";
import collect from "@/content/collect.json";
import notFound from "@/content/notFound.json";
import worksText from "@/content/worksText.json";

export const BUILT = { site, about, hero, services, works, collectList, lively, flight, contact, gallery, detail, collect, notFound, worksText };
export type Raw = typeof BUILT;

/** What the server left: the commit the content is from, and its files. */
export type Served = { sha: string; raw: Raw };
/** The name it is left under. */
export const SERVED = "__portdContent";
const served = () => (globalThis as unknown as Record<string, Served | undefined>)[SERVED];

/** The files as they are now. */
export let raw: Raw = served()?.raw ?? BUILT;
let at = served()?.sha;

const again: (() => void)[] = [];

/** `make()` now, and `set(make())` whenever the content changes, in the order asked for. */
export function fromContent<T>(make: () => T, set: (v: T) => void): T {
  again.push(() => set(make()));
  return make();
}

/** Takes what the server left, if it is not what is standing already. */
export function takeContent() {
  const now = served();
  if (now?.sha === at) return;
  at = now?.sha;
  raw = now?.raw ?? BUILT;
  for (const f of again) f();
}
