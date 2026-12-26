import { fromContent, raw } from "./contentNow";
import { goTo, type GoTo } from "./sitemap";
// All copy for the site lives in /content, one JSON file per part of the page,
// and is edited at /keystatic (see keystatic.config.ts). This module is the
// one place the sections read it from; nothing below should hold copy itself.

import versions from "./contentVersions.json";

/**
 * A picture's URL with its content hash (scripts/content-versions.mjs): a
 * picture saved again under the same name gets a new URL, so the browser may
 * keep each one for good (next.config.ts) instead of asking on every visit.
 */
const v = (path: string): string => {
  const h = (versions as Record<string, string>)[path];
  return h ? `${path}?v=${h}` : path;
};

/** The same, for the pages' metadata (lib/site.ts). */
export const pictureUrl = v;

/** Every string with the spaces round it taken off: a stray one typed in the CMS moves nothing. */
const trimmed = <T,>(x: T): T =>
  (typeof x === "string" ? x.trim() : Array.isArray(x) ? x.map(trimmed) : x && typeof x === "object" ? Object.fromEntries(Object.entries(x).map(([k, y]) => [k, trimmed(y)])) : x) as T;

const wordsNow = () => trimmed({
  site: { name: raw.site.name, nav: raw.site.nav, hola: raw.site.hola, captions: raw.site.captions, seo: raw.site.seo },
  hero: { headline: raw.hero.headline },
  flight: { introCap: raw.flight.introCap, skillsCap: raw.flight.skillsCap },
  about: { headline: raw.about.headline, button: raw.about.button },
  services: { headline: raw.services.headline, eyebrow: raw.services.eyebrow, phone: raw.services.phone },
  worksText: raw.worksText,
  lively: { headline: raw.lively.headline, phoneLabel: raw.lively.phoneLabel },
  contact: raw.contact,
  gallery: { headline: raw.gallery.headline, phone: raw.gallery.phone, seo: raw.gallery.seo },
  detail: raw.detail,
  collect: raw.collect,
  notFound: raw.notFound,
});
type Words = ReturnType<typeof wordsNow>;

/**
 * The words set by hand on the pages: headlines, labels, buttons, tabs and
 * page titles. One key per CMS entry, the entry's own keys under it, so
 * `words.hero.headline.big1` is the field hero.headline.big1 of
 * design/site.yaml. `npm run cms:check` (before every build) stops a word
 * written in a component instead.
 */
export let words: Words = fromContent(wordsNow, (x) => (words = x));

/** The hero's own line. The About section's longer bio is `bio`. */
export let intro: { lead: string; quiet: string; rest: string } = fromContent(() => ({
  lead: `${raw.hero.intro.lead.trim()} `,
  quiet: raw.hero.intro.quiet.trim(),
  rest: ` ${raw.hero.intro.rest.trim()}`,
}), (x) => (intro = x));

export let bio: string = fromContent(() => raw.site.bio, (x) => (bio = x));

/** The picture in About, on both boards. */
export let about: { photo: string; photoAlt: string } = fromContent(() => ({ photo: v(raw.about.photo), photoAlt: raw.about.photoAlt }), (x) => (about = x));

/** The small portrait on the Works page (desktop only). */
export let worksPhoto: { photo: string; photoAlt: string } = fromContent(() => ({ photo: v(raw.gallery.photo), photoAlt: raw.gallery.photoAlt }), (x) => (worksPhoto = x));

export let nav: GoTo[] = fromContent(() => goTo("home"), (x) => (nav = x));

/**
 * What the flying posters in the hero carry. A poster picks up the next entry
 * each time it comes back round, while it is off frame.
 *
 * Each one carries a project thumbnail from /public/content/posters, cropped to the
 * sheet's own 1.545:1. The colour underneath is the Figma palette, and shows
 * only in the moment before that poster's artwork has decoded.
 */
/**
 * The deck that flies through the hero.
 *
 * A poster is its artwork. The flat green the frame carries is the designer
 * asking for a picture, not a colour to show when there is none — a sheet
 * with nothing on it is simply not drawn.
 */
export let posters: { title: string; image: string }[] = fromContent(() => raw.hero.items.map((p) => ({ ...p, image: v(p.image) })), (x) => (posters = x));

export let socials: { label: string; href: string }[] = fromContent(() => raw.site.socials, (x) => (socials = x));

export let email: string = fromContent(() => raw.site.email, (x) => (email = x));
/**
 * The address as the cards set it, in two lines cut at the name's last dot:
 * ngannguyen11 / .design@ on the desktop, ngannguyen11. / design@ on the
 * phone. A name with no dot is one line.
 */
