/**
 * ExtraPoster (id flight): the passage between Hero and About.
 *
 * WHAT THE DESIGN DRAWS
 * Port 2028 › Frame 5 (node 27:1079), the section between Hero and About:
 * a line the owner drew (Vector 5633) rising from the bottom left to the top
 * right, and four green sheets riding it. Each sheet is a real bent sheet of
 * paper seen in perspective (lib/paper3d.ts), the same model as the Works
 * rail, fitted by script to its outline on the frame (IoU 0.95–0.98).
 *
 * THE FLIGHT
 * The sheets come down past the screen's right edge, where the hero's last
 * poster left it, and fly the line right to left, out past the left edge.
 * A sheet's place is a number u: 0 the top-right slot, 1, 2, 3 the others
 * down to the bottom left; -1 and 4 places off the screen found by carrying
 * the line on straight past its ends until the whole sheet is past the
 * screen's edge. Between slots the centre rides the line (plus each designed
 * sheet's small offset from it, handed smoothly on) and the size, turn and
 * roll pass smoothly from one designed pose to the next.
 *
 * ARCH AND HOLLOW (2027-01-02, bug I14)
 * The frame draws the four sheets in turn hollow, arched, hollow, arched. A
 * sheet that took each slot's bend as it came to it was turned over from one
 * to the other three times on its way across. So a sheet keeps the bend it
 * comes in with (`bend`: 0 hollow, slots 0 and 2; 1 arched, slots 1 and 3)
 * and every other sheet has the other one: in the frame's own slots that is
 * exactly the frame.
 *
 * Nothing fades and nothing is cut mid-page: a sheet comes in past the
 * screen's right edge and goes out past its left edge, and the canvas runs
 * above and below the section far enough (`extentOf`) that no sheet ever
 * crosses the canvas's own edge on the way.
 */
import { type Pose, paperMesh } from "./paper3d";
import { tokens } from "./tokens";

export type FlightPath = {
  /** The section, in its board's design pixels. */
  board: { w: number; h: number };
  /** The designed sheets, from the top right (where they come in) to the bottom left. */
  slots: Pose[];
  /** The lens the sheets are seen through, in board pixels. */
  focal: number;
  /** Points along the drawn line, from the way in to the way out. */
  line: [number, number][];
  /**
   * Where ExtraPoster › Skills starts, in board pixels: the posters left
   * standing at the end of the run keep left of it (lib/useFlight.ts).
   */
  copyLeft: number;
  /** How far apart the posters fly, times motion.flight's spacing (the phone spreads them). */
  spacing: number;
};

// Vector 5633 sampled evenly along its length, on the frame's own pixels.
const DESK_LINE: [number, number][] = [
  [3.7, 789.1], [75.7, 697.9], [150.5, 607.9], [234.3, 525.8], [326.4, 461.0],
  [427.5, 415.4], [538.5, 386.5], [653.3, 373.5], [770.3, 371.9], [887.3, 375.5],
  [1004.6, 376.5], [1120.4, 367.6], [1231.0, 339.6], [1326.6, 284.1], [1402.4, 195.6],
];

// The four green sheets, fitted with a 1400 px lens (outline IoU in brackets).
const DESK_SLOTS: Pose[] = [
  // top right, half past the board's edge (0.969)
  { x: 1345.78, y: 280.62, s: 1.0724, yaw: 0.0202, pitch: 0.3418, roll: -0.4700, cu: 0.9682, cv: -0.2732 },
  // the big one (0.971)
  { x: 901.28, y: 324.42, s: 1.2646, yaw: -0.2610, pitch: -0.5247, roll: -0.3118, cu: 0.9159, cv: -0.2589 },
  // (0.952)
  { x: 437.86, y: 465.41, s: 0.9557, yaw: -0.1063, pitch: 0.3856, roll: -0.3895, cu: 0.7830, cv: -0.2548 },
  // bottom left, half past the board's edge (0.981)
  { x: 83.50, y: 664.45, s: 0.9882, yaw: -0.2790, pitch: -0.5580, roll: -0.5423, cu: 1.0055, cv: -0.4619 },
];

