/**
 * Section heights, straight from the Figma frames.
 *
 * These live apart from the components because some sections are client
 * components, and Next will not let the server read a plain export out of a
 * client module — only render it.
 */
export const HEIGHTS = {
  hero: 800,
  about: 817,
  services: 842,
  works: 989,
  lively: 788,
  contact: 723,
} as const;

export type SectionId = keyof typeof HEIGHTS;

/**
 * The sections that actually ship.
 *
 * Everything else stays in components/sections/ — fully built, just not
 * mounted. Re-enable one by adding its id back to this list, in order; the
 * stage height and the vertical offsets follow automatically.
 *
 * Archived for now: about, services, works, lively, contact.
 */
export const ACTIVE: SectionId[] = ["hero"];

export const stageHeight = ACTIVE.reduce((h, id) => h + HEIGHTS[id], 0);
