/**
 * The rail on the Works page: the hero's poster deck run as a picker.
 *
 * WHAT THE DESIGN DRAWS
 * The three green sheets on each Works frame are one poster seen at three
 * moments of its flight: a real sheet of paper, curled and turned in space
 * and seen in perspective (lib/paper3d.ts). Each is fitted by script to that
 * model (IoU 0.90–0.98): where it is, how big, how it is turned (yaw, pitch,
 * roll) and how it bows, across and down. The big one in the middle is the project being
 * looked at; the next one waits on one side, the last went out on the other.
 *
 * THE AXIS
 * The sheets fly along an axis: on the desktop the line the owner drew over
 * the frame (Vector 5632, an S that comes down from above the board in a
 * hook, runs through all three sheets and leaves past the bottom right); on
 * the phone, which has no drawn line, the smooth curve through its three
 * sheets. A project comes up from the next slot, stands in the middle, and
 * goes out past the previous one.
 *
 * A sheet's place on the rail is a number u: 0 is the middle slot, +1 the
 * next, -1 the previous, ±2 a place off the screen found by walking the axis.
 * Its centre rides the axis (plus the small offset each designed sheet has
 * from the line, handed smoothly from slot to slot); its size, turn and curl
 * pass smoothly through the three designed poses. Standing in a slot, the
 * sheet is exactly the designed one.
 */
import { type Eye, type Pose, paperMesh } from "./paper3d";
import { tokens } from "./tokens";

/** One cubic Bézier: from, control, control, to. */
type Seg = [number, number, number, number, number, number, number, number];