export let emailLines: { desk: string[]; phone: string[] } = fromContent(() => {
  const name = `${email.split("@")[0]}@`;
  const dot = name.lastIndexOf(".");
  return dot > 0
    ? { desk: [name.slice(0, dot), name.slice(dot)], phone: [name.slice(0, dot + 1), name.slice(dot + 1)] }
    : { desk: [name], phone: [name] };
}, (x) => (emailLines = x));
export let zalo: string = fromContent(() => raw.site.zalo, (x) => (zalo = x));

/**
 * The services the section runs through, left to right.
 *
 * TO FILL THIS IN: open /keystatic → 03 · Services. The first one is the service the frame
 * is drawn with, so it is the one you see before the section starts moving.
 *
 * The section reads the length of this list and nothing else: the track, how
 * far it travels, how long it holds the page, and which column carries a rule
 * down its left side all follow from it. Three is what the storyboard draws —
 * the first in place, two arriving. A fourth adds one more pitch of travel and
 * walks the first one off the left edge, which is the point of the thing.
 *
 * `(service two)` and `(service three)` are placeholders standing in until you
 * have the real copy; they are deliberately conspicuous so neither of them
 * ships by accident.
 */
// Keystatic leaves an optional field out of the file when it is empty, so
// every optional field is read with a default here, never trusted to exist.
export let services: { title: string; body: string; image: string; alt: string }[] = fromContent(() => (raw.services.items as { title: string; body: string; image: string; alt?: string }[]).map((s) => ({
    ...s,
    image: v(s.image),
    alt: s.alt ?? "",
  })), (x) => (services = x));

/**
 * The projects the Works section runs through.
 *
 * TO FILL THIS IN: open /keystatic → Danh sách Project. The section reads the length of
 * this array, so adding or removing a project changes how far the carousel
 * runs, which image sits in which slot and what the row under the headline
 * says, with no other edit anywhere.
 *
 * `(year)`, `(type)`, `(intro)`… are placeholders standing in until you have
 * the real copy — they are deliberately conspicuous so none of them ships by
 * accident.
 *
 * Every project has its own page (09 · Detail): `href` is where VIEW and the
 * Works page's poster go, `/works/<slug>`. Its pictures are the Ảnh chi tiết
 * list, or the thumbnail while that list is empty.
 */
export type Work = {
  year: string;
  kind: string;
  title: string;
  /** The URL name of its page: the title, lower case, words joined by dashes. */
  slug: string;
  /** Its page. */
  href: string;
  image: string;
  intro: string;
  categories: string[];
  /** One line each. */
  scope: string[];
  skills: string[];
  /** The 16:9 pictures down its page, never empty. */
  gallery: string[];
  /**
   * The name in its two lines (Dòng 2 của tên): `head` stays in Moraic,
   * `tail` goes down a line and into Swear on the page transition to the
   * project (Figma 70:594). "Vietnam Dental" / "Care and Travel".
   */
  head: string;
  tail: string;
};

/**
 * Where a name goes down a line: the CMS's Dòng 2 when the name ends with it,
 * else its last word. A one-word name has no second line.
 */
export function splitName(title: string, tail?: string): { head: string; tail: string } {
  const t = title.trim().replace(/\s+/g, " ");
  const want = (tail ?? "").trim().replace(/\s+/g, " ");
  if (want && want.length < t.length && t.toLowerCase().endsWith(want.toLowerCase())) {
    const head = t.slice(0, t.length - want.length).trim();
    if (head) return { head, tail: t.slice(t.length - want.length) };
  }
  const cut = t.lastIndexOf(" ");
  return cut > 0 ? { head: t.slice(0, cut), tail: t.slice(cut + 1) } : { head: t, tail: "" };
}

export { slugOf } from "./slug";
import { slugOf } from "./slug";

/** A longText with one entry per line → the entries. */
const linesOf = (s: string | undefined) => (s ?? "").split("\n").map((l) => l.trim()).filter(Boolean);

type RawWork = {
  title: string; year: string; kind: string; image: string;
  intro?: string; categories?: string; scope?: string; skills?: string;
  gallery?: { image?: string }[]; tail?: string;
};
/** A list of pictures → their addresses, the empty rows left out. */
const listed = (l?: { image?: string }[]) => (l ?? []).map((g) => g.image).filter((x): x is string => !!x).map(v);

