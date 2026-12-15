/**
 * The posters flying through the hero.
 *
 * WHAT THE DESIGN ACTUALLY DRAWS
 * The two green shapes in the Figma hero are not two perspectives of the same
 * poster. Fitted against each other they are the *same silhouette rotated by
 * 22.134 degrees* — identical to a thousandth of a pixel, identical in size.
 * So the file captures one physical state of the sheet, twice.
 *
 * Measured out of that silhouette:
 *   · it is a ruled surface — every cross-section is a straight segment, all
 *     of them near parallel, so the sheet is bent cylindrically, not twisted
 *   · centreline arc length 356.97, width 231.01 → 1.545
 *     (the rulings tilt ~14 degrees out of frame; the true sheet is 2:3, the
 *     standard poster ratio)
 *   · total bend along its length: 66.5 degrees
 *
 * WHAT THIS MODULE DOES WITH IT
 * The arrays below are that silhouette stored as a bending sheet: a segment
 * length and a turn angle per cross-section, plus each cross-section's half
 * width and direction. Rebuilding from them reproduces the design exactly.
 *
 * Flight then changes the *turn profile*, never the segment lengths — paper
 * does not stretch, so the sheet is inextensible by construction. On top of
 * that runs a convected wave: the flutter of a sheet in a flow is a wave that
 * travels from the leading edge to the trailing one, growing as it goes, so
 * the wave's amplitude is ramped toward the trailing edge. Cross-sections that
 * turn away from the viewer are foreshortened, which is what pinches the
 * outline and, at the extreme, flashes the sheet down to a sliver.
 *
 * At t = 0 every deformation is zero, so the page opens on the design.
 *
 * PRESENTED LANDSCAPE
 * The sheet is drawn with a quarter turn on it, so its long axis reads across
 * the frame rather than down it. Nothing about the sheet changes: the
 * silhouette, the bend, the wave and the flight path are all as measured. It
 * is the same poster, held the other way up, which is what lets a project
 * thumbnail sit on it the right way round — the flat sheet is 1.545:1, within
 * a few per cent of every thumbnail in the set.
 */

import { DEFAULT_TUNING, type PosterTuning } from "./posterTuning";
import { tokens } from "./tokens";

/** Cross-section spacing along the sheet. Fixed: paper does not stretch. */
const SEG = [14.843,14.842,14.848,14.856,14.863,14.869,14.873,14.876,14.878,14.879,14.879,14.878,14.877,14.880,14.883,14.884,14.885,14.884,14.884,14.884,14.883,14.883,14.882,14.880];
/** The bend the design holds, as a turn angle between cross-sections. */
const TURN0 = [-0.072396,-0.064630,-0.061683,-0.059842,-0.058493,-0.057157,-0.055875,-0.054592,-0.053321,-0.052069,-0.050816,-0.049599,-0.040404,-0.033062,-0.033200,-0.033708,-0.034657,-0.036194,-0.038500,-0.041999,-0.047400,-0.056482,-0.074510];
/** Half the width of each cross-section. */
const HALFW = [109.921,110.636,111.441,112.227,112.949,113.589,114.145,114.624,115.043,115.422,115.784,116.152,116.548,116.988,117.369,117.609,117.731,117.760,117.717,117.624,117.502,117.367,117.237,117.126,117.058];
/** Direction of each cross-section. */
const RULE0 = [0.205094,0.212356,0.219237,0.225138,0.230000,0.233935,0.237105,0.239683,0.241827,0.243659,0.245264,0.246692,0.247954,0.249034,0.249987,0.250932,0.251927,0.253013,0.254212,0.255534,0.256971,0.258506,0.260110,0.261748,0.263322];
const TANG0 = 2.500213;
const N = HALFW.length;

/** The circle the posters travel on, fitted through both design positions. */
export const ARC = { cx: 1448.6, cy: 1093.05, r: 796.85, from: 183.2, to: 302.63 } as const;

export type Arc = { cx: number; cy: number; r: number; from: number; to: number };

/**
 * Where a deck flies: the board it flies over, the circle it rides, and how
 * big a sheet is on that board.
 *
 * The desktop's is the one measured off the frame. The phone's is fitted to
 * the same idea on a 390 board: up from below the bottom edge, over the
 * middle of the hero to the right of the character, and out past the top
 * right — searched for, not guessed, so that a sheet is still off the board
 * at the start of its lap and off it again at the end, which is what lets it
 * arrive and leave at full strength with no fade to hide a pop. The sheet is
 * drawn at a little under half its desktop size: the same share of the board.
 */