export type RailPath = {
  /** The board, in its own design pixels. */
  board: { w: number; h: number };
  /** Next (+1), current (0), previous (-1), as fitted to the frame. */
  slots: { next: Pose; current: Pose; prev: Pose };
  /** The lens the sheets are seen through, in board pixels (lib/paper3d.ts). */
  focal: number;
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

// Fitted to the owner's reference (Figma 44:2707–2709, placed on frame 39:140
// as its middle sheet is) with a 1400 px lens: the outlines (IoU 0.91–0.92)
// and the cross on each sheet, which fixes which way the picture bows.
const DESK_SLOTS: RailPath["slots"] = {
  next: { x: 1173.45, y: 836.04, s: 1.7282, yaw: 0.9045, pitch: -0.2280, roll: 0.0512, cu: -0.4260, cv: -0.6127 },
  current: { x: 1082.64, y: 376.90, s: 1.7432, yaw: -0.7157, pitch: -0.2407, roll: -0.4183, cu: -0.3213, cv: 0.3967 },
  prev: { x: 885.87, y: -24.91, s: 1.5863, yaw: -0.8329, pitch: 0.1621, roll: 0.1628, cu: -0.3226, cv: -1.1036 },
};
// Fitted to frame 39:416 (Group 2147203215) with the same lens scaled to the
// board; each keeps the bows of its desktop counterpart (IoU 0.86–0.90).
const PHONE_SLOTS: RailPath["slots"] = {
  next: { x: -48.84, y: 425.42, s: 0.6969, yaw: -0.5549, pitch: -0.1934, roll: -0.2828, cu: -0.4260, cv: -0.6127 },
  current: { x: 225.03, y: 372.42, s: 0.8329, yaw: -0.7383, pitch: -0.3482, roll: -0.4136, cu: -0.3213, cv: 0.3967 },
  prev: { x: 387.12, y: 296.07, s: 0.4059, yaw: -0.8343, pitch: -0.1640, roll: -0.6454, cu: -0.3226, cv: -1.1036 },
};

export const DESK_RAIL: RailPath = {
  board: { w: 1440, h: 800 },
  slots: DESK_SLOTS,
  focal: 1400,
  axis: DESK_AXIS,
  margin: { x: 0, y: tokens.motion.rail.desktopMargin },
  fit: "scale",
};

export const PHONE_RAIL: RailPath = {
  board: { w: 390, h: 839 },
  slots: PHONE_SLOTS,
  focal: (390 * 1400) / 1440,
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
  /** The pose at each knot; x and y are the offset from the axis. */
  pose: Pose[];
};

/**
 * How the strip is looked at. `perspective` stretches the lens the design was
 * fitted with (above 1 flatter, below 1 deeper). By design each sheet has the
 * eye straight in front of it; `shared` moves the eye towards one point for
 * the whole strip (0 each its own, 1 one eye for all, over the middle slot),
 * and `x`, `y` step it aside, in board pixels of the desktop board.
 */
export type Lens = { perspective: number; shared: number; x: number; y: number };
const FITTED: Lens = { perspective: 1, shared: 0, x: 0, y: 0 };

/** Where the eye stands for this sheet, from the sheet's own centre. */
export function eyeOn(p: Pose, path: RailPath, lens: Lens): Eye {
  const k = path.focal / DESK_RAIL.focal;
  const { current } = path.slots;
  return {
    x: lens.shared * (current.x - p.x) + lens.x * k,
    y: lens.shared * (current.y - p.y) + lens.y * k,
  };
}

/** The sheet's outline on the board, for telling whether it is on stage. */
function boundsOf(p: Pose, path: RailPath, lens: Lens) {
  const m = paperMesh(p, path.focal * lens.perspective, eyeOn(p, path, lens));
  return { x0: m.x0, y0: m.y0, x1: m.x1, y1: m.y1 };
}

function offStage(p: Pose, path: RailPath, lens: Lens) {
  const b = boundsOf(p, path, lens);
  const { w, h } = path.board;
  const { x: mx, y: my } = path.margin;
  return b.x0 > w + mx || b.x1 < -mx || b.y0 > h + my || b.y1 < -my;
}

/**
 * How the deck's sizes are drawn out of the design, both 1 by default:
 * `contrast` how much smaller the two side sheets are than the middle one (as
 * a power of their designed ratio: 0 all the same size, 2 twice the
 * contrast), `falloff` how fast a sheet keeps shrinking once it is past a
 * side slot on its way off the screen (0 not at all).
 *
 * And how much a sheet changes on its way from slot to slot, both 1 by
 * design: `swing` how far the side sheets are turned away from the middle one
 * (yaw, pitch, roll), `flex` how differently they bow. The designed side
 * sheets are turned up to 93 degrees from the middle one, so a sheet passing
 * between them spun like a card. At 0 it keeps the middle sheet's turn all
 * the way. The middle slot is the designed sheet whatever they say.
 */
export type Sizing = { contrast: number; falloff: number; swing: number; flex: number };
const DESIGNED: Sizing = { contrast: 1, falloff: 1, swing: 1, flex: 1 };

const KNOTS = new WeakMap<RailPath, Map<string, Knots>>();
function knotsOf(path: RailPath, sizing: Sizing, lens: Lens): Knots {
  const key = [sizing.contrast, sizing.falloff, sizing.swing, sizing.flex, lens.perspective, lens.shared, lens.x, lens.y].map((v) => v.toFixed(3)).join("|");
  let cache = KNOTS.get(path);
  if (!cache) { cache = new Map(); KNOTS.set(path, cache); }
  // A slider being dragged asks for many sizings; keep only the recent ones.
  if (cache.size > 24) cache.clear();
  const hit = cache.get(key);
  if (hit) return hit;
  const T = tableOf(path);
  const mid = path.slots.current.s;
  const c = path.slots.current;
  const part = (side: number, middle: number, k: number) => middle + (side - middle) * k;
  const sized = (p: Pose): Pose => ({
    ...p,
    s: mid * Math.pow(p.s / mid, sizing.contrast),
    yaw: part(p.yaw, c.yaw, sizing.swing),
    pitch: part(p.pitch, c.pitch, sizing.swing),
    roll: part(p.roll, c.roll, sizing.swing),
    cu: part(p.cu, c.cu, sizing.flex),
    cv: part(p.cv, c.cv, sizing.flex),
  });
  const prev = sized(path.slots.prev), current = path.slots.current, next = sized(path.slots.next);
  const rel = (p: Pose) => {
    const s = nearestOn(T, p.x, p.y);
    const [ax, ay] = pointOn(T, s);
    return { s, pose: { ...p, x: p.x - ax, y: p.y - ay } };
  };
  const P = rel(prev), M = rel(current), N = rel(next);

  // Past an end slot the sheet carries on along the axis, shrinking at the
  // rate it shrank coming from the middle times `falloff`, until it is off stage.
  const shrink = (end: typeof P, d: number, pitch: number) =>
    end.pose.s * Math.pow(end.pose.s / M.pose.s, (sizing.falloff * d) / pitch);
  const walk = (end: typeof P, dir: -1 | 1) => {
    const pitch = Math.abs(end.s - M.s) || 1;
    for (let d = 20; d < 6000; d += 10) {
      const s = end.s + dir * d;
      const [ax, ay] = pointOn(T, s);
      const at = { ...end.pose, x: ax + end.pose.x, y: ay + end.pose.y, s: shrink(end, d, pitch) };
      if (offStage(at, path, lens)) {
        const d2 = d + 60;
        return { s: end.s + dir * d2, pose: { ...end.pose, s: shrink(end, d2, pitch) } };
      }
    }
    return { s: end.s + dir * 6000, pose: end.pose };
  };
  const all = [walk(P, -1), P, M, N, walk(N, 1)];
  const k: Knots = { table: T, s: all.map((a) => a.s), pose: all.map((a) => a.pose) };
  cache.set(key, k);
  return k;
}

const TABLES = new WeakMap<RailPath, Table>();
function tableOf(path: RailPath): Table {
  let t = TABLES.get(path);
  if (!t) { t = tabulate(path.axis); TABLES.set(path, t); }
  return t;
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

/** The sheet's pose at rail position u (clamped to -2 … +2). */
export function poseAt(u: number, path: RailPath, sizing: Sizing = DESIGNED, lens: Lens = FITTED): Pose {
  const K = knotsOf(path, sizing, lens);
  const x = Math.max(-2, Math.min(2, u)) + 2;
  const s = monotone(K.s, x);
  const [ax, ay] = pointOn(K.table, s);
  const pick = (f: (p: Pose) => number) => smooth(K.pose.map(f), x);
  return {
    x: ax + pick((p) => p.x),
    y: ay + pick((p) => p.y),
    // Size changes by ratio, so it never runs through zero.
    s: Math.exp(pick((p) => Math.log(p.s))),
    yaw: pick((p) => p.yaw),
    pitch: pick((p) => p.pitch),
    roll: pick((p) => p.roll),
    cu: pick((p) => p.cu),
    cv: pick((p) => p.cv),
  };
}

/**
 * The deck repeats this many times down the page, and the page keeps the
 * reader in the middle of it (lib/useRail.ts): scrolling is endless.
 */
export const LOOPS = 24;

/** How much scroll the page holds for a deck of `count`, in board pixels. */
export const runOf = (run: { lead: number; step: number; tail: number }, count: number) =>
  run.lead + run.step * Math.max(1, count * LOOPS - 1) + run.tail;
