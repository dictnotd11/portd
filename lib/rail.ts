/**
 * The rail on the Works page: the poster deck of the hero, run as a picker.
 *
 * WHAT THE DESIGN DRAWS
 * The three green sheets on each Works frame are the hero's own sheet, the
 * silhouette in lib/posters.ts, standing in three places (fitted by script,
 * IoU 0.82–0.94; all three at about the same turn). The big one in the middle
 * is the project being looked at; the next one waits on one side, the last
 * one went out on the other.
 *
 * THE AXIS
 * The sheets do not travel in a straight line between those places. They fly
 * along an axis: on the desktop the line the owner drew over the frame
 * (Vector 5632, an S that comes down from above the board in a hook, runs
 * through all three sheets and leaves past the bottom right). The deck rises
 * along it: a project comes up from the bottom right, stands in the middle,
 * and goes out through the hook at the top.
 *
 * A sheet's position on the rail is a number u: 0 is the middle slot, +1 the
 * next, -1 the previous, ±2 a place off the screen found by walking the axis.
 * u is turned into a distance along the axis, so the sheet always rides the
 * curve. Along it:
 *   · its turn follows the axis's direction, so it swings round the hook
 *     rather than sliding through it;
 *   · its bend follows the axis's curvature: it curls into a tight turn and
 *     flattens on a straight;
 *   · at each slot both corrections hand back exactly to the frame: where the
 *     designed sheet sits a little off the line, or at its own turn, that
 *     difference is carried smoothly from slot to slot, so standing still the
 *     page is the Figma frame.
 */
import { DEFAULT_TUNING } from "./posterTuning";
import { type Place, SHEET, sheetAt } from "./posters";
import { tokens } from "./tokens";

/** One cubic Bézier: from, control, control, to. */
type Seg = [number, number, number, number, number, number, number, number];

export type RailPath = {
  /** The board, in its own design pixels. */
  board: { w: number; h: number };
  /** Next (+1), current (0), previous (-1), as fitted to the frame. */
  slots: { next: Place; current: Place; prev: Place };
  /** The flight axis, running from the way out (previous) to the way in (next). */
  axis: Seg[];
  /**
   * How far round the board the screen can show beyond it, in board pixels:
   * a window wider or taller than the board's own proportions. A sheet is off
   * stage only once it is past this.
   */
  margin: { x: number; y: number };
  /**
   * How the board meets a window too short for it while the page is held.
   * scale: shrunk about its middle until it fits (the desktop, as the home
   * page's held sections are). pin: kept at full size, the page scrolls down
   * to the board's bottom edge and holds there (the phone).
   */
  fit: "scale" | "pin";
};

/** Vector 5632 as Figma exports it, and where that drawing sits on frame 39:140. */
const DRAWN = [
  [57.7736, 2.19964, 16.4402, 40.533, -41.4264, 148.7, 57.7736, 274.7],
  [57.7736, 274.7, 181.774, 432.2, 435.774, 438.2, 426.774, 924.7],
  [426.774, 924.7, 419.574, 1313.9, 796.774, 1608.2, 986.274, 1706.7],
];
const DRAWN_AT = { x: 800.18, y: -274.22 };
const DESK_AXIS = DRAWN.map((g) => g.map((v, i) => v + (i % 2 ? DRAWN_AT.y : DRAWN_AT.x)) as Seg);

/**
 * The desktop axis carried onto another board's three sheets: turned, scaled
 * and moved by the similarity that best lays the desktop's slots on that
 * board's (least squares). The S and its hook keep their shape.
 */
function carried(segs: Seg[], from: Place[], to: Place[]): Seg[] {
  const n = from.length;
  const fx = from.reduce((a, p) => a + p.x, 0) / n, fy = from.reduce((a, p) => a + p.y, 0) / n;
  const tx = to.reduce((a, p) => a + p.x, 0) / n, ty = to.reduce((a, p) => a + p.y, 0) / n;
  // k = Σ conj(a)·b / Σ |a|², with points as complex numbers about their centres.
  let re = 0, im = 0, aa = 0;
  for (let i = 0; i < n; i++) {
    const ax = from[i].x - fx, ay = from[i].y - fy, bx = to[i].x - tx, by = to[i].y - ty;
    re += ax * bx + ay * by;
    im += ax * by - ay * bx;
    aa += ax * ax + ay * ay;
  }
  const kr = re / aa, ki = im / aa;
  return segs.map((g) => {
    const o = [...g] as Seg;
    for (let j = 0; j < 8; j += 2) {
      const x = g[j] - fx, y = g[j + 1] - fy;
      o[j] = tx + x * kr - y * ki;
      o[j + 1] = ty + x * ki + y * kr;
    }
    return o;
  });
}

