/**
 * The flight the Works thumbnails arrive on.
 *
 * WHAT THE BOARD DRAWS (Figma 25:971, six frames)
 * Frame one: five thumbnails strung out from the left, small and low and
 * almost flat, climbing and swelling to the right, and bending harder the
 * further they get — the last of them nearly folded. The arrow runs left to
 * right. Frame two is a close-up of the far end: the line arcs up, turns hard
 * at the right edge and sweeps back leftward along the bottom, the arrow
 * ending pointing left. Frame three is the row the frame itself draws —
 * small, large, small, all of them flat — with the arrow coming up from below
 * the frame into the leftmost one.
 *
 * So it is one long loop that the thumbnails ride in before they lay
 * themselves out: in from the left, round the right-hand end, back along the
 * bottom, out under the left, and up into their places. Not a slide.
 *
 * HOW IT IS BUILT
 * A thumbnail is a sheet of paper, not a rectangle: the same inextensible
 * bending surface the hero's posters are drawn on, so the artwork bends,
 * foreshortens and flashes edge-on with the paper rather than sitting flat
 * behind a shape. The difference is that this sheet is *flat* at rest —
 * the frame draws a plain rectangle — so the bend is raised from nothing by
 * the flight and taken back to nothing at the landing. At flex 0 the mesh is
 * exactly the rectangle the row holds, which is what lets the canvas hand the
 * row back to the DOM without anything moving.
 */

/** Cross-sections along the long axis. Enough to read a fold, cheap to draw. */
export const STATIONS = 16;

/** The thumbnail, flat, in design pixels — the slot the frame draws. */
export const CARD = { w: 266.68, h: 148.755 } as const;

/**
 * The loop, as the board draws it: x, y, scale, how hard the sheet is bent,
 * and how far it has turned, in degrees. Read in the section's own design
 * pixels, with the row the thumbnails land in at y 400.
 */
const PATH: readonly (readonly [number, number, number, number, number])[] = [
  [-340, 430, 0.26, 0.10, -6],
  [150, 402, 0.44, 0.34, -11],
  [620, 336, 0.70, 0.62, -17],
  [1070, 252, 1.0, 0.86, -24],
  [1430, 296, 1.28, 1.0, -31],
  [1512, 148, 1.12, 0.92, -25],
  [1150, 112, 0.88, 0.72, -17],
  [660, 320, 0.74, 0.55, -11],
  [190, 556, 0.54, 0.34, -6],
  [-150, 700, 0.34, 0.18, -3],
  [110, 548, 0.42, 0.1, -1],
] as const;

/** How hard the sheet curls at flex 1, as a total turn along its length. */
const BEND = 1.15;
/** The travelling ripple, as the hero's sheets carry it. */
const WAVE = { amp: 0.34, k: 1.15, ramp: 1.6, speed: 3.1 } as const;
/** How far a cross-section turns out of frame, which is what pinches it. */
const TILT = { amp: 0.62, ripple: 0.3 } as const;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Catmull-Rom through the key points, so the line has no corners in it. */
function along(u: number): [number, number, number, number, number] {
  const n = PATH.length;
  const f = clamp01(u) * (n - 1);
  const i = Math.min(n - 2, Math.floor(f));
  const t = f - i;
  const p0 = PATH[Math.max(0, i - 1)];
  const p1 = PATH[i];
  const p2 = PATH[i + 1];
  const p3 = PATH[Math.min(n - 1, i + 2)];
  const out = [0, 0, 0, 0, 0] as [number, number, number, number, number];
  for (let k = 0; k < 5; k++) {
    const a = p1[k];
    const b = 0.5 * (p2[k] - p0[k]);
    const c = p0[k] - 2.5 * p1[k] + 2 * p2[k] - 0.5 * p3[k];
    const d = 0.5 * (p3[k] - p0[k]) + 1.5 * (p1[k] - p2[k]);
    out[k] = a + b * t + c * t * t + d * t * t * t;
  }
  return out;
}

/** Where a card is on the loop: position, size, bend, turn. */
export type Pose = { x: number; y: number; scale: number; flex: number; spin: number };

export function poseAt(u: number): Pose {
  const [x, y, scale, flex, deg] = along(u);
  return { x, y, scale, flex, spin: (deg * Math.PI) / 180 };
}