/**
 * A slot taken with the other bend than the frame's (`bend`, flightPose):
 * added to what lies between its two neighbours, found by script so that two
 * posters side by side never touch on the desktop board, as with the frame's
 * own bends. Slots 0 and 1, where they are biggest.
 */
const OTHER_BEND: Partial<Pose>[] = [
  { yaw: 0.037, pitch: -0.017, roll: 0.01, cu: 0.09 },
  { yaw: -0.1, cu: 0.125 },
];

// Bigger than the frame draws them (owner, 2026-12-18), each about its own centre.
const SIZED = DESK_SLOTS.map((p) => ({ ...p, s: p.s * tokens.motion.flight.scale }));

export const DESK_FLIGHT: FlightPath = {
  board: { w: 1440, h: 817 },
  slots: SIZED,
  focal: 1400,
  line: DESK_LINE,
  copyLeft: 700,
  spacing: 1,
};

/**
 * The phone. The held layer fills the window (up to PHONE_FLIGHT_H) and its
 * copy stands apart (owner, 2026-12-22: Intro at the top, Skills at the
 * bottom, space between), with the posters' band in the middle of what is
 * left. The band is the desktop composition seen through a 390 window, read
 * from x = PX0 and scaled by PK: bigger sheets than the 0.42 of 2026-12-20
 * (owner: bigger, and further apart, `phoneSpacing`). The poster and a half
 * left standing at the end of the run keep left of Skills (copyLeft). Same
 * line, same poses, same lens to scale.
 */
const PK = 0.5;
const PX0 = 340;
/** The band's height: the desktop board's 817 at the phone's scale. */
export const PHONE_BAND_H = 817 * PK;
/** The held layer at its tallest; shorter windows get a shorter layer. */
export const PHONE_FLIGHT_H = 800;
const toPhone = (p: Pose): Pose => ({ ...p, x: (p.x - PX0) * PK, y: p.y * PK, s: p.s * PK });
export const PHONE_FLIGHT: FlightPath = {
  board: { w: 390, h: PHONE_BAND_H },
  slots: SIZED.map(toPhone),
  focal: 1400 * PK,
  line: DESK_LINE.map(([x, y]) => [(x - PX0) * PK, y * PK]),
  // Skills starts at 160; a fluttering sheet reaches up to 10 past where it stands.
  copyLeft: 145,
  spacing: tokens.motion.flight.phoneSpacing,
};

// --- the line as a table ---------------------------------------------------

type Table = { x: Float64Array; y: Float64Array; s: Float64Array };

/** A smooth curve through the points (Catmull-Rom), sampled densely, and
 *  carried on straight past both ends far enough for any window. Measured
 *  along its length, running from the way out to the way in. */
function tabulate(pts: [number, number][]): Table {
  const P = [...pts].reverse();
  const ext = [
    [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]],
    ...P,
    [2 * P[P.length - 1][0] - P[P.length - 2][0], 2 * P[P.length - 1][1] - P[P.length - 2][1]],
  ];
  const xs: number[] = [], ys: number[] = [];
  for (let i = 1; i < ext.length - 2; i++) {
    const [p0, p1, p2, p3] = [ext[i - 1], ext[i], ext[i + 1], ext[i + 2]];
    for (let k = 0; k < 40; k++) {
      const t = k / 40, t2 = t * t, t3 = t2 * t;
      xs.push(0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3));
      ys.push(0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3));
    }
  }
  xs.push(P[P.length - 1][0]); ys.push(P[P.length - 1][1]);
  const run = (fx: number, fy: number, dx: number, dy: number) => {
    const k = Math.hypot(dx, dy) || 1;
    return Array.from({ length: 500 }, (_, j) => [fx + (dx / k) * 8 * (j + 1), fy + (dy / k) * 8 * (j + 1)]);
  };
  const n = xs.length;
  const head = run(xs[0], ys[0], xs[0] - xs[6], ys[0] - ys[6]).reverse();
  const tail = run(xs[n - 1], ys[n - 1], xs[n - 1] - xs[n - 7], ys[n - 1] - ys[n - 7]);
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

