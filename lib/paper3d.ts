/**
 * A poster as a real sheet of paper in space.
 *
 * The reference the owner gave (the After Effects "flying paper" set-up, a
 * flat layer bent with CC Cylinder) is a rectangle of paper bent into part of
 * a cylinder, turned in three dimensions and seen in perspective. That is all
 * this is:
 *
 *   · the sheet is the project picture's own rectangle, 1.545 : 1;
 *   · it bows two ways at once, like a poster mocked up on a swelling
 *     surface: across its width (`cu`) and down its height (`cv`), each an
 *     arc of even curvature given as half the angle it spans, in radians
 *     (0 flat; the sign says which way it bows, so the two together make it
 *     bulge or hollow);
 *   · it is turned by yaw (about the vertical), pitch (about the horizontal)
 *     and roll (in the picture plane), in that order;
 *   · it is seen through a lens of focal length `focal` board pixels, centred
 *     on the sheet, so its near side grows and its far side shrinks. The eye
 *     can be moved off the sheet's centre (`eye`), and then what is nearer or
 *     farther also slides, as when a sheet is looked at from the side.
 *
 * The three sheets the owner drew for the Works page (Figma 44:2707–2709,
 * with a cross on each showing which way the picture swells) are poses of
 * exactly this sheet, fitted by script to the shapes and to the crosses.
 */

export const PAPER = { w: 357, h: 231 } as const;

export type Pose = {
  /** Centre on the board, in board pixels. */
  x: number;
  y: number;
  /** Size: 1 is a 357 × 231 sheet. */
  s: number;
  yaw: number;
  pitch: number;
  roll: number;
  /** Bow across the width, and down the height, in radians. */
  cu: number;
  cv: number;
  /** A wave running through the paper from its left edge to its right (none if absent). */
  wave?: Wave;
};

export type Wave = {
  /** How far it turns the paper at its steepest, in radians, at the middle of the sheet; a little less at the left edge and more at the right. */
  bend: number;
  /** Waves across the width: 1 is one whole S. */
  count: number;
  /** Where the wave is, in radians: growing, it runs to the right. */
  phase: number;
};

/**
 * Columns across and rows down the sheet of the drawn mesh. The sheet bows
 * both ways, so both need to be fine: with six rows a sheet bowed a radian
 * down its height turned a sixth of a radian at every row, and showed it as
 * a row of creases. At this density no step turns more than about 0.05 rad.
 */
export const COLS = 44;
export const ROWS = 30;

/**
 * The sheet as a mesh, ready to draw: for each vertex its place on the board
 * (px, py), the perspective weight (w, 1 at the sheet's centre depth) so a
 * renderer can map the picture without warping it, the picture coordinate
 * (u, v), and how squarely the paper faces the viewer there (face, 0…1).
 */
export type Mesh = {
  px: Float32Array;
  py: Float32Array;
  w: Float32Array;
  u: Float32Array;
  v: Float32Array;
  face: Float32Array;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
};

/** Moves a sheet across the board as it is, in place. */
export function shiftMesh(m: Mesh, dx: number, dy: number) {
  if (!dx && !dy) return;
  for (let i = 0; i < m.px.length; i++) { m.px[i] += dx; m.py[i] += dy; }
  m.x0 += dx; m.x1 += dx; m.y0 += dy; m.y1 += dy;
}

/** Where the eye stands, in board pixels from the sheet's own centre. */
export type Eye = { x: number; y: number };
const FACING: Eye = { x: 0, y: 0 };

/**
 * One row of a sheet with a wave in it, seen from its edge: how far the paper
 * is turned at each column and where that puts it. The turn is walked along
 * the paper, so it bends without stretching. The wave runs a little aslant,
 * the lower edge behind the upper, and leaves the row's middle where it was.
 */