/**
 * Where a deck flies and how busy it is.
 *
 * `count` posters share the arc, evenly spaced, and a new one enters every
 * `interval` seconds, so a poster crosses the whole arc in count × interval
 * seconds. More posters on the same arc means less space between them; a
 * shorter interval means each one moves faster.
 */
export type PosterPath = {
  board: { w: number; h: number };
  arc: Arc;
  /**
   * Where a sheet comes out of the page, in board pixels: the middle of the
   * character. The start of the arc runs under the hero's bottom edge, and a
   * sheet rising from there was cut by that edge in the middle of the screen.
   * That stretch of the lap is spent coming out of depth instead, from this
   * point to the first place on the arc where the whole sheet is on the board.
   */
  origin: { x: number; y: number };
  scale: number;
  count: number;
  interval: number;
};

// Four posters a quarter of the arc apart, each crossing in 7.6 s: closer
// together and a little quicker than the first deck's three in 9 s.
export const DESK_PATH: PosterPath = {
  board: { w: 1440, h: 800 },
  arc: ARC,
  // Pinky stands at (639, 243), 163 wide: her middle.
  origin: { x: 720, y: 318 },
  scale: 1,
  count: tokens.motion.posters.desktopCount,
  interval: tokens.motion.posters.desktopInterval,
};
export const PHONE_PATH: PosterPath = {
  board: { w: 390, h: 860 },
  // A tighter arc, almost all of it on the board: up from below the fold on
  // the left, across the middle of the hero, out to the right at nav height.
  // The first phone arc spent most of its length off the board, so with
  // three posters on it there were moments with none in frame.
  arc: { cx: 760, cy: 840, r: 640, from: 170, to: 252 },
  // Pinky stands at (127, 278), 138.2 wide: her middle.
  origin: { x: 196, y: 339 },
  scale: tokens.motion.posters.phoneScale,
  count: tokens.motion.posters.phoneCount,
  interval: tokens.motion.posters.phoneInterval,
};

/** Progress at which a poster sits exactly where the design puts it. */
export const AT_A = 0.45;
export const AT_B = AT_A + 1 / 3;

/** Where each poster of a deck starts on the arc. */
export const offsetsOf = (count: number) =>
  Array.from({ length: count }, (_, i) => (AT_A + i / count) % 1);

/**
 * One clock for every deck on the page, started the first time any deck
 * draws. A deck that is mounted again — the board rewired, the breakpoint
 * crossed and crossed back — picks the flight up where it is instead of
 * starting it over, which was the jump on a re-render.
 */
let EPOCH = -1;
export const deckClock = () => {
  const now = performance.now();
  if (EPOCH < 0) EPOCH = now;
  return (now - EPOCH) / 1000;
};

/**
 * How far the sheet has spun, in radians, relative to the first design
 * position. The design fixes this: 22.134 degrees over the third of the arc
 * between its two captures, which is one INTERVAL of travel.
 */
const SPIN_PER_PROGRESS = (22.134 * Math.PI) / 180 / (AT_B - AT_A);

/** The quarter turn that presents the sheet landscape rather than portrait. */
const PRESENT = Math.PI / 2;

/** The flat sheet: arc length along the spine, and width across the rulings. */
export const SHEET = { length: 356.97, width: 231.01 } as const;

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

export function pointAt(p: number, arc: Arc = ARC): [number, number] {
  const rad = (lerp(arc.from, arc.to, p) * Math.PI) / 180;
  return [arc.cx + arc.r * Math.cos(rad), arc.cy + arc.r * Math.sin(rad)];
}

export function scaleAt(p: number, T: PosterTuning = DEFAULT_TUNING): number {
  if (p <= AT_A) return lerp(T.scaleBack, 1, p / AT_A);
  if (p <= AT_B) return 1;
  return lerp(1, T.scaleFront, (p - AT_B) / (1 - AT_B));
}

/**
 * One poster, ready to draw.
 *
 * `d` is the silhouette. The four coordinate arrays are the same outline as a
 * mesh: station i has an edge running from (lx, ly) to (rx, ry), and the strip
 * between stations i and i+1 carries the slice of artwork from i/(N-1) to
 * (i+1)/(N-1) along the image's width. That is what lets a thumbnail bend with
 * the sheet instead of sitting flat behind a hole cut in its shape.
 */
export type Sheet = {
  d: string;
  x: number;
  y: number;
  w: number;
  h: number;
  lx: Float64Array;
  ly: Float64Array;
  rx: Float64Array;
  ry: Float64Array;
};