/** Blend two poses — the loop easing into the place the row keeps for it. */
export function blend(a: Pose, b: Pose, t: number): Pose {
  const k = 1 - Math.pow(1 - clamp01(t), 3);
  return {
    x: a.x + (b.x - a.x) * k,
    y: a.y + (b.y - a.y) * k,
    scale: a.scale + (b.scale - a.scale) * k,
    flex: a.flex + (b.flex - a.flex) * k,
    spin: a.spin + (b.spin - a.spin) * k,
  };
}

/** One card, meshed and placed, ready to clip and dress. */
export type Mesh = {
  lx: Float64Array;
  ly: Float64Array;
  rx: Float64Array;
  ry: Float64Array;
  x: number;
  y: number;
  w: number;
  h: number;
};

/**
 * Build one card.
 *
 * The spine runs along the card's long axis and is turned a little at each
 * step, which bends it as a cylinder — paper bends, it does not stretch, so
 * the step lengths never change. On top of that runs a wave that travels from
 * the leading edge to the trailing one and grows as it goes, which is what a
 * sheet in a flow actually does. Cross-sections that turn away from the
 * viewer are foreshortened; that is what pinches the outline and, at the
 * extreme, flashes the card down to a sliver.
 *
 * At flex 0 every one of those is zero and the mesh is the plain rectangle.
 */
export function meshAt(pose: Pose, time: number, seed: number): Mesh {
  const n = STATIONS;
  const seg = CARD.w / (n - 1);
  const half = CARD.h / 2;
  const flex = pose.flex;

  const ripple = (s: number) =>
    flex * WAVE.amp * Math.pow(s, WAVE.ramp) *
    Math.sin(2 * Math.PI * WAVE.k * s - WAVE.speed * time + seed * 2);

  // --- the bent spine ----------------------------------------------------
  const xs = new Float64Array(n);
  const ys = new Float64Array(n);
  let base = 0;
  for (let i = 0; i < n - 1; i++) {
    const s = (i + 0.5) / (n - 1);
    const tang = base + ripple(s);
    xs[i + 1] = xs[i] + seg * Math.cos(tang);
    ys[i + 1] = ys[i] + seg * Math.sin(tang);
    // A smooth arc rather than a constant curl: the card folds most across
    // its middle, which is how a held sheet gives.
    base += (flex * BEND * Math.sin(Math.PI * s)) / (n - 1);
  }

  // --- the cross-sections ------------------------------------------------
  const lx = new Float64Array(n), ly = new Float64Array(n);
  const rx = new Float64Array(n), ry = new Float64Array(n);
  const turn = flex * TILT.amp * Math.sin(1.7 * time + seed * 2.9);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < n; i++) {
    const s = i / (n - 1);
    const local = turn + flex * TILT.ripple *
      Math.sin(2 * Math.PI * WAVE.k * s - WAVE.speed * time + seed * 2 + 1.2);
    const hw = half * Math.max(0.14, Math.abs(Math.cos(local)));
    lx[i] = xs[i]; ly[i] = ys[i] - hw;
    rx[i] = xs[i]; ry[i] = ys[i] + hw;
    if (ly[i] < y0) y0 = ly[i];
    if (ry[i] > y1) y1 = ry[i];
    if (xs[i] < x0) x0 = xs[i];
    if (xs[i] > x1) x1 = xs[i];
  }

  // --- place it ----------------------------------------------------------
  const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
  const cs = Math.cos(pose.spin) * pose.scale;
  const sn = Math.sin(pose.spin) * pose.scale;
  let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
  const put = (into: Float64Array, intoY: Float64Array, i: number) => {
    const ax = into[i] - mx, ay = intoY[i] - my;
    const px = pose.x + ax * cs - ay * sn;
    const py = pose.y + ax * sn + ay * cs;
    if (px < bx0) bx0 = px; if (px > bx1) bx1 = px;
    if (py < by0) by0 = py; if (py > by1) by1 = py;
    into[i] = px; intoY[i] = py;
  };
  for (let i = 0; i < n; i++) { put(lx, ly, i); put(rx, ry, i); }

  const pad = 3;
  return {
    lx, ly, rx, ry,
    x: bx0 - pad, y: by0 - pad,
    w: bx1 - bx0 + pad * 2, h: by1 - by0 + pad * 2,
  };
}
