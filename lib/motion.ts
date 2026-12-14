/**
 * Motion tokens. Every animation on the site pulls its timing from here, so
 * the whole page shares one rhythm.
 */
export const DUR = {
  /** display type — the slowest thing on screen */
  display: 1.1,
  /** supporting type */
  text: 0.72,
  /** micro type, labels, captions */
  micro: 0.5,
  /** hover and other direct responses */
  react: 0.28,
} as const;

export const EASE = {
  /** the house ease — used for almost every entrance */
  out: "power3.out",
  /** things that settle with a little weight */
  settle: "power2.out",
  /** a physical object gliding; no acceleration */
  glide: "none",
} as const;

export const STAGGER = {
  word: 0.055,
  line: 0.09,
  group: 0.07,
} as const;

/** How long after the previous group a reveal group starts. */
export const BEAT = 0.18;

/**
 * How far below its mask a split word or line starts, as a share of its own
 * height. The masks reach about half an em past the box — the brackets of the
 * italic parentheticals hang that far below the baseline — so the type is never
 * clipped at rest (see .revealWord-mask in globals.css), so a piece has to
 * start further down than its own height to be out of sight.
 */
export const CLEAR = 155;

/**
 * The same for a block lifted whole from behind its own lower edge, whose
 * mask is let down half an em below a baseline-trimmed box — which on the
 * smallest type is most of the box again.
 */
export const CLEAR_LIFT = 185;

export function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
