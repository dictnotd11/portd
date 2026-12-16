"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { posters } from "@/lib/content";
import { prefersReducedMotion } from "@/lib/motion";
import {
  AT_A,
  AT_B,
  arcAt,
  deckClock,
  lapAt,
  leadOf,
  STATIONS,
  DESK_PATH,
  type PosterPath,
  type Sheet,
  buildSheet,
} from "@/lib/posters";
import { usePosterTuning } from "./PosterTuning";
import { useShown } from "@/lib/useShown";
import { tokens } from "@/lib/tokens";
import { r } from "@/lib/px";

gsap.registerPlugin(ScrollTrigger);


/**
 * The opening.
 *
 * There is no longer one. The hero used to deal a hand of six across the arc
 * before the three that stay took over, and the canvas used to be faded up
 * behind it — an entrance the board did not ask for. The deck is simply
 * running when the page opens: each of the three sheets starts at the
 * position the design draws it at, so the first frame the reader sees is the
 * frame, and from there they drift at the steady pace, one new face every
 * `interval` seconds. Nothing starts, so nothing can start twice.
 */

/**
 * Leaving the hero.
 *
 * The deck answers the scrollbar from the first pixel of it. `sweep` is how
 * far along the circle the page carries it over the hero's own height, in
 * laps, on top of whatever the clock was doing: scroll down and the deck runs
 * away round the arc, stop and it keeps the steady drift from wherever it got
 * to, scroll back up and it runs the same ground backwards — the clock does
 * not rewind, but the sweep does, which is what makes the return read as the
 * film going back rather than as a second departure.
 *
 * Nothing fades. A sheet is at full strength wherever it is, and it leaves by
 * going off the board, not by thinning out.
 */
const LEAVE = { from: "top top", to: "bottom top", sweep: tokens.motion.posters.leaveSweep } as const;

/**
 * The posters flying through the hero.
 *
 * They ride a circular arc fitted through the two positions the design draws:
 * up from below the frame, over the top right, and out past the right edge.
 * The canvas runs `reach` below the hero and the lap starts under that, so a
 * rising sheet comes up from under the screen's bottom edge and is never cut
 * by the hero's own edge in the middle of a tall screen.
 * The sheet is the silhouette measured off the Figma file, bending and
 * rippling as an inextensible sheet does — see lib/posters.ts.
 *
 * Each poster carries a project thumbnail, and carries it *on* the sheet
 * rather than behind a hole cut in its shape: the sheet is a ruled surface, so
 * it comes with a mesh of cross-sections, and the artwork is drawn one strip
 * per cross-section with the strip's own affine map. The picture therefore
 * bends, foreshortens and flashes edge-on with the paper. That is what canvas
 * is here for; an SVG image can only ever be clipped, never warped.
 *
 * A new poster enters every three seconds. Artwork changes while a poster is
 * off frame, so a sheet is never seen swapping its own face.
 */