/**
 * How a path's sheets come out of depth.
 *
 * `entry` is the first place on the arc where the whole sheet, with room for
 * its flutter, is on the board; before it a sheet is coming out of the page,
 * from it on it rides the arc. Found by walking the arc, once per path, so a
 * new arc or board needs no number retyped.
 *
 * The way there is a quadratic curve from the origin to the entry point whose
 * handle `c` lies back along the arc's tangent, so the sheet arrives on the
 * arc heading the way the arc goes and at the arc's own speed: it swoops in,
 * with no corner and no change of pace where the two meet. If the swoop would
 * dip a sheet past the board's edge — the cut this is here to remove — the
 * handle is shortened until it does not.
 */
type Depth = { entry: number; c: { x: number; y: number } };
const DEPTHS = new WeakMap<PosterPath, Depth>();
const ROOM = 40;
const inside = (s: Sheet, b: { w: number; h: number }) =>
  s.x >= ROOM && s.y >= ROOM && s.x + s.w <= b.w - ROOM && s.y + s.h <= b.h - ROOM;
export function depthOf(path: PosterPath): Depth {
  const hit = DEPTHS.get(path);
  if (hit) return hit;
  const { arc, board, origin } = path;
  let entry = 0;
  for (let p = 0; p < AT_A; p += 0.005) {
    entry = p;
    if (inside(buildSheet(p, 0, 0, 0, DEFAULT_TUNING, path, 0, null), board)) break;
  }
  const [ex, ey] = pointAt(entry, arc);
  const th = (lerp(arc.from, arc.to, entry) * Math.PI) / 180;
  const dir = Math.sign(arc.to - arc.from);
  const tx = -Math.sin(th) * dir, ty = Math.cos(th) * dir;
  // Arc speed in board pixels per unit of the swoop's own parameter.
  const v = (arc.r * Math.abs(arc.to - arc.from) * Math.PI / 180) * entry;
  let handle = v / 2;
  let d: Depth = { entry, c: { x: ex - tx * handle, y: ey - ty * handle } };
  for (let tries = 0; tries < 12; tries++) {
    d = { entry, c: { x: ex - tx * handle, y: ey - ty * handle } };
    let ok = true;
    for (let p = 0.01; p < entry && ok; p += 0.005) ok = inside(buildSheet(p, 0, 0, 0, DEFAULT_TUNING, path, 0, d), board);
    if (ok) break;
    handle *= 0.8;
  }
  DEPTHS.set(path, d);
  return d;
}

const DEPTH = tokens.motion.posters.depth;

/** How many stations across the sheet, so a renderer can size its loops. */
export const STATIONS = N;

/**
 * Build one poster.
 *
 * `alive` ramps the flight deformation in from zero, so the first frame of the
 * page is the design and the sheet only starts living a moment later.
 */
