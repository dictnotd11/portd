import { tokens } from "./tokens";

/**
 * The motion tokens under the names the code has always used. The values
 * live in design/tokens.json; this only gives them their short names.
 */
const m = tokens.motion;

export const DUR = {
  /** display type — the slowest thing on screen */
  display: m.duration.display,
  /** supporting type */
  text: m.duration.text,
  /** micro type, labels, captions */
  micro: m.duration.micro,
  /** hover and other direct responses */
  react: m.duration.react,
} as const;

export const EASE = {
  /** the house ease — used for almost every entrance */
  out: m.ease.out,
  /** things that settle with a little weight */
  settle: m.ease.settle,
  /** a physical object gliding; no acceleration */
  glide: m.ease.glide,
} as const;

export const STAGGER = {
  word: m.stagger.word,
  line: m.stagger.line,
  group: m.stagger.group,
} as const;

/** How long after the previous group a reveal group starts. */
export const BEAT = m.beat;

/** How far below its mask a split word or line starts, as a share of its height. */
export const CLEAR = m.mask.clear;

/** The same for a block lifted whole from behind its own lower edge. */
export const CLEAR_LIFT = m.mask.clearLift;

export function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