export default function Posters({ path = DESK_PATH, className = "posters" }: { path?: PosterPath; className?: string }) {
  const tuning = usePosterTuning();
  const tuningRef = useRef(tuning);
  tuningRef.current = tuning;
  const canvas = useRef<HTMLCanvasElement>(null);
  const shown = useShown(canvas);

  useEffect(() => {
    const el = canvas.current;
    if (!el || !shown) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    // The board this deck flies over, in that board's own design pixels.
    const BOARD_W = path.board.w;
    // The canvas: the hero's board plus the reach under it.
    const BOARD_H = path.board.h + path.reach;
    const COUNT = path.count;
    const CYCLE = path.count * path.interval;
    const LEAD = leadOf(path);
    // Lap offsets: the first sheet sits where the design draws it, the rest
    // evenly round the lap from there.
    const OFFSETS = Array.from({ length: COUNT }, (_, i) => (lapAt(AT_A, LEAD) + i / COUNT) % 1);

    // --- artwork ----------------------------------------------------------
    // Decoded once and kept. Until one is ready the sheet shows its paper
    // colour, so a poster is never a hole in the page.
    const art: (HTMLImageElement | null)[] = posters.map((c) => {
      if (!c.image) return null;
      const img = new Image();
      img.decoding = "async";
      img.src = c.image;
      return img;
    });

    // --- the backing store ------------------------------------------------
    // The board is laid out in rem, so its pixel size follows the viewport.
    // Drawing stays in design units; this is the only place that knows about
    // device pixels.
    let scale = 1;
    /** Returns true when the backing store changed, so the board needs a full wipe. */
    const fit = () => {
      const r = el.getBoundingClientRect();
      if (!r.width) return false;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(r.width * dpr);
      const h = Math.round(r.height * dpr);
      if (w === el.width && h === el.height) return false;
      el.width = w;
      el.height = h;
      scale = w / BOARD_W;
      return true;
    };
    fit();

    const trace = (s: Sheet) => {
      ctx.beginPath();
      ctx.moveTo(s.lx[0], s.ly[0]);
      for (let i = 1; i < STATIONS; i++) ctx.lineTo(s.lx[i], s.ly[i]);
      for (let i = STATIONS - 1; i >= 0; i--) ctx.lineTo(s.rx[i], s.ry[i]);
      ctx.closePath();
    };

    /**
     * Lay the artwork over the mesh, one strip per pair of cross-sections.
     *
     * A strip is not quite a parallelogram, so each one is fitted rather than
     * hung off a corner: the edge vectors are averaged across the strip and
     * the origin placed so the parallelogram shares the strip's centre. The
     * residual is a fraction of a pixel at this strip count, and the clip
     * around the whole silhouette takes the overspill either way.
     */
    const dress = (s: Sheet, img: HTMLImageElement, step = 1) => {
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      if (!iw || !ih) return;
      const strip = iw / (STATIONS - 1);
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

        // Half a source pixel of overlap on each side; without it the strips
        // show as hairlines wherever the sheet is stretched on screen.
        const wide = (k - i) * strip;
        const s0 = Math.max(0, j * strip - 0.5);
        const s1 = Math.min(iw, j * strip + wide + 0.5);
        const d0 = (s0 - j * strip) / wide;
        const d1 = (s1 - j * strip) / wide;

        ctx.save();
        ctx.transform(ux, uy, vx, vy, ox, oy);
        ctx.drawImage(img, s0, 0, s1 - s0, ih, d0, 0, d1 - d0, 1);
        ctx.restore();
      }
    };

    /**
     * Where each poster was last drawn. Only those rectangles are cleared, not
     * the whole board: at two device pixels per design pixel the board is some
     * four million of them, and three poster-sized patches are a fraction of
     * that. The sheet already reports its own bounds, so this is free.
     */
    type Box = { x: number; y: number; w: number; h: number };
    const last: (Box | null)[] = new Array(COUNT).fill(null);

    const draw = (i: number, carried: number, p: number, time: number, alive: number, step = 1, seed = i * 2.1, lean = 0) => {
      const img = art[carried % posters.length];
      // A poster is its artwork and nothing else. The flat green the frame
      // carries is a note asking for a picture, not a state to fall back on,
      // so a sheet with no picture to put on it is not drawn at all.
      if (!img || !img.complete || !img.naturalWidth) return null;
      const sheet = buildSheet(p, time, seed, alive, tuningRef.current, path, lean);
      // Off the board, it is not drawn at all — and on it, it is drawn at full
      // strength. Nothing fades: a sheet arrives by crossing an edge and
      // leaves the same way, and the path is fitted so that both happen at
      // the edge rather than in the middle of the hero.
      if (sheet.x > BOARD_W || sheet.x + sheet.w < 0 || sheet.y > BOARD_H || sheet.y + sheet.h < 0) return null;

      ctx.save();
      trace(sheet);
      ctx.clip();
      dress(sheet, img, step);
      ctx.restore();
      return { x: sheet.x, y: sheet.y, w: sheet.w, h: sheet.h };
    };

    const wipe = (all: boolean) => {
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      if (all) {
        ctx.clearRect(0, 0, BOARD_W, BOARD_H);
        last.fill(null);
        return;
      }
      for (let i = 0; i < last.length; i++) {
        const b = last[i];
        if (b) ctx.clearRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
        last[i] = null;
      }
    };

    // Reduced motion: hold the exact composition the design draws.
    if (prefersReducedMotion()) {
      const still = () => {
        fit();
        wipe(true);
        draw(0, 0, AT_A, 0, 0);
        draw(1, 1, AT_B, 0, 0);
      };
      still();
      // Artwork decodes after the first paint; redraw when it lands.
      art.forEach((img) => img?.decode().then(still).catch(() => {}));
      const ro = new ResizeObserver(still);
      ro.observe(el);
      return () => ro.disconnect();
    }

    const laps = new Array(COUNT).fill(-1);
    /**
     * Parked sheets. Once the reader has scrolled far enough that the
     * canvas's bottom edge is on screen, a sheet starting a new lap would
     * come up through that edge, cut, in plain sight. So a sheet that laps
     * while the edge shows is parked — not drawn — until it laps again with
     * the edge out of sight, or the scroll winds it back to where it left.
     * The hero empties as it is scrolled away instead of refilling under a
     * visible cut. `parked[i]` is the lap it was parked on, or -1.
     */
    const parked = new Array(COUNT).fill(-1);
    const edgeShows = () => el.getBoundingClientRect().bottom < window.innerHeight + 4;
    // Every poster starts on the first artwork, so the page opens on exactly
    // the composition the design draws. From then on each sheet picks up the
    // next one as it comes back round — one change every `interval` seconds.
    // Each sheet opens with a different poster on it; the deck carries on
    // from there as they lap.
    const carrying = Array.from({ length: COUNT }, (_, i) => i % posters.length);
    let handedOut = COUNT - 1;

    // With the whole page live the hero is the top sixth of it, and there is
    // no reason to keep redrawing a canvas nobody can see.
    let onScreen = true;
    const io = new IntersectionObserver(
      ([e]) => { onScreen = e.isIntersecting; },
      { rootMargin: "200px 0px" },
    );
    io.observe(el);

    /**
     * How far the hero has been scrolled past: 0 at the top, 1 when the hero
     * has gone by.
     *
     * `leaving` is what the scroll says; `gone` is what the deck does about
     * it, which trails by a tenth of a second. Taken raw, the deck inherits
     * the scroll's own velocity the instant the bar moves — it is drifting
     * one frame and flung the next — and that step change is the jolt.
     * Through the lag it takes the scroll up and puts it down, both ways.
     */
    let leaving = 0;
    let gone = 0;
    let blank = false;
    const section = el.closest<HTMLElement>("[data-section]");
    const exit = section
      ? ScrollTrigger.create({
          trigger: section,
          start: LEAVE.from,
          end: LEAVE.to,
          scrub: true,
          onUpdate: (self) => { leaving = self.progress; },
          onRefresh: (self) => { leaving = self.progress; },
        })
      : null;

    // The deck is running from the moment the canvas is mounted. It is not
    // waiting on the type, because it no longer has an entrance to keep out
    // of the type's way.


    /**
     * The push.
     *
     * The deck used to slide round its arc at one speed, which read as a
     * conveyor. Now it moves in pushes: each time a poster is handed in, the
     * whole deck is shoved on by one place — it gathers speed, carries a
     * little past where it is going and settles back — then drifts slowly
     * until the next shove. One push per interval, so the deck still moves one
     * place per interval and the rhythm of the loop is unchanged.
     *
     * The flutter of the paper keeps the real clock; only travel is pushed.
     */
    const P = tokens.motion.posters.push;
    const inOut = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
    const shove = (x: number) => inOut(x) + P.overshoot * x * x * Math.sin(Math.PI * x);
    const pushed = (t: number) => {
      const n = t / path.interval;
      const f = n - Math.floor(n);
      const g = P.drift * f + (1 - P.drift) * shove(Math.min(1, f / P.window));
      return (Math.floor(n) + g) * path.interval;
    };
    /** How fast the deck is moving against its average, smoothed: the lean. */
    let lastTravel = pushed(deckClock());
    let lastClock = deckClock();
    let lean = 0;

    const tick = () => {
      if (!onScreen) return;
      const resized = fit();
      wipe(resized);
      const clock = deckClock();
      const d = pushed(clock);
      const dt = Math.min(0.05, gsap.ticker.deltaRatio(60) / 60);
      // A poster leans into the shove and swings back as it slows: speed
      // above the average tips it forward, the drift after tips it back.
      const span = clock - lastClock;
      const v = span > 0.0005 ? (d - lastTravel) / span : 1;
      lastTravel = d;
      lastClock = clock;
      lean += (P.lean * (v - 1) - lean) * (1 - Math.exp(-dt / P.leanLag));
      gone += (leaving - gone) * (1 - Math.exp(-dt / 0.1));
      if (gone < 0.0015) gone = 0;
      if (leaving >= 1 && gone > 0.9985) gone = 1;
      // Gone means gone: the canvas is cleared once and left alone until
      // the reader brings the hero back.
      if (gone >= 1) {
        if (!blank) { wipe(true); blank = true; }
        return;
      }
      blank = false;
      // The sweep rides on top of the clock, so the deck accelerates away
      // along the circle it already travels rather than sliding off sideways.
      const time = d + gone * LEAVE.sweep * CYCLE;
      for (let i = 0; i < COUNT; i++) {
        // Each sheet starts at the place the design puts it, a third of the
        // arc from the next, so the first frame drawn is the Figma frame and
        // the loop simply carries on from it.
        const raw = (time + OFFSETS[i] * CYCLE) / CYCLE;
        const p = raw % 1;
        const lap = Math.floor(raw);
        // A new poster only on the way forward. A shove carries a sheet a
        // hair past its place and back, and the scroll can wind the deck
        // backwards; neither should hand out a poster for crossing a lap twice.
        if (laps[i] === -1) laps[i] = lap;
        else if (lap > laps[i]) {
          handedOut = (handedOut + 1) % posters.length;
          carrying[i] = handedOut;
          laps[i] = lap;
          parked[i] = edgeShows() ? lap : -1;
        } else if (lap < laps[i] - 1) laps[i] = lap;
        if (parked[i] !== -1 && lap < parked[i]) parked[i] = -1;
        if (parked[i] !== -1) { last[i] = null; continue; }
        // The sheet only starts living once the design frame has been seen.
        const settle = tuningRef.current.settleIn;
        last[i] = draw(i, carrying[i], arcAt(p, LEAD), clock, settle <= 0 ? 1 : Math.min(1, clock / settle), 1, i * 2.1, lean);
      }

    };

    tick();
    gsap.ticker.add(tick);
    return () => {
      io.disconnect();
      exit?.kill();
      gsap.ticker.remove(tick);
    };
  }, [path, shown]);

  return <canvas className={className} ref={canvas} aria-hidden data-block="posters" style={{ height: r(path.board.h + path.reach) }} />;
}
