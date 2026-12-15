import { tokens } from "./tokens";

/**
 * Everything about the poster flight that is a judgement call rather than a
 * measurement. The numbers taken off the design — the silhouette, the arc, the
 * spin rate — are not here; they live in posters.ts and are not for tuning.
 *
 * Open /lab to move these with sliders against a live hero, then paste the
 * block it gives you back over DEFAULT_TUNING.
 */
export type PosterTuning = {
  /** How far the travelling wave swings the sheet's tangent, in radians. */
  waveAmp: number;
  /** Roughly how many wave crests sit on the sheet at once. */
  waveK: number;
  /** How fast the wave runs from the leading edge to the trailing one. */
  waveSpeed: number;
  /** Higher values keep the leading edge calmer and throw the tail about more. */
  waveRamp: number;
  /** How much the 66.5-degree bend of the design breathes, as a fraction. */
  bendBreath: number;
  /** How quickly it breathes. */
  bendSpeed: number;
  /** How far the sheet turns away from the viewer, in radians. */
  tiltAmp: number;
  /** How quickly it turns. */
  tiltSpeed: number;
  /** How much the wave twists single cross-sections edge-on. */
  tiltRipple: number;
  /** A little unsteadiness on top of the spin the design fixes, in radians. */
  spinWobble: number;
  /** Seconds the deformation takes to come up from the design's own shape. */
  settleIn: number;
  /** Size at the far end of the arc and at the near end; 1 at both design marks. */
  scaleBack: number;
  scaleFront: number;
};

const W = tokens.motion.posters.wave;
/** The paper's movement: design tokens, live-tunable on /lab. */
export const DEFAULT_TUNING: PosterTuning = {
  waveAmp: W.amp,
  waveK: W.k,
  waveSpeed: W.speed,
  waveRamp: W.ramp,
  bendBreath: W.bendBreath,
  bendSpeed: W.bendSpeed,
  tiltAmp: W.tiltAmp,
  tiltSpeed: W.tiltSpeed,
  tiltRipple: W.tiltRipple,
  spinWobble: W.spinWobble,
  settleIn: W.settleIn,
  scaleBack: W.scaleBack,
  scaleFront: W.scaleFront,
};

export const TUNING_RANGE: Record<keyof PosterTuning, [number, number, number]> = {
  waveAmp: [0, 0.9, 0.01],
  waveK: [0.4, 4, 0.05],
  waveSpeed: [0, 6, 0.05],
  waveRamp: [0.2, 4, 0.05],
  bendBreath: [0, 0.8, 0.01],
  bendSpeed: [0, 3, 0.01],
  tiltAmp: [0, 1.5, 0.01],
  tiltSpeed: [0, 2, 0.01],
  tiltRipple: [0, 1.2, 0.01],
  spinWobble: [0, 0.3, 0.005],
  settleIn: [0, 5, 0.1],
  scaleBack: [0.1, 1, 0.01],
  scaleFront: [1, 2.5, 0.01],
};
