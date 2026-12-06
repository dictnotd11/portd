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

export function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}
