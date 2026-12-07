// All copy for the site lives here — edit this file to change the page.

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
export const posters: { title: string; color?: string; image?: string }[] = [
  { title: "Mooni — web", color: "#1AE000", image: "/posters/mooni-web.webp" },
  { title: "Corelia", color: "#BDEF9B", image: "/posters/corelia.webp" },
  { title: "UpYouth", color: "#F6E3A6", image: "/posters/upyouth.webp" },
  { title: "Phe La", color: "#1AE000", image: "/posters/phe-la.webp" },
  { title: "OneApp", color: "#BDEF9B", image: "/posters/oneapp.webp" },
  { title: "Mooni — app", color: "#F6E3A6", image: "/posters/mooni-app.webp" },
];

export const socials = [
  { label: "figma", href: "https://figma.com" },
  { label: "linkedin", href: "https://linkedin.com" },
  { label: "facebook", href: "https://facebook.com" },
];

export const email = "ngannguyen11.design@gmail.com";
export const zalo = "or Zalo (0966554446)";

export const services = [
  {
    title: "E-commerce Platforms",
    body: "Combining creativity with data-driven insights to develop engaging digital products. Passionate about integrating user feedback into iterative design processes.",
  },
];

export const works = [
  {
    year: "2026",
    kind: "UI/UX",
    title: "Mooni Mobile Application",
    href: "#",
    image: "/figma/work-small.png",
  },
];

export const notes = [
  { tone: "lime" as const, label: "This is my core", title: "Website, Apps Responsive", body: bio },
  { tone: "cream" as const, label: "This is my core", title: "Website, Apps Responsive", body: bio },
  { tone: "lime" as const, label: "My partner", title: "Best everyday partner: Codex", body: bio },
  { tone: "cream" as const, label: "My partner", title: "Best everyday partner: Codex", body: bio },
];
