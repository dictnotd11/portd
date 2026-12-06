/**
 * Poster geometry for the hero.
 *
 * The two green shapes in the Figma hero are the same poster at two moments of
 * its flight — already warped for perspective. Their path data has an
 * identical command sequence (M L C L C C Z = 12 points), so one can be
 * interpolated into the other point by point. That interpolation *is* the
 * perspective change; no morph plugin needed.
 *
 * Everything below lives in hero space (1440 x 800).
 */

type Pt = [number, number];

/** Where the poster frame sits inside the hero. */
const FRAME: Pt = [610, 70];

/** Shape at the first design position (Figma "Vector 4"). */
const SHAPE_A: Pt[] = [
  [534.687, 214.462],
  [319.452, 169.689],
  [194.517, 243.623], [191.28, 417.001], [210.899, 483.436],
  [436.945, 544.374],
  [431.025, 523.233], [422.538, 469.816], [439.416, 379.891],
  [456.388, 289.462], [511.918, 232.18], [534.687, 214.462],
];
/** Tight bounding-box centre of SHAPE_A, from Figma. */
const CENTER_A: Pt = [404.057, 355.112];

/** Shape at the second design position (Figma "Vector 3"). */
const SHAPE_B: Pt[] = [
  [972.228, 166.518],
  [789.724, 43.9485],
  [646.14, 65.3612], [577.816, 224.742], [570.958, 293.673],
  [757.386, 435.29],
  [759.867, 413.476], [772.132, 360.798], [821.648, 283.859],
  [871.441, 206.489], [944.461, 174.352], [972.228, 166.518],
];
const CENTER_B: Pt = [932.293, 231.726];

/** Both shapes moved so their bounding-box centre sits on the origin. */
const LOCAL_A: Pt[] = SHAPE_A.map(([x, y]) => [x - CENTER_A[0], y - CENTER_A[1]]);
const LOCAL_B: Pt[] = SHAPE_B.map(([x, y]) => [x - CENTER_B[0], y - CENTER_B[1]]);

/** The circle the posters travel on, fitted through both design positions. */
export const ARC = {
  cx: 1448.6,
  cy: 1093.05,
  r: 796.85,
  /** degrees; start is below the hero, end is past the right edge */
  from: 183.2,
  to: 302.63,
} as const;

/** Progress at which a poster sits exactly where the design puts it. */
export const AT_A = 0.45;
export const AT_B = AT_A + 1 / 3;

/** Three posters, one third of the arc apart, so two are always in frame. */
export const COUNT = 3;
/** A new poster enters every INTERVAL seconds. */
export const INTERVAL = 3;
export const CYCLE = INTERVAL * COUNT;

export const OFFSETS = Array.from({ length: COUNT }, (_, i) => (AT_A + i / COUNT) % 1);

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Centre of the poster at progress p, in hero space. */
export function pointAt(p: number): Pt {
  const deg = lerp(ARC.from, ARC.to, p);
  const rad = (deg * Math.PI) / 180;
  return [ARC.cx + ARC.r * Math.cos(rad), ARC.cy + ARC.r * Math.sin(rad)];
}

/**
 * Size multiplier along the flight. It is exactly 1 at both design positions —
 * the size difference between them is carried by the shapes themselves — and
 * falls away behind and grows in front, which is what reads as distance.
 */
export function scaleAt(p: number): number {
  if (p <= AT_A) return lerp(0.42, 1, p / AT_A);
  if (p <= AT_B) return 1;
  return lerp(1, 1.42, (p - AT_B) / (1 - AT_B));
}

/**
 * A poster is only in the air once it has cleared the headline, and it is gone
 * again before it reaches the right edge, so a sheet is never seen appearing
 * or vanishing mid-frame.
 */
export function opacityAt(p: number): number {
  if (p < 0.14) return 0;
  if (p < 0.2) return (p - 0.14) / 0.06;
  if (p > 0.9) return Math.max(0, (1 - p) / 0.1);
  return 1;
}

/** The air catching the sheet as it rises into frame. */
export function gustAt(p: number): number {
  const d = (p - 0.24) / 0.1;
  return Math.exp(-d * d);
}

/**
 * Build the poster outline at progress p.
 *
 * `flutter` is the running time in seconds; it ripples the outline so the
 * sheet reads as something thin moving through air. `gust` briefly multiplies
 * that ripple — used when a poster changes, so the swap lands as a flick of
 * the sheet rather than a cut.
 */
export function pathAt(p: number, flutter: number, seed: number, gust = 0): string {
  const m = clamp((p - AT_A) / (AT_B - AT_A), 0, 1.3);
  const s = scaleAt(p);
  const [cx, cy] = pointAt(p);
  const amp = 3.4 * (1 + gust * 2.2);

  const pts: Pt[] = LOCAL_A.map(([ax, ay], i) => {
    const [bx, by] = LOCAL_B[i];
    const wob = i * 0.9 + seed;
    const x = lerp(ax, bx, m) + amp * Math.sin(flutter * 1.7 + wob);
    const y = lerp(ay, by, m) + amp * Math.cos(flutter * 1.45 + wob * 0.8);
    return [cx + x * s, cy + y * s];
  });

  const n = (v: number) => Math.round(v * 100) / 100;
  const P = (i: number) => `${n(pts[i][0])} ${n(pts[i][1])}`;
  return (
    `M${P(0)}L${P(1)}` +
    `C${P(2)} ${P(3)} ${P(4)}` +
    `L${P(5)}` +
    `C${P(6)} ${P(7)} ${P(8)}` +
    `C${P(9)} ${P(10)} ${P(11)}Z`
  );
}

/** Axis-aligned box of the outline, for placing poster artwork inside it. */
export function boxAt(p: number): { x: number; y: number; w: number; h: number } {
  const m = clamp((p - AT_A) / (AT_B - AT_A), 0, 1.3);
  const s = scaleAt(p);
  const [cx, cy] = pointAt(p);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  LOCAL_A.forEach(([ax, ay], i) => {
    const [bx, by] = LOCAL_B[i];
    const x = cx + lerp(ax, bx, m) * s;
    const y = cy + lerp(ay, by, m) * s;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  });
  const pad = 24 * s;
  return { x: x0 - pad, y: y0 - pad, w: x1 - x0 + pad * 2, h: y1 - y0 + pad * 2 };
}

export { FRAME };
