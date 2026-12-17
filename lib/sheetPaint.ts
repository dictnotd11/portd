import { STATIONS, type Sheet } from "./posters";

/**
 * Drawing a sheet on a 2D canvas: its outline, and its artwork bent over it.
 * Shared by every deck (the hero's posters, the Works page's rail), so a
 * picture bends the same way wherever a sheet flies.
 */

/** The sheet's outline as the current path, ready to clip or fill. */
export function traceSheet(ctx: CanvasRenderingContext2D, s: Sheet) {
  ctx.beginPath();
  ctx.moveTo(s.lx[0], s.ly[0]);
  for (let i = 1; i < STATIONS; i++) ctx.lineTo(s.lx[i], s.ly[i]);
  for (let i = STATIONS - 1; i >= 0; i--) ctx.lineTo(s.rx[i], s.ry[i]);
  ctx.closePath();
}

/**
 * Lay the artwork over the mesh, one strip per pair of cross-sections.
 *
 * A strip is not quite a parallelogram, so each one is fitted rather than
 * hung off a corner: the edge vectors are averaged across the strip and
 * the origin placed so the parallelogram shares the strip's centre. The
 * residual is a fraction of a pixel at this strip count, and the clip
 * around the whole silhouette takes the overspill either way.
 */
export function dressSheet(ctx: CanvasRenderingContext2D, s: Sheet, img: HTMLImageElement, step = 1) {
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;
  if (!iw || !ih) return;
  const strip = iw / (STATIONS - 1);
  // Canvas pixels per board pixel, from the transform the caller set.
  const m = ctx.getTransform();
  const screen = Math.hypot(m.a, m.b);
  for (let i = 0; i < STATIONS - 1; i += step) {
    // The artwork runs along the spine from the sheet's last station to
    // its first. Laid the other way the basis is left handed and every
    // poster comes out mirrored — legible until a word appears on it.
    // A step wider than one station lumps several strips into one quad:
    // the bend goes coarse, which no eye catches on a sheet crossing the
    // frame in half a second, and the draw cost falls with it.
    const k = Math.min(STATIONS - 1, i + step);
    const j = STATIONS - 1 - k;
    const ax = s.lx[k], ay = s.ly[k];
    const bx = s.rx[k], by = s.ry[k];
    const cx = s.lx[i], cy = s.ly[i];
    const dx = s.rx[i], dy = s.ry[i];

    const ux = ((cx - ax) + (dx - bx)) / 2;
    const uy = ((cy - ay) + (dy - by)) / 2;
    const vx = ((bx - ax) + (dx - cx)) / 2;
    const vy = ((by - ay) + (dy - cy)) / 2;
    const ox = (ax + bx + cx + dx) / 4 - (ux + vx) / 2;
    const oy = (ay + by + cy + dy) / 4 - (uy + vy) / 2;

    // Neighbouring strips overlap by a screen pixel on each side; without it
    // their antialiased edges show as hairlines. The overlap is counted on
    // screen, not in the picture: a 1000 px picture on a 250 px sheet needs
    // four of its own pixels to cover one of the screen's.
    const wide = (k - i) * strip;
    const onScreen = Math.hypot(ux, uy) * screen || 1;
    const lap = Math.max(1.5, (wide / onScreen) * 1.25);
    const s0 = Math.max(0, j * strip - lap);
    const s1 = Math.min(iw, j * strip + wide + lap);
    const d0 = (s0 - j * strip) / wide;
    const d1 = (s1 - j * strip) / wide;

    ctx.save();
    ctx.transform(ux, uy, vx, vy, ox, oy);
    ctx.drawImage(img, s0, 0, s1 - s0, ih, d0, 0, d1 - d0, 1);
    ctx.restore();
  }
}
