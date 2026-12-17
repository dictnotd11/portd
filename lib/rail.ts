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
 *
 * HOW A SHEET FOLLOWS IT: IT BENDS, IT DOES NOT TURN
 * A sheet is not a card turned to face the way it goes. It is laid on the
 * axis like cloth on a rail: every point of it is held as a distance along
 * the axis and a distance off it, measured where the frame draws that sheet.
 * As the sheet travels, each point slides along the axis by the same amount
 * and keeps its distance off it, so the paper takes the shape of the curve
 * under it: it curls round the hook, straightens on the long run, and never
 * spins as a whole. Standing in a slot, every point is exactly where it was
 * measured, so the page at rest is the Figma frame; between two slots the
 * measurements of both are blended, which is also how the sheet changes size.
 * The paper's own flutter rides on top, measured the same way each frame.
 */
import { DEFAULT_TUNING, type PosterTuning } from "./posterTuning";
import { type Place, type Sheet, sheetAt } from "./posters";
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
   * page's held sections are). pin: kept at full size, held by its top edge
   * so what runs past a short window is its foot (the phone).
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

/** A smooth curve through points, as Béziers (Catmull-Rom). */
function through(pts: [number, number][]): Seg[] {
  const P = [
    [2 * pts[0][0] - pts[1][0], 2 * pts[0][1] - pts[1][1]],
    ...pts,
    [2 * pts[pts.length - 1][0] - pts[pts.length - 2][0], 2 * pts[pts.length - 1][1] - pts[pts.length - 2][1]],
  ];
  const out: Seg[] = [];
  for (let i = 1; i < P.length - 2; i++) {
    const [p0, p1, p2, p3] = [P[i - 1], P[i], P[i + 1], P[i + 2]];
    out.push([p1[0], p1[1], p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6,
      p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6, p2[0], p2[1]]);
  }
  return out;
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
  // No line is drawn on the phone frame: the axis is the smooth curve through
  // its three sheets. (The desktop's S carried onto the phone curled tighter
  // than a sheet this size can follow, and the paper buckled between slots.)
  axis: through([
    [PHONE_SLOTS.prev.x, PHONE_SLOTS.prev.y],
    [PHONE_SLOTS.current.x, PHONE_SLOTS.current.y],
    [PHONE_SLOTS.next.x, PHONE_SLOTS.next.y],
  ]),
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
  /** Distance along the axis of each knot, u = -2 … +2. */
  s: number[];
  scale: number[];
  /** The three designed sheets (knots 1, 2, 3). */
  slots: Place[];
};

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
  const sP = nearestOn(T, prev.x, prev.y), sM = nearestOn(T, current.x, current.y), sN = nearestOn(T, next.x, next.y);

  // Walk on past an end slot, away from the middle, until a sheet carried
  // along there (shrinking as it goes, as it does between the slots) is off
  // stage. Judged on the end slot's sheet moved along the axis, which is
  // close enough to tell when it has left.
  const walk = (end: Place, sEnd: number, dir: -1 | 1) => {
    const pitch = Math.abs(sEnd - sM) || 1;
    const [ex, ey] = pointOn(T, sEnd);
    for (let d = 20; d < 6000; d += 10) {
      const [ax, ay] = pointOn(T, sEnd + dir * d);
      const scale = end.scale * Math.pow(end.scale / current.scale, d / pitch);
      if (offStage({ x: end.x + ax - ex, y: end.y + ay - ey, spin: end.spin, scale }, path)) {
        const d2 = d + 80;
        return { s: sEnd + dir * d2, scale: end.scale * Math.pow(end.scale / current.scale, d2 / pitch) };
      }
    }
    return { s: sEnd + dir * 6000, scale: end.scale };
  };
  const out = walk(prev, sP, -1), into = walk(next, sN, 1);
  const k: Knots = {
    table: T,
    s: [out.s, sP, sM, sN, into.s],
    scale: [out.scale, prev.scale, current.scale, next.scale, into.scale],
    slots: [prev, current, next],
  };
  KNOTS.set(path, k);
  return k;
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

/** A point held as (along, off) laid down at distance s: off is to the right of the way of travel. */
function fromAxis(T: Table, s: number, along: number, off: number): [number, number] {
  const [px, py] = pointOn(T, s + along);
  const h = headingOn(T, s + along);
  return [px - off * Math.sin(h), py + off * Math.cos(h)];
}

/**
 * A sheet as the axis holds it at knot j (1, 2, 3 are the slots).
 *
 * Each point is read against the axis's direction at the slot: how far along
 * it and how far off it. Read that way the coordinates are smooth across the
 * whole sheet, however tight the curve (a nearest-point reading jumps for a
 * point on the inside of a turn, and the paper tore along that seam).
 * Laid back down on the curved axis at the slot, the sheet would come out
 * bent by the curve already there; `dx`/`dy` is that difference, so the slot
 * gives back exactly the designed sheet, and it is handed from slot to slot
 * as the sheet travels (none past the end slots: there the sheet is wholly
 * the axis's).
 */
type Held = { a: Float64Array; o: Float64Array; dx: Float64Array; dy: Float64Array; c: number; sn: number };