function nearestOn(T: Table, x: number, y: number) {
  let best = 0, bd = Infinity;
  for (let i = 0; i < T.s.length; i++) {
    const d = (T.x[i] - x) ** 2 + (T.y[i] - y) ** 2;
    if (d < bd) { bd = d; best = i; }
  }
  return T.s[best];
}

// --- knots ---------------------------------------------------------------------

/** Which way a sheet is bent the whole way across: 0 hollow, 1 arched. */
export type Bend = 0 | 1;

type Knots = {
  table: Table;
  /** Distance along the line of each knot, u = -1 … K. */
  s: number[];
  /** Pose at each knot; x and y are the offset from the line. */
  pose: Pose[];
  /** The same knots with the bend of the hollow sheets, and of the arched ones. */
  bent: [Pose[], Pose[]];
  /** How far a sheet ever reaches above and below the section. */
  rise: number;
  sink: number;
};

const KNOTS = new WeakMap<FlightPath, Knots>();
function knotsOf(path: FlightPath): Knots {
  const hit = KNOTS.get(path);
  if (hit) return hit;
  const T = tabulate(path.line);
  const rel = path.slots.map((p) => {
    const s = nearestOn(T, p.x, p.y);
    const [ax, ay] = pointOn(T, s);
    return { s, pose: { ...p, x: p.x - ax, y: p.y - ay } };
  });
  const { w } = path.board;
  let top = 0, bottom = path.board.h;
  const reach = (p: Pose) => {
    const m = paperMesh(p, path.focal);
    top = Math.min(top, m.y0);
    bottom = Math.max(bottom, m.y1);
    return m;
  };
  path.slots.forEach(reach);
  // Past an end slot the sheet carries on along the line, as it is, until it
  // is wholly past the screen's side edge: right before it comes in, left
  // once it has gone.
  const walk = (end: (typeof rel)[number], dir: -1 | 1) => {
    for (let d = 10; d < 8000; d += 10) {
      const s = end.s + dir * d;
      const [ax, ay] = pointOn(T, s);
      const m = reach({ ...end.pose, x: ax + end.pose.x, y: ay + end.pose.y });
      if (dir < 0 ? m.x0 > w + 4 : m.x1 < -4) return { s, pose: end.pose };
    }
    return { s: end.s + dir * 8000, pose: end.pose };
  };
  const all = [walk(rel[0], -1), ...rel, walk(rel[rel.length - 1], 1)];
  // A slot drawn with the other bend takes what lies between its neighbours.
  const bentAs = (b: Bend) => {
    const at = (i: number) => rel[i]?.pose;
    const own = rel.map(({ pose }, i) => {
      if (i % 2 === b) return pose;
      const p = at(i - 1) ?? at(i + 1) ?? pose, q = at(i + 1) ?? p;
      const mid = (k: "pitch" | "yaw" | "cu") => (p[k] + q[k]) / 2;
      const o = OTHER_BEND[i] ?? {};
      return {
        ...pose,
        pitch: mid("pitch") + (o.pitch ?? 0),
        yaw: mid("yaw") + (o.yaw ?? 0),
        cu: mid("cu") + (o.cu ?? 0),
        roll: pose.roll + (o.roll ?? 0),
      };
    });
    own.forEach((p, i) => {
      const [ax, ay] = pointOn(T, rel[i].s);
      reach({ ...p, x: ax + p.x, y: ay + p.y });
    });
    return [own[0], ...own, own[own.length - 1]];
  };
  const bent: [Pose[], Pose[]] = [bentAs(0), bentAs(1)];
  const k: Knots = {
    table: T,
    s: all.map((a) => a.s),
    pose: all.map((a) => a.pose),
    bent,
    rise: Math.ceil(-top + 24),
    sink: Math.ceil(bottom - path.board.h + 24),
  };
  KNOTS.set(path, k);
  return k;
}

