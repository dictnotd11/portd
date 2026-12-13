/**
 * The mobile board.
 *
 * Its own composition, measured off frame 17:178 — 390 wide — and not a
 * reflow of the desktop one. The heights are the frame's own, so the stage
 * is exactly as tall as the design and every section sits where it is drawn.
 */
export const M_HEIGHTS = {
  hero: 780,
  about: 780,
  services: 780,
  projects: 701.91,
  showcase: 800,
  skill: 800,
  footer: 800,
} as const;

export type MSectionId = keyof typeof M_HEIGHTS;

export const M_ACTIVE: MSectionId[] = [
  "hero",
  "about",
  "services",
  "projects",
  "showcase",
  "skill",
  "footer",
];

export const M_WIDTH = 390;
export const mStageHeight = M_ACTIVE.reduce((h, id) => h + M_HEIGHTS[id], 0);

/** Where each section starts on the board. */
export function mLayout(): { id: MSectionId; top: number }[] {
  let top = 0;
  return M_ACTIVE.map((id) => {
    const at = top;
    top += M_HEIGHTS[id];
    return { id, top: at };
  });
}
