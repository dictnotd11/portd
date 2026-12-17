/**
 * Section heights, straight from the Figma frames.
 *
 * These live apart from the components because some sections are client
 * components, and Next will not let the server read a plain export out of a
 * client module — only render it.
 */
export const HEIGHTS = {
  hero: 800,
  flight: 817, // Port 2028 › Frame 5; DESK_FLIGHT.board.h in lib/flight.ts
  about: 817,
  services: 842,
  works: 989,
  lively: 788,
  contact: 723,
} as const;

export type SectionId = keyof typeof HEIGHTS;

/**
 * The sections that ship, in order. The stage height and every vertical
 * offset follow from this list.
 */
export const ACTIVE: SectionId[] = [
  "hero",
  "flight",
  "about",
  "services",
  "works",
  "lively",
  "contact",
];