/**
 * How far the canvas must run above and below the section so that no sheet,
 * anywhere on its way, crosses the canvas's edge (with the idle float's room).
 */
export function extentOf(path: FlightPath) {
  const k = knotsOf(path);
  return { rise: k.rise, sink: k.sink };
}

/** Smooth through the knot values (Catmull-Rom, ends held). */
function smooth(v: number[], x: number) {
  const last = v.length - 1;
  const i = Math.max(0, Math.min(last - 1, Math.floor(x)));
  const t = x - i;
  const at = (j: number) => v[Math.max(0, Math.min(last, j))];
  const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);
}

/** Through increasing values without ever turning back (monotone cubic). */
function monotone(v: number[], x: number) {
  const last = v.length - 1;
  const d = v.slice(1).map((y, k) => y - v[k]);
  const m = v.map((_, k) => (k === 0 ? d[0] : k === last ? d[last - 1] : d[k - 1] * d[k] <= 0 ? 0 : (2 * d[k - 1] * d[k]) / (d[k - 1] + d[k])));
  const i = Math.max(0, Math.min(last - 1, Math.floor(x)));
  const t = x - i, t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * v[i] + (t3 - 2 * t2 + t) * m[i] + (-2 * t3 + 3 * t2) * v[i + 1] + (t3 - t2) * m[i + 1];
}

/** Number of designed slots. */
export const slotsOf = (path: FlightPath) => path.slots.length;

/**
 * The sheet's pose at place u. Past -1 and K (the places just off screen
 * with the designed lens) it carries on along the line at the end knots'
 * pace with the end pose held, so a flatter lens or a bigger sheet can still
 * be taken wholly off the screen. With `bend` the sheet keeps that bend the
 * whole way; without it, it is each slot's own as the frame draws it.
 */
export function flightPose(u: number, path: FlightPath, bend?: Bend): Pose {
  const K = knotsOf(path);
  const n = path.slots.length;
  const x = Math.max(-1, Math.min(n, u)) + 1;
  const last = K.s.length - 1;
  const s =
    u < -1 ? K.s[0] - (-1 - u) * (K.s[1] - K.s[0])
    : u > n ? K.s[last] + (u - n) * (K.s[last] - K.s[last - 1])
    : monotone(K.s, x);
  const [ax, ay] = pointOn(K.table, s);
  const poses = bend === undefined ? K.pose : K.bent[bend];
  const pick = (f: (p: Pose) => number) => smooth(poses.map(f), x);
  return {
    x: ax + pick((p) => p.x),
    y: ay + pick((p) => p.y),
    s: Math.exp(pick((p) => Math.log(p.s))),
    yaw: pick((p) => p.yaw),
    pitch: pick((p) => p.pitch),
    roll: pick((p) => p.roll),
    cu: pick((p) => p.cu),
    cv: pick((p) => p.cv),
  };
}

/**
 * The stretch of places on which a sheet is on the screen at all: from the
 * last place where it is still wholly past the right edge to the first where
 * it is wholly past the left. A run spends its scroll only on this, so the
 * hold never shows an empty board while a sheet crosses a place nobody sees
 * (on the phone the top-right slot is already past the edge).
 */
const SPANS = new WeakMap<FlightPath, { from: number; to: number }>();
export function visibleSpan(path: FlightPath) {
  const hit = SPANS.get(path);
  if (hit) return hit;
  const K = path.slots.length;
  const w = path.board.w;
  let from = -1, to = K;
  for (let u = -1; u <= K; u += 0.01) {
    const m = paperMesh(flightPose(u, path), path.focal);
    if (m.x0 > w) from = u;
  }
  for (let u = K; u >= -1; u -= 0.01) {
    const m = paperMesh(flightPose(u, path), path.focal);
    if (m.x1 < 0) to = u;
  }
  const span = { from, to };
  SPANS.set(path, span);
  return span;
}