const DESK_SLOTS: RailPath["slots"] = {
  // Fitted to frame 39:140 (Vector 5629, 5630, 5631).
  next: { x: 1202.9, y: 824.21, spin: 1.0561, scale: 1.1829 },
  current: { x: 1091.19, y: 441.18, spin: 1.0656, scale: 1.5065 },
  prev: { x: 847.28, y: 41.29, spin: 1.1135, scale: 1.0879 },
};
const PHONE_SLOTS: RailPath["slots"] = {
  // Fitted to frame 39:416 (Group 2147203215).
  next: { x: -54.48, y: 445.59, spin: 1.1061, scale: 0.6545 },
  current: { x: 215.92, y: 407.78, spin: 1.0657, scale: 0.7447 },
  prev: { x: 386.92, y: 305.22, spin: 0.851, scale: 0.3099 },
};

export const DESK_RAIL: RailPath = {
  board: { w: 1440, h: 800 },
  slots: DESK_SLOTS,
  axis: DESK_AXIS,
  margin: { x: 0, y: tokens.motion.rail.desktopMargin },
  fit: "scale",
};

export const PHONE_RAIL: RailPath = {
  board: { w: 390, h: 839 },
  slots: PHONE_SLOTS,
  // No line is drawn on the phone frame, so the phone flies the desktop's:
  // the same S, turned onto the phone's sheets (0.54×, 96°, within 39 px of
  // all three), its hook out past the small sheet at the upper right.
  axis: carried(
    DESK_AXIS,
    [DESK_SLOTS.prev, DESK_SLOTS.current, DESK_SLOTS.next],
    [PHONE_SLOTS.prev, PHONE_SLOTS.current, PHONE_SLOTS.next],
  ),
  margin: { x: tokens.motion.rail.phoneMarginX, y: tokens.motion.rail.phoneMarginY },
  fit: "pin",
};

// --- the axis as a table -------------------------------------------------

type Table = { x: Float64Array; y: Float64Array; s: Float64Array };

/** The axis sampled densely, measured along its length, carried on straight past both ends. */
function tabulate(segs: Seg[]): Table {
  const xs: number[] = [], ys: number[] = [];
  for (const [x0, y0, a, b, c, d, x1, y1] of segs) {
    for (let i = 0; i < 160; i++) {
      const t = i / 160, m = 1 - t;
      xs.push(m * m * m * x0 + 3 * m * m * t * a + 3 * m * t * t * c + t * t * t * x1);
      ys.push(m * m * m * y0 + 3 * m * m * t * b + 3 * m * t * t * d + t * t * t * y1);
    }
  }
  const last = segs[segs.length - 1];
  xs.push(last[6]); ys.push(last[7]);
  // Straight on past each end, far enough for any window.
  const run = (fromX: number, fromY: number, dx: number, dy: number) => {
    const k = Math.hypot(dx, dy) || 1;
    return Array.from({ length: 400 }, (_, j) => [fromX + (dx / k) * 8 * (j + 1), fromY + (dy / k) * 8 * (j + 1)]);
  };
  const head = run(xs[0], ys[0], xs[0] - xs[4], ys[0] - ys[4]).reverse();
  const n = xs.length;
  const tail = run(xs[n - 1], ys[n - 1], xs[n - 1] - xs[n - 5], ys[n - 1] - ys[n - 5]);
  const X = [...head.map((p) => p[0]), ...xs, ...tail.map((p) => p[0])];
  const Y = [...head.map((p) => p[1]), ...ys, ...tail.map((p) => p[1])];
  const S = new Float64Array(X.length);
  for (let i = 1; i < X.length; i++) S[i] = S[i - 1] + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1]);
  return { x: Float64Array.from(X), y: Float64Array.from(Y), s: S };
}

function pointOn(T: Table, s: number): [number, number] {
  const S = T.s, n = S.length;
  if (s <= 0) return [T.x[0], T.y[0]];
  if (s >= S[n - 1]) return [T.x[n - 1], T.y[n - 1]];
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (S[mid] <= s) lo = mid; else hi = mid; }
  const t = (s - S[lo]) / (S[hi] - S[lo] || 1);
  return [T.x[lo] + (T.x[hi] - T.x[lo]) * t, T.y[lo] + (T.y[hi] - T.y[lo]) * t];
}

/** Direction of travel at s, in radians. */
function headingOn(T: Table, s: number) {
  const [x0, y0] = pointOn(T, s - 10), [x1, y1] = pointOn(T, s + 10);
  return Math.atan2(y1 - y0, x1 - x0);
}

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** How sharply the axis turns at s, in radians per board pixel. */
function curvatureOn(T: Table, s: number) {
  const H = 36;
  return wrap(headingOn(T, s + H) - headingOn(T, s - H)) / (2 * H);
}

