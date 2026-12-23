/**
 * Sheets that never touch (owner, 2026-12-23: a poster on its way turned and
 * its corner ran into the edge of the one above it).
 *
 * Paper in the air rides on the air between the sheets: as two come close,
 * the air pushes them apart. Each frame the room between every two
 * neighbours is measured along the line between their centres, on their real
 * outlines (bent, turned and in perspective), and where it is less than
 * `least` the two are moved apart by what is missing.
 *
 * The push comes on gradually (`soft`), so nothing jerks when a corner comes
 * near. What stays put is the point of the strip the reader is on: standing
 * still, the middle sheet does not move at all, and between two slots the two
 * sheets share the push in the measure of how near each is to the middle. So
 * the hand-over from one sheet to the next has no step in it.
 */
import { COLS, ROWS, type Mesh } from "./paper3d";

type Pt = [number, number];

/** The sheet's edge, all the way round, as a few dozen vertices of its mesh. */
export function outlineOf(m: Mesh): Pt[] {
  const out: Pt[] = [];
  const row = COLS + 1;
  const add = (r: number, c: number) => out.push([m.px[r * row + c], m.py[r * row + c]]);
  for (let c = 0; c < COLS; c += 4) add(0, c);
  for (let r = 0; r < ROWS; r += 3) add(r, COLS);
  for (let c = COLS; c > 0; c -= 4) add(ROWS, c);
  for (let r = ROWS; r > 0; r -= 3) add(r, 0);
  return out;
}

/** How far outline `o` reaches along (dx, dy) on the line `across`: the far side (+1) or the near one (-1). */
function reach(o: Pt[], across: number, dx: number, dy: number, side: 1 | -1) {
  let best = NaN;
  for (let i = 0; i < o.length; i++) {
    const [ax, ay] = o[i], [bx, by] = o[(i + 1) % o.length];
    const a = ay * dx - ax * dy, b = by * dx - bx * dy;
    if ((a > across) === (b > across)) continue;
    const t = (across - a) / (b - a);
    const along = (ax + (bx - ax) * t) * dx + (ay + (by - ay) * t) * dy;
    if (!(side * along <= side * best)) best = along;
  }
  return best;
}

/**
 * How far B could move back towards A before they touch, along (dx, dy); less
 * than nothing when they overlap, Infinity when they would pass each other.
 */
export function roomBetween(A: Pt[], B: Pt[], dx: number, dy: number) {
  let room = Infinity;
  const at = (x: number, y: number) => {
    const across = y * dx - x * dy;
    const gap = reach(B, across, dx, dy, -1) - reach(A, across, dx, dy, 1);
    if (gap < room) room = gap;
  };
  for (const [x, y] of A) at(x, y);
  for (const [x, y] of B) at(x, y);
  return room;
}

/** Nothing while there is room, then all that is missing, passing smoothly from one to the other. */
const soften = (missing: number, soft: number) =>
  missing > soft * 8 ? missing : soft * Math.log1p(Math.exp(missing / soft));

/**
 * How far to move each sheet of the strip. `sheets` runs from the way out to
 * the way in, each with its place `u` on the rail, its centre and its outline.
 */
export function apart(sheets: { u: number; x: number; y: number; edge: Pt[] }[], least: number): Pt[] {
  const move: Pt[] = sheets.map(() => [0, 0]);
  if (least <= 0) return move;
  const soft = least / 6;
  for (let i = 1; i < sheets.length; i++) {
    const a = sheets[i - 1], b = sheets[i];
    const d = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const dx = (b.x - a.x) / d, dy = (b.y - a.y) / d;
    const push = soften(least - roomBetween(a.edge, b.edge, dx, dy), soft);
    // Past the middle the whole push moves the outer sheet; across it, both share.
    const toB = b.u <= 0 ? 0 : a.u >= 0 ? 1 : b.u / (b.u - a.u);
    for (let j = 0; j < sheets.length; j++) {
      const k = j < i ? toB - 1 : toB;
      move[j][0] += dx * push * k;
      move[j][1] += dy * push * k;
    }
  }
  return move;
}