export function buildSheet(
  p: number,
  time: number,
  seed: number,
  alive: number,
  T: PosterTuning = DEFAULT_TUNING,
  path: PosterPath = DESK_PATH,
  /** extra turn in radians: the sheet leaning into a push and back out of it */
  lean = 0,
  /** how it comes out of depth; null rides the arc all the way (to measure it) */
  depth: Depth | null = depthOf(path),
): Sheet {
  // --- coming out of depth -----------------------------------------------
  // Before the entry point the sheet is not on the arc yet. It holds the
  // entry point's pose, scaled down toward nothing, and swoops in from the
  // origin, which is what a sheet flying at the reader out of a point in the
  // page looks like. `near` is 0 at the origin and 1 on the arc.
  let near = 1;
  let at: [number, number] | null = null;
  if (depth && p < depth.entry) {
    const u = p / depth.entry;
    near = Math.pow(u, DEPTH.curve);
    p = depth.entry;
    const [ex, ey] = pointAt(p, path.arc);
    const o = path.origin, c = depth.c, w = 1 - u;
    at = [w * w * o.x + 2 * u * w * c.x + u * u * ex, w * w * o.y + 2 * u * w * c.y + u * u * ey];
  }
  const far = 1 - near;


  // --- how this sheet is behaving right now -------------------------------
  const bend = 1 + alive * T.bendBreath * Math.sin(T.bendSpeed * time + seed * 1.7);
  const waveAmp = alive * T.waveAmp * (1 + 0.4 * Math.sin(0.37 * time + seed));
  const waveK = T.waveK + 0.35 * Math.sin(0.21 * time + seed * 2.3);
  const omega = T.waveSpeed + 0.22 * seed;
  // Near edge-on as it leaves the origin, opening to face the reader.
  const tilt = alive * T.tiltAmp * Math.sin(T.tiltSpeed * time + seed * 2.9) + far * DEPTH.turn;

  /**
   * The travelling wave is applied to the tangent angle, not to the turn
   * between cross-sections. Added to the turn it would integrate along the
   * sheet and wrap it around itself; added to the angle it stays a ripple.
   * Amplitude grows toward the trailing edge, which is how a convected wave
   * on a sheet in a flow actually behaves.
   */
  const ripple = (s: number) =>
    waveAmp * Math.pow(s, T.waveRamp) * Math.sin(2 * Math.PI * waveK * s - omega * time + seed * 2);

  // --- rebuild the bent sheet --------------------------------------------
  const xs = new Float64Array(N);
  const ys = new Float64Array(N);
  let base = TANG0;
  xs[0] = 0;
  ys[0] = 0;
  for (let i = 0; i < N - 1; i++) {
    const s = (i + 0.5) / (N - 1);
    const tang = base + ripple(s);
    xs[i + 1] = xs[i] + SEG[i] * Math.cos(tang);
    ys[i + 1] = ys[i] + SEG[i] * Math.sin(tang);
    base += TURN0[i] * bend;
  }

  // --- lay the cross-sections across it ----------------------------------
  const lx = new Float64Array(N), ly = new Float64Array(N);
  const rx = new Float64Array(N), ry = new Float64Array(N);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < N; i++) {
    const s = i / (N - 1);
    // A cross-section turning away from the viewer is foreshortened; past
    // edge-on the sheet shows its back and widens again, so this is |cos|.
    const local = tilt + alive * T.tiltRipple * Math.sin(2 * Math.PI * waveK * s - omega * time + seed * 2 + 1.2);
    const hw = HALFW[i] * Math.max(0.14, Math.abs(Math.cos(local)));
    const dx = Math.cos(RULE0[i]) * hw;
    const dy = Math.sin(RULE0[i]) * hw;
    lx[i] = xs[i] - dx; ly[i] = ys[i] - dy;
    rx[i] = xs[i] + dx; ry[i] = ys[i] + dy;
    if (lx[i] < x0) x0 = lx[i]; if (lx[i] > x1) x1 = lx[i];
    if (rx[i] < x0) x0 = rx[i]; if (rx[i] > x1) x1 = rx[i];
    if (ly[i] < y0) y0 = ly[i]; if (ly[i] > y1) y1 = ly[i];
    if (ry[i] < y0) y0 = ry[i]; if (ry[i] > y1) y1 = ry[i];
  }

  // --- place it on the flight path ---------------------------------------
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const spin = PRESENT + (p - AT_A) * SPIN_PER_PROGRESS + alive * T.spinWobble * Math.sin(0.73 * time + seed) + lean + far * DEPTH.tumble;
  const sc = scaleAt(p, T) * path.scale * near;
  const cs = Math.cos(spin) * sc, sn = Math.sin(spin) * sc;
  const [cx, cy] = at ?? pointAt(p, path.arc);

  let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
  const Lx = new Float64Array(N), Ly = new Float64Array(N);
  const Rx = new Float64Array(N), Ry = new Float64Array(N);
  const put = (x: number, y: number, into: Float64Array, intoY: Float64Array, i: number) => {
    const ax = x - mx, ay = y - my;
    const px = cx + ax * cs - ay * sn;
    const py = cy + ax * sn + ay * cs;
    if (px < bx0) bx0 = px; if (px > bx1) bx1 = px;
    if (py < by0) by0 = py; if (py > by1) by1 = py;
    into[i] = px; intoY[i] = py;
  };
  for (let i = 0; i < N; i++) {
    put(lx[i], ly[i], Lx, Ly, i);
    put(rx[i], ry[i], Rx, Ry, i);
  }

  const r2 = (v: number) => Math.round(v * 100) / 100;
  const parts: string[] = [`M${r2(Lx[0])} ${r2(Ly[0])}`];
  for (let i = 1; i < N; i++) parts.push(`L${r2(Lx[i])} ${r2(Ly[i])}`);
  for (let i = N - 1; i >= 0; i--) parts.push(`L${r2(Rx[i])} ${r2(Ry[i])}`);
  parts.push("Z");

  const pad = 24 * sc;
  return {
    d: parts.join(""),
    x: bx0 - pad,
    y: by0 - pad,
    w: bx1 - bx0 + pad * 2,
    h: by1 - by0 + pad * 2,
    lx: Lx, ly: Ly, rx: Rx, ry: Ry,
  };
}