function heldAt(K: Knots, j: number, time: number, seed: number, alive: number, lean: number, rock: number, paper: PosterTuning): Held {
  const end = j === 0 || j === 4;
  const slotIx = Math.max(1, Math.min(3, j));
  const slot = K.slots[slotIx - 1];
  const sh = sheetAt({ ...slot, spin: slot.spin + rock }, time, seed, alive, paper, lean);
  const N = sh.lx.length;
  // Left edge then right edge, one array.
  const xs = [...sh.lx, ...sh.rx], ys = [...sh.ly, ...sh.ry];
  const s0 = K.s[slotIx];
  const [px, py] = pointOn(K.table, s0);
  const h = headingOn(K.table, s0), c = Math.cos(h), sn = Math.sin(h);
  const k = end ? K.scale[j] / K.scale[slotIx] : 1;
  const a = new Float64Array(2 * N), o = new Float64Array(2 * N), dx = new Float64Array(2 * N), dy = new Float64Array(2 * N);
  for (let i = 0; i < 2 * N; i++) {
    const vx = xs[i] - px, vy = ys[i] - py;
    const along = vx * c + vy * sn, off = -vx * sn + vy * c;
    if (end) { a[i] = along * k; o[i] = off * k; continue; }
    a[i] = along; o[i] = off;
    const [bx, by] = fromAxis(K.table, s0, along, off);
    dx[i] = xs[i] - bx; dy[i] = ys[i] - by;
  }
  return { a, o, dx, dy, c, sn };
}

/**
 * One poster on the rail at position u, bent along the axis.
 *
 * `follow` is how much it bends: at 0 the sheet slides along the axis flat,
 * keeping the shape and turn its slot gives it; at 1 every point lies on the
 * curve as described above. Either way the slots are the designed sheets.
 *
 * `lean` and `rock` are small turns of the sheet in its slot before it is
 * laid on the axis (the lean into a push, the rock of the idle float); `lift`
 * floats the whole sheet up and down.
 */
export function sheetOnRail(
  u: number,
  path: RailPath,
  time: number,
  seed: number,
  alive: number,
  lean = 0,
  rock = 0,
  lift = 0,
  follow = 1,
  paper: PosterTuning = DEFAULT_TUNING,
): Sheet {
  const K = knotsOf(path);
  const x = Math.max(-2, Math.min(2, u)) + 2;
  const i = Math.max(0, Math.min(3, Math.floor(x)));
  const f = x - i;
  const A = heldAt(K, i, time, seed, alive, lean, rock, paper);
  const B = f > 1e-6 ? heldAt(K, i + 1, time, seed, alive, lean, rock, paper) : A;
  const s = monotone(K.s, x);
  const N = A.a.length / 2;
  const lx = new Float64Array(N), ly = new Float64Array(N), rx = new Float64Array(N), ry = new Float64Array(N);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  const mix = (p: Float64Array, q: Float64Array, k: number) => p[k] + (q[k] - p[k]) * f;
  const [px, py] = pointOn(K.table, s);
  // The flat sheet: each knot's reading laid out on that knot's own frame,
  // moved along with the point of the axis under the sheet.
  const flat = (H: Held, k: number): [number, number] =>
    [px + H.a[k] * H.c - H.o[k] * H.sn, py + H.a[k] * H.sn + H.o[k] * H.c];
  for (let k = 0; k < 2 * N; k++) {
    const [bx, by] = fromAxis(K.table, s, mix(A.a, B.a, k), mix(A.o, B.o, k));
    const cx = bx + mix(A.dx, B.dx, k), cy = by + mix(A.dy, B.dy, k);
    const [fa, fb] = flat(A, k), [ga, gb] = flat(B, k);
    const qx = fa + (ga - fa) * f, qy = fb + (gb - fb) * f;
    const X = qx + (cx - qx) * follow, Y = qy + (cy - qy) * follow + lift;
    if (k < N) { lx[k] = X; ly[k] = Y; } else { rx[k - N] = X; ry[k - N] = Y; }
    if (X < x0) x0 = X; if (X > x1) x1 = X;
    if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
  }
  const pad = 24 * K.scale[i];
  return { d: "", x: x0 - pad, y: y0 - pad, w: x1 - x0 + 2 * pad, h: y1 - y0 + 2 * pad, lx, ly, rx, ry };
}

/** How large a sheet is at rail position u. */
export function scaleOnRail(u: number, path: RailPath) {
  const K = knotsOf(path);
  const x = Math.max(-2, Math.min(2, u)) + 2;
  const i = Math.max(0, Math.min(3, Math.floor(x)));
  return K.scale[i] * Math.pow(K.scale[i + 1] / K.scale[i], x - i);
}

/**
 * The deck repeats this many times down the page, and the page keeps the
 * reader in the middle of it (lib/useRail.ts): scrolling is endless.
 */
export const LOOPS = 24;

/** How much scroll the page holds for a deck of `count`, in board pixels. */
export const runOf = (run: { lead: number; step: number; tail: number }, count: number) =>
  run.lead + run.step * Math.max(1, count * LOOPS - 1) + run.tail;
