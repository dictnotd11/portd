// All copy for the site lives here — edit this file to change the page.

/** The hero's own line. The About section's longer bio is `bio`. */
export const intro = {
  lead: "Dict ",
  quiet: "(aka Ngan)",
  rest: " is an UIUX Designer with huge love for clean visual, micro-interaction and user-centric product for end-users.",
};

export const bio =
  "I am pursuing a Master's degree in Applied Fine Arts at Van Lang University, right after graduation. Based in Graphic Design, loving tech solution so much that bridge me to an UI/UX Designer.";

export const nav: { label: string; href: string; state: "active" | "inactive" }[] = [
  { label: "Home", href: "#home", state: "active" },
  { label: "archive", href: "#works", state: "inactive" },
  { label: "Works", href: "#works", state: "inactive" },
];

/**
 * What the flying posters in the hero carry. A poster picks up the next entry
 * each time it comes back round, while it is off frame.
 *
 * Each one carries a project thumbnail from /public/posters, cropped to the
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
export const posters: { title: string; image: string }[] = [
  { title: "Mooni — web", image: "/posters/mooni-web.webp" },
  { title: "Corelia", image: "/posters/corelia.webp" },
  { title: "UpYouth", image: "/posters/upyouth.webp" },
  { title: "Phe La", image: "/posters/phe-la.webp" },
  { title: "OneApp", image: "/posters/oneapp.webp" },
  { title: "Mooni — app", image: "/posters/mooni-app.webp" },
];

export const socials = [
  { label: "figma", href: "https://www.figma.com/@dictnotd" },
  { label: "linkedin", href: "https://www.linkedin.com/in/ngannguyendesign/" },
  { label: "facebook", href: "https://www.facebook.com/nghongngan203/" },
];

export const email = "ngannguyen11.design@gmail.com";
export const zalo = "or Zalo (0966554446)";

/**
 * The services the section runs through, left to right.
 *
 * TO FILL THIS IN: edit `title` and `body` on each entry, and point `image`
 * at the picture that belongs with it. The first one is the service the frame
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
export const services: { title: string; body: string; image: string; alt: string }[] = [
  {
    title: "E-commerce Platforms",
    body: "Combining creativity with data-driven insights to develop engaging digital products. Passionate about integrating user feedback into iterative design processes.",
    image: "/figma/work-tall.png",
    alt: "Mooni billboard campaign",
  },
  {
    title: "(service two)",
    body: "Combining creativity with data-driven insights to develop engaging digital products. Passionate about integrating user feedback into iterative design processes.",
    image: "/figma/work-tall.png",
    alt: "",
  },
  {
    title: "(service three)",
    body: "Combining creativity with data-driven insights to develop engaging digital products. Passionate about integrating user feedback into iterative design processes.",
    image: "/figma/work-tall.png",
    alt: "",
  },
];

/**
 * The projects the Works section runs through.
 *
 * TO FILL THIS IN: edit the three strings on each line below — `year`, `kind`
 * and `title`. Nothing else needs touching. The section reads the length of
 * this array, so adding or removing a project changes how far the carousel
 * runs, which image sits in which slot and what the row under the headline
 * says, with no other edit anywhere.
 *
 * `(year)` and `(type)` are placeholders standing in until you have the real
 * copy — they are deliberately conspicuous so none of them ships by accident.
 * `image` points at the thumbnails already in /public/posters; `href` is where
 * VIEW goes, and `#` keeps it inert until there is a case study to link to.
 */
export const works: {
  year: string;
  kind: string;
  title: string;
  href: string;
  image: string;
}[] = [
  { year: "2026",   kind: "(type)", title: "Mooni Mobile Application", href: "#", image: "/posters/mooni-app.webp" },
  { year: "2026",   kind: "(type)", title: "Mooni Website",            href: "#", image: "/posters/mooni-web.webp" },
  { year: "2026",   kind: "(type)", title: "Corelia",                  href: "#", image: "/posters/corelia.webp" },
  { year: "2025",   kind: "(type)", title: "Phe La",                   href: "#", image: "/posters/phe-la.webp" },
  { year: "(year)", kind: "(type)", title: "OneApp",                   href: "#", image: "/posters/oneapp.webp" },
  { year: "(year)", kind: "(type)", title: "UpYouth",                  href: "#", image: "/posters/upyouth.webp" },
];

export const notes = [
  { tone: "lime" as const, label: "This is my core", title: "Website, Apps Responsive", body: bio },
  { tone: "cream" as const, label: "This is my core", title: "Website, Apps Responsive", body: bio },
  { tone: "lime" as const, label: "My partner", title: "Best everyday partner: Codex", body: bio },
  { tone: "cream" as const, label: "My partner", title: "Best everyday partner: Codex", body: bio },
];
