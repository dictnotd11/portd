/**
 * The cursor's lens, shared.
 *
 * The torn-ink shape the cursor wraps a button in (components/Cursor.tsx) is
 * also the shape the page transition floods the screen with
 * (components/PageTransition.tsx), so its drawing lives here: the noise that
 * tears the edge, the rounded box it is torn from, and where the lens is
 * right now, so a transition can start from exactly where the lens stands.
 */

/* Value noise and its turbulence, as in hover-17's shader: the edge is pushed
   out and pulled in by the sum of |noise| over four octaves. */
const hash = (x: number, y: number) => {
  const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return h - Math.floor(h);
};
const noise = (x: number, y: number) => {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
};
export const turbulence = (x: number, y: number) => {
  let t = 0, w = 0.5;
  for (let i = 0; i < 4; i++) { t += noise(x, y) * w; x *= 2; y *= 2; w *= 0.5; }
  return t / 0.9375;
};

/* A point and its outward normal at distance s along a rounded rectangle's
   edge, starting at the top-left end of the top side, clockwise. */
export function edgeAt(s: number, w: number, h: number, r: number) {
  const sx = w - 2 * r, sy = h - 2 * r, arc = (Math.PI * r) / 2;
  const legs = [sx, arc, sy, arc, sx, arc, sy, arc];
  let i = 0;
  while (i < 7 && s > legs[i]) { s -= legs[i]; i++; }
  const hx = w / 2 - r, hy = h / 2 - r;
  const corner = (cx: number, cy: number, a0: number) => {
    const a = a0 + (r > 0 ? s / r : 0);
    return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, nx: Math.cos(a), ny: Math.sin(a) };
  };
  switch (i) {
    case 0: return { x: -hx + s, y: -h / 2, nx: 0, ny: -1 };
    case 1: return corner(hx, -hy, -Math.PI / 2);
    case 2: return { x: w / 2, y: -hy + s, nx: 1, ny: 0 };
    case 3: return corner(hx, hy, 0);
    case 4: return { x: hx - s, y: h / 2, nx: 0, ny: 1 };
    case 5: return corner(-hx, hy, Math.PI / 2);
    case 6: return { x: -w / 2, y: hy - s, nx: -1, ny: 0 };
    default: return corner(-hx, -hy, Math.PI);
  }
}
export const EDGE_POINTS = 120;

/* The box a button's word actually fills, measured round the letters
   themselves. A label's own box can be far wider than its word (Contact's
   heading spans its whole column, set right) or shorter (a label on two lines
   keeps a box one line tall). So the width is the letters' own, measured as
   text, and the height is the roll's window — the face itself slides up as
   the word rolls, the window it shows through stays put. */
const range = typeof document !== "undefined" ? document.createRange() : null;
export function wordBox(el: Element) {
  const box = el.getBoundingClientRect();
  if (!range) return box;
  const roll = el.querySelector(".roll");
  range.selectNodeContents(roll?.querySelector(".rollFace") ?? el);
  const t = range.getBoundingClientRect();
  if (t.width <= 0) return box;
  const v = roll ? roll.getBoundingClientRect() : t;
  return { left: t.left, width: t.width, top: v.top, height: v.height };
}

/**
 * How the page draws an element: the scale and turn of everything it stands
 * in (the Works page's board is scaled to fit the window, Contact's card is
 * tilted), without its place. A copy of a word is set outside all that; unless
 * it is drawn the same way its letters stand beside the word's own (BUGS H15).
 */
export function drawnAs(el: Element) {
  let m = new DOMMatrix();
  for (let n: Element | null = el; n; n = n.parentElement) {
    const t = getComputedStyle(n).transform;
    if (t === "none") continue;
    const k = new DOMMatrix(t);
    m = new DOMMatrix([k.a, k.b, k.c, k.d, 0, 0]).multiply(m);
  }
  return m;
}

/** Where the cursor's lens is, as it was last drawn: centre, size, boil. */
export const lensNow = { x: 0, y: 0, w: 0, h: 0, boil: 0 };
/**
 * The pink circle standing round a project page's PREV. / NEXT thumbnail
 * (lib/pagerHover.ts), in screen px: the page transition floods out of it.
 */
export const blobNow = { x: 0, y: 0, w: 0, h: 0 };

/**
 * A rounded box (corner = half its short side) with a torn edge, as a CSS
 * polygon in the coordinates of an element `pad` px larger on every side
 * than the box (or, with `screen`, of the window). `cx`, `cy` are the box's centre on screen, which seeds the
 * noise so the tear stays put on the page as the shape moves.
 */
export function tornPolygon(
  cx: number, cy: number, w: number, h: number,
  { pad, amp, grain, boil, points = EDGE_POINTS, screen = false }: { pad: number; amp: number; grain: number; boil: number; points?: number; screen?: boolean },
) {
  const r = Math.min(w, h) / 2;
  // `screen`: the polygon is for an element covering the window from its
  // top-left corner, so the same shape can clip something else on screen.
  const ox = screen ? cx : w / 2 + pad, oy = screen ? cy : h / 2 + pad;
  const len = 2 * (w - 2 * r) + 2 * (h - 2 * r) + 2 * Math.PI * r;
  const pts: string[] = [];
  for (let i = 0; i < points; i++) {
    const p = edgeAt((i / points) * len, w, h, r);
    const gx = (cx + p.x) * grain, gy = (cy + p.y) * grain;
    const d = (turbulence(gx + boil, gy - boil * 0.6) - 0.5) * 2 * amp;
    pts.push(`${(ox + p.x + p.nx * d).toFixed(1)}px ${(oy + p.y + p.ny * d).toFixed(1)}px`);
  }
  return `polygon(${pts.join(",")})`;
}