function nearestOn(T: Table, x: number, y: number) {
  let best = 0, bd = Infinity;
  for (let i = 0; i < T.s.length; i++) {
    const d = (T.x[i] - x) ** 2 + (T.y[i] - y) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return T.s[best];
}

// --- the rail ----------------------------------------------------------------

type Knots = {
  table: Table;
  s: number[];      // distance along the axis, u = -2 … +2
  dx: number[];     // how far the designed sheet sits off the line
  dy: number[];
  turn: number[];   // the designed sheet's turn against the axis's direction
  scale: number[];
  curl: number[];   // the bend the axis asks for at each knot, so slots hold the design's
};

const C = tokens.motion.rail.curve;
/** The bend the axis asks of a sheet of this size at s, as a fraction of the design's. */
const curlAt = (T: Table, s: number, scale: number) => C.bend * curvatureOn(T, s) * (SHEET.length / 2) * scale;

function offStage(at: Place, path: RailPath) {
  const s = sheetAt(at, 0, 0, 0, DEFAULT_TUNING);
  const { w, h } = path.board;
  const { x: mx, y: my } = path.margin;
  return s.x > w + mx || s.x + s.w < -mx || s.y > h + my || s.y + s.h < -my;
}

const KNOTS = new WeakMap<RailPath, Knots>();
function knotsOf(path: RailPath): Knots {
  const hit = KNOTS.get(path);
  if (hit) return hit;
  const T = tabulate(path.axis);
  const { prev, current, next } = path.slots;
  const slot = (p: Place) => {
    const s = nearestOn(T, p.x, p.y);
    const [ax, ay] = pointOn(T, s);
    return { s, dx: p.x - ax, dy: p.y - ay, turn: wrap(p.spin - headingOn(T, s)), scale: p.scale };
  };
  const P = slot(prev), M = slot(current), N = slot(next);

  // Walk on past an end slot, away from the middle, until the sheet is off stage.
  const walk = (end: typeof P, dir: -1 | 1) => {
    const pitch = Math.abs(end.s - M.s) || 1;
    for (let d = 20; d < 6000; d += 10) {
      const s = end.s + dir * d;
      const scale = end.scale * Math.pow(end.scale / M.scale, d / pitch);
      const [ax, ay] = pointOn(T, s);
      const at = { x: ax + end.dx, y: ay + end.dy, spin: headingOn(T, s) + end.turn, scale };
      if (offStage(at, path)) {
        const s2 = s + dir * 60;
        return { s: s2, dx: end.dx, dy: end.dy, turn: end.turn, scale: end.scale * Math.pow(end.scale / M.scale, (d + 60) / pitch) };
      }
    }
    return { ...end, s: end.s + dir * 6000 };
  };
  const all = [walk(P, -1), P, M, N, walk(N, 1)];
  const k: Knots = {
    table: T,
    s: all.map((a) => a.s),
    dx: all.map((a) => a.dx),
    dy: all.map((a) => a.dy),
    turn: all.map((a) => a.turn),
    scale: all.map((a) => a.scale),
    curl: all.map((a) => curlAt(T, a.s, a.scale)),
  };
  KNOTS.set(path, k);
  return k;
}

/** Smooth through five values at u = -2 … +2 (Catmull-Rom, ends held). */
function smooth(v: number[], x: number) {
  const i = Math.max(0, Math.min(3, Math.floor(x)));
  const t = x - i;
  const at = (j: number) => v[Math.max(0, Math.min(4, j))];
  const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
}

/** Through five increasing values without ever turning back (monotone cubic). */
function monotone(v: number[], x: number) {
  const d = [v[1] - v[0], v[2] - v[1], v[3] - v[2], v[4] - v[3]];
  const m = [d[0], 0, 0, 0, d[3]];
  for (let k = 1; k < 4; k++) m[k] = d[k - 1] * d[k] <= 0 ? 0 : (2 * d[k - 1] * d[k]) / (d[k - 1] + d[k]);
  const i = Math.max(0, Math.min(3, Math.floor(x)));
  const t = x - i, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * v[i] + (t3 - 2 * t2 + t) * m[i] + (-2 * t3 + 3 * t2) * v[i + 1] + (t3 - t2) * m[i + 1];
}

/** Where a sheet is at rail position u (clamped to -2 … +2). */
export function placeAt(u: number, path: RailPath): Place {
  const K = knotsOf(path);
  const x = Math.max(-2, Math.min(2, u)) + 2;
  const i = Math.max(0, Math.min(3, Math.floor(x)));
  const s = monotone(K.s, x);
  const [ax, ay] = pointOn(K.table, s);
  const scale = K.scale[i] * Math.pow(K.scale[i + 1] / K.scale[i], x - i);
  const curl = curlAt(K.table, s, scale) - smooth(K.curl, x);
  return {
    x: ax + smooth(K.dx, x),
    y: ay + smooth(K.dy, x),
    spin: headingOn(K.table, s) + smooth(K.turn, x),
    scale,
    bend: 1 + Math.max(-C.max, Math.min(C.max, curl)),
  };
}

/** How much scroll the page holds for a deck of `count`, in board pixels. */
export const runOf = (run: { lead: number; step: number; tail: number }, count: number) =>
  run.lead + run.step * Math.max(0, count - 1) + run.tail;

/** The project the scroll asks for: whole numbers only, a push per step. */
export function aimAt(scrolled: number, run: { lead: number; step: number }, count: number) {
  return Math.max(0, Math.min(count - 1, Math.round((scrolled - run.lead) / run.step)));
}
