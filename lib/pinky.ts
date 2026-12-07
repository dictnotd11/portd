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

/** Measured off the artboard: its size, and where the character sits in it. */
export const ART = { w: 545, h: 421, inkX: 131, inkY: 71, inkW: 287, inkH: 267 } as const;

/** The shadow ellipse in the design SVG — the ground, so where the hole goes. */
export const GROUND = { cx: 105.457, cy: 133.745, rx: 56.25, ry: 14.63 } as const;

/** The width the design draws Pinky at. */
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
};
