// A project's URL name. Its own module so the CMS can use it without loading the site's content.

/** "Mooni Mobile Application" → "mooni-mobile-application" (Vietnamese marks dropped). */
export const slugOf = (title: string) =>
  title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .replace(/['’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "project";
