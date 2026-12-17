/**
 * Pinky — the mascot.
 *
 * She is the Rive file the design points at (public/rive/hero-character.riv,
 * artboard DICT_Artwork) and nothing else: it carries her idle and the
 * pointer interaction, and it draws her own shadow. What is kept here is only
 * what the page needs in order to put that artboard where the design puts the
 * character.
 */

/** Measured off the artboard: its size, and where the body sits in it. */
export const ART = { w: 545, h: 421 } as const;
/** The body alone — no shadow — inside that artboard, at its rest pose. */
export const RIVE_BODY = { x: 134, y: 70, w: 272, h: 258 } as const;

/** The body as the design draws it, which is what the artboard is fitted to. */
export const BODY = { w: 158, h: 144 } as const;

/** The width the design draws Pinky at, shadow included. */
export const DESIGN_W = 163;

/**
 * Resolves once a Rive Pinky has drawn her first frame on the page. The
 * preloader (components/Preloader.tsx) lands its own drawing of her on the
 * Hero's Pinky and hands over only once the file is there to take over.
 */
let readyNow: (() => void) | null = null;
const ready: Promise<void> =
  typeof window === "undefined" ? Promise.resolve() : new Promise<void>((r) => (readyNow = r));
export const pinkyReady = () => ready;
export function markPinkyReady() {
  readyNow?.();
  readyNow = null;
}
