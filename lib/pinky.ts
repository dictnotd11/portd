/**
 * Pinky — the mascot.
 *
 * The artwork and its behaviour come from the Rive file the design points at
 * (public/rive/hero-character.riv, artboard DICT_Artwork). Its script carries
 * an idle, a lean and a jump on pointer down, so once Pinky is on screen that
 * file drives her and this module stops interfering.
 *
 * What is built here is only the arrival the annotation asks for: a hole
 * opens, Pinky springs up out of it, growing evenly to size. The Rive canvas
 * is on screen the whole time — she rises from behind the hole rather than
 * being swapped in afterwards, so there is no seam to see.
 */

/**
 * The arrival is hand-animated on the standalone character SVG the design
 * exports (public/figma/pinky-body.svg) rather than on the Rive canvas: an SVG
 * scales cleanly from nothing, a canvas does not, and keeping the body apart
 * from its shadow lets the shadow behave like a shadow while she is airborne.
 *
 * Once she has landed the Rive file takes over. The handover is a straight
 * swap between two drawings of the same artwork at the same pose, aligned by
 * the numbers below, so there is nothing to see.
 */

/** Measured off the artboard: its size, and where the body sits in it. */
export const ART = { w: 545, h: 421 } as const;
/** The body alone — no shadow — inside that artboard, at its rest pose. */
export const RIVE_BODY = { x: 134, y: 70, w: 272, h: 258 } as const;

/** The standalone character asset, as the design exports it. */
export const BODY = { w: 158, h: 144 } as const;

/** The shadow ellipse in the design — the ground, so where the hole goes. */
export const GROUND = { cx: 105.457, cy: 133.745, rx: 56.25, ry: 14.63 } as const;

/** The width the design draws Pinky at, shadow included. */
export const DESIGN_W = 163;

export type PinkyTuning = {
  /** Seconds before the hole opens. */
  delay: number;
  /** How long the hole takes to open. */
  holeOpen: number;
  /** How wide the hole gets, against the shadow it stands in for. */
  holeScale: number;
  /** How long Pinky takes to come up. */
  rise: number;
  /** How far below she starts, as a fraction of her height. */
  riseFrom: number;
  /** The size she starts at. */
  startScale: number;
  /** Overshoot on the way up. 0 is a plain ease, 2 is a real spring. */
  overshoot: number;
  /** How long the hole takes to close once she is up. */
  holeClose: number;
  /** How much of the rise is still left when the hole starts closing. */
  closeOverlap: number;
  /** Squash on landing. 0 is none. */
  squash: number;
  /** Seconds the swap from the drawn arrival to the Rive file takes. */
  handoff: number;
};

export const DEFAULT_PINKY: PinkyTuning = {
  delay: 0.58,
  holeOpen: 0.34,
  holeScale: 1,
  rise: 0.78,
  riseFrom: 0.85,
  startScale: 0.18,
  overshoot: 1.5,
  holeClose: 0.42,
  closeOverlap: 0.35,
  squash: 0.12,
  handoff: 0.12,
};

export const PINKY_RANGE: Record<keyof PinkyTuning, [number, number, number]> = {
  delay: [0, 3, 0.02],
  holeOpen: [0.05, 1.5, 0.02],
  holeScale: [0.3, 2, 0.05],
  rise: [0.2, 2.5, 0.02],
  riseFrom: [0, 2, 0.05],
  startScale: [0, 1, 0.01],
  overshoot: [0, 3, 0.1],
  holeClose: [0.05, 1.5, 0.02],
  closeOverlap: [0, 1, 0.05],
  squash: [0, 0.4, 0.01],
  handoff: [0, 0.6, 0.01],
};