function waved(ku: number, w: Wave, fv: number) {
  const turn = new Float64Array(COLS + 1), x = new Float64Array(COLS + 1), z = new Float64Array(COLS + 1);
  const step = PAPER.w / COLS;
  const bent = (fu: number) => (fu - 0.5) * PAPER.w * ku
    + w.bend * (0.75 + 0.5 * fu) * Math.cos(2 * Math.PI * w.count * (fu + 0.12 * fv) - w.phase);
  let mx = 0, mz = 0;
  for (let c = 0; c <= COLS; c++) {
    turn[c] = bent(c / COLS);
    if (c) {
      const mid = bent((c - 0.5) / COLS);
      x[c] = x[c - 1] + Math.cos(mid) * step;
      z[c] = z[c - 1] + Math.sin(mid) * step;
    }
    mx += x[c]; mz += z[c];
  }
  mx /= COLS + 1; mz /= COLS + 1;
  const flat = ku ? (1 - Math.sin((ku * PAPER.w) / 2) / ((ku * PAPER.w) / 2)) / ku : 0;
  for (let c = 0; c <= COLS; c++) { x[c] -= mx; z[c] += flat - mz; }
  return { turn, x, z };
}

export function paperMesh(p: Pose, focal: number, eye: Eye = FACING): Mesh {
  const n = (COLS + 1) * (ROWS + 1);
  const px = new Float32Array(n), py = new Float32Array(n), w = new Float32Array(n);
  const u = new Float32Array(n), v = new Float32Array(n), face = new Float32Array(n);
  const W = PAPER.w, H = PAPER.h;
  const ku = Math.abs(p.cu) > 1e-5 ? p.cu / (W / 2) : 0;
  const kv = Math.abs(p.cv) > 1e-5 ? p.cv / (H / 2) : 0;
  // The bowed sheet sits about its own depth centre, so turning it pivots
  // round the middle of the paper, not round the plane of its corners.
  const zMid = (ku ? (1 - Math.sin(p.cu) / p.cu) / ku : 0) + (kv ? (1 - Math.sin(p.cv) / p.cv) / kv : 0);
  const cy = Math.cos(p.yaw), sy = Math.sin(p.yaw);
  const cp = Math.cos(p.pitch), sp = Math.sin(p.pitch);
  const cr = Math.cos(p.roll), sr = Math.sin(p.roll);
  // R = Rz(roll) · Rx(pitch) · Ry(yaw)
  const rot = (x: number, y: number, z: number): [number, number, number] => {
    // yaw
    const x1 = cy * x + sy * z, z1 = -sy * x + cy * z;
    // pitch
    const y2 = cp * y - sp * z1, z2 = sp * y + cp * z1;
    // roll
    return [cr * x1 - sr * y2, sr * x1 + cr * y2, z2];
  };
  const wave = p.wave && Math.abs(p.wave.bend) > 1e-4 ? p.wave : null;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  let i = 0;
  for (let r = 0; r <= ROWS; r++) {
    const fv = r / ROWS;
    const b = (fv - 0.5) * H;
    const tv = b * kv;
    const Y = kv ? Math.sin(tv) / kv : b;
    const Zv = kv ? (1 - Math.cos(tv)) / kv : 0;
    const row = wave ? waved(ku, wave, fv) : null;
    for (let c = 0; c <= COLS; c++, i++) {
      const fu = c / COLS;
      const a = (fu - 0.5) * W;
      const tu = wave ? row!.turn[c] : a * ku;
      const X = wave ? row!.x[c] : ku ? Math.sin(tu) / ku : a;
      const Z = (wave ? row!.z[c] : ku ? (1 - Math.cos(tu)) / ku : 0) + Zv - zMid;
      const [qx, qy, qz] = rot(X * p.s, Y * p.s, Z * p.s);
      const ww = (focal + qz) / focal;
      px[i] = p.x + eye.x + (qx - eye.x) / ww;
      py[i] = p.y + eye.y + (qy - eye.y) / ww;
      w[i] = ww;
      u[i] = fu;
      v[i] = fv;
      // The paper's normal there (the cross of its two bowed directions),
      // turned the same way; its depth part is how squarely it faces us.
      const su = Math.sin(tu), cuu = Math.cos(tu), sv = Math.sin(tv), cvv = Math.cos(tv);
      const [nx, ny, nz] = rot(-su * cvv, -cuu * sv, cuu * cvv);
      face[i] = Math.abs(nz) / (Math.hypot(nx, ny, nz) || 1);
      if (px[i] < x0) x0 = px[i]; if (px[i] > x1) x1 = px[i];
      if (py[i] < y0) y0 = py[i]; if (py[i] > y1) y1 = py[i];
    }
  }
  return { px, py, w, u, v, face, x0, y0, x1, y1 };
}