// Keystatic leaves an optional field out of the file when it is empty.
export let works: Work[] = fromContent(() => {
  const seen = new Map<string, number>();
  return (raw.works.items as RawWork[]).map((w) => {
    // Two projects with one name still get a page each.
    const base = slugOf(w.title);
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    const slug = n > 1 ? `${base}-${n}` : base;
    const image = v(w.image);
    const pictures = listed(w.gallery);
    return {
      year: w.year,
      kind: w.kind,
      title: w.title,
      slug,
      href: `/works/${slug}`,
      image,
      intro: (w.intro ?? "").trim(),
      categories: linesOf(w.categories),
      scope: linesOf(w.scope),
      skills: linesOf(w.skills),
      gallery: pictures.length ? pictures : [image],
      ...splitName(w.title, w.tail),
    };
  });
}, (x) => (works = x));

/**
 * One slide of the Collect page (/keystatic → Danh sách Collect). A list of
 * its own (owner, 2026-12-26: Project and Collect come from two sources):
 * nothing here is read from `works`, nor the reverse.
 */
export type CollectItem = {
  title: string;
  year: string;
  /** The month printed before the year ("12"), or "". */
  month: string;
  intro: string;
  categories: string[];
  scope: string[];
  /** The line beside the first small picture, or "". */
  note: string;
  /** The big paragraph (Đoạn chữ lớn), or "". */
  story: string;
  /** The live site's address, or "". */
  live: string;
  /** Ảnh Collect, the big portrait beside the copy. */
  poster: string;
  /** Ảnh Collect 2, or the first of `pictures`. */
  portrait: string;
  /** Ảnh theo khung, never empty: `picturesOf` in Collect.tsx says which frame takes which. */
  pictures: string[];
};

type RawCollect = {
  title: string; year: string; poster: string; month?: string;
  intro?: string; categories?: string; scope?: string; note?: string; story?: string; live?: string;
  portrait?: string | null; pictures?: { image?: string }[];
};

export let collectItems: CollectItem[] = fromContent(() => (raw.collectList.items as RawCollect[]).map((c) => {
  const poster = v(c.poster);
  const pictures = listed(c.pictures);
  return {
    title: c.title,
    year: c.year,
    month: (c.month ?? "").trim(),
    intro: (c.intro ?? "").trim(),
    categories: linesOf(c.categories),
    scope: linesOf(c.scope),
    note: (c.note ?? "").trim(),
    story: (c.story ?? "").trim(),
    live: (c.live ?? "").trim(),
    poster,
    portrait: c.portrait ? v(c.portrait) : pictures[0] ?? poster,
    pictures: pictures.length ? pictures : [poster],
  };
}), (x) => (collectItems = x));

/**
 * Where About's button goes (owner, 2026-12-23: GRADUATION PROJECT opens the
 * Mooni Mobile Application's own page): the project the CMS names in About ›
 * Button, whatever its place in the list. No project of that name: the button
 * opens the Works page, never nothing.
 */
let graduationWork: Work | undefined = fromContent(() => works.find((w) => w.slug === slugOf(words.about.button.project)), (x) => (graduationWork = x));
export let graduation: { href: string; pageName?: string; pageTail?: string } = fromContent(() => graduationWork
  ? { href: graduationWork.href, pageName: graduationWork.head, pageTail: graduationWork.tail }
  : { href: "/works" }, (x) => (graduation = x));

/** A project's number as the detail page prints it: 1 → "01". */
export const numberOf = (i: number) => String(i + 1).padStart(2, "0");
/** A picture's number inside project `i` (owner, 2026-12-26): "1.1", "1.2", "1.3". */
export const partOf = (i: number, n: number) => `${i + 1}.${n}`;

export let notes: {
  tone: "lime" | "cream";
  label: string;
  /** A line break here is a line break on the card. */
  title: string;
  body: string;
}[] = fromContent(() => raw.lively.items.map((n) => ({ ...n, tone: n.tone === "cream" ? "cream" : "lime" })), (x) => (notes = x));

/**
 * ExtraPoster's copy (/keystatic → 02 · ExtraPoster): the intro on the left
 * and the numbered list on the right, which come up as the posters run
 * through (lib/flightCopy.ts). The numbers are the list's order.
 */
export let flight: { intro: string; skills: string[] } = fromContent(() => ({
  intro: (raw.flight.intro ?? "").trim(),
  skills: (raw.flight.skills ?? []).map((s) => (s.title ?? "").trim()).filter(Boolean),
}), (x) => (flight = x));
