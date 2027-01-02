"use client";

import { useEffect, useRef } from "react";
import { preload } from "react-dom";
import { canvasOf } from "@/lib/pictures";
import { beforeLanding } from "@/lib/arrival";
import { loadArt, type Art } from "@/lib/art";
import gsap from "gsap";
import { posters } from "@/lib/content";
import { prefersReducedMotion } from "@/lib/motion";
import {
  AT_A,
  AT_B,
  arcAt,
  deckClock,
  lapAt,
  leadOf,
  tailOf,
  DESK_PATH,
  type PosterPath,
  type Sheet,
  buildSheet,
} from "@/lib/posters";
import { usePosterTuning } from "./PosterTuning";
import { dressSheet, traceSheet } from "@/lib/sheetPaint";
import { useShown } from "@/lib/useShown";
import { tokens } from "@/lib/tokens";
import { r } from "@/lib/px";
import { handOn } from "@/lib/handoff";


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
const LEAVE = { sweep: tokens.motion.posters.leaveSweep } as const;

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
  // The pictures the deck opens with go in the page's own <head>, so they
  // load with the HTML instead of after the scripts (lib/art.ts).
  for (let i = 0; i < Math.min(path.count, posters.length); i++) {
    if (posters[i].image) preload(canvasOf(posters[i].image), { as: "image", fetchPriority: "high" });
  }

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
    // How far the canvas runs past the board on either side, board px: nothing
    // but on a tablet, where the phone board stands in the middle of a wider
    // page and a sheet is cut by the page's edge, not the board's (`fit`).
    let SIDE = 0;
    let TAIL = 0;
    // Lap offsets: the first sheet sits where the design draws it, the rest
    // evenly round the lap from there.
    const OFFSETS: number[] = [];
    const lay = () => {
      TAIL = tailOf(path, SIDE);
      for (let i = 0; i < COUNT; i++) OFFSETS[i] = (lapAt(AT_A, LEAD, TAIL) + i / COUNT) % 1;
    };
    lay();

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
      scale = h / BOARD_H;
      const side = (w / scale - BOARD_W) / 2;
      const was = SIDE;
      SIDE = side < 1 ? 0 : side;
      if (SIDE !== was) lay();
      return true;
    };
    fit();

    /**
     * The burst (owner, 2026-12-18; every opening since 2026-12-19). The deck
     * never opens on the design frame, which made the posters pop in: when the
     * page arrives (after the preloader, a page transition, a reload, a first
     * visit without the preloader, on both boards) every sheet that would be
     * on the board shoots out from under the bottom edge, along this same
     * arc, and slows down evenly to the deck's own pace. A sheet is held back
     * by D·(1 − t/burst)², which takes its speed down in a straight line and
     * meets the deck's place and speed together at the end. The furthest-on
     * sheet leaves first and fastest, so none overtakes another. A sheet
     * already under the edge keeps its place.
     */
    const BURST = tokens.motion.posters.burst;
    const FROM = lapAt(0.06, LEAD, TAIL);
    const HELD = OFFSETS.map((o) => {
      if (!BURST || o <= FROM) return 0;
      const rank = OFFSETS.filter((q) => q > o).length;
      return o - (FROM - 0.025 * rank);
    });
    const heldBack = (i: number, clock: number) => (clock >= BURST ? 0 : HELD[i] * (1 - clock / BURST) ** 2);

    // --- artwork ----------------------------------------------------------
    // Decoded once and kept. Until one is ready the sheet shows its paper
    // colour, so a poster is never a hole in the page.
    // loadArt asks again for a picture whose request failed (lib/art.ts).
    const art: (Art | null)[] = posters.map((c) => (c.image ? loadArt(c.image) : null));

    const trace = (sh: Sheet) => traceSheet(ctx, sh);
    const dress = (sh: Sheet, img: HTMLImageElement, step = 1) => dressSheet(ctx, sh, img, step);

    /**
     * Where each poster was last drawn. Only those rectangles are cleared, not
     * the whole board: at two device pixels per design pixel the board is some
     * four million of them, and three poster-sized patches are a fraction of
     * that. The sheet already reports its own bounds, so this is free.
     */
    type Box = { x: number; y: number; w: number; h: number };
    const last: (Box | null)[] = new Array(COUNT).fill(null);
    /** Where a parked sheet would be if it were drawn. */
    const parkedBox: (Box | null)[] = new Array(COUNT).fill(null);

    const draw = (i: number, carried: number, p: number, time: number, alive: number, step = 1, seed = i * 2.1, lean = 0) => {
      const a = art[carried % posters.length];
      // A poster is its artwork and nothing else. The flat green the frame
      // carries is a note asking for a picture, not a state to fall back on,
      // so a sheet with no picture to put on it is not drawn at all.
      if (!a || !a.ok()) return null;
      const img = a.img;
      const sheet = buildSheet(p, time, seed, alive, tuningRef.current, path, lean);
      // Off the board, it is not drawn at all — and on it, it is drawn at full
      // strength. Nothing fades: a sheet arrives by crossing an edge and
      // leaves the same way, and the path is fitted so that both happen at
      // the edge rather than in the middle of the hero.
      if (sheet.x > BOARD_W + SIDE || sheet.x + sheet.w < -SIDE || sheet.y > BOARD_H || sheet.y + sheet.h < 0) return null;

      ctx.save();
      trace(sheet);
      ctx.clip();
      dress(sheet, img, step);
      ctx.restore();
      return { x: sheet.x, y: sheet.y, w: sheet.w, h: sheet.h };
    };

    const wipe = (all: boolean) => {
      ctx.setTransform(scale, 0, 0, scale, SIDE * scale, 0);
      if (all) {
        ctx.clearRect(-SIDE, 0, BOARD_W + 2 * SIDE, BOARD_H);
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
      art.forEach((a) => {
        if (!a) return;
        a.img.addEventListener("load", still);
        if (a.ok()) a.img.decode().then(still).catch(() => {});
      });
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
    /** Is this drawn box (board units) on the screen at all? */
    const onScreenBox = (b: Box | null) => {
      if (!b) return false;
      const cr = el.getBoundingClientRect();
      const k = cr.height / BOARD_H;
      const x0 = cr.left + (b.x + SIDE) * k, x1 = cr.left + (b.x + SIDE + b.w) * k;
      const y0 = cr.top + b.y * k, y1 = cr.top + (b.y + b.h) * k;
      return x1 > 0 && x0 < window.innerWidth && y1 > 0 && y0 < window.innerHeight;
    };
    /**
     * The scroll breaks the chain (owner, 2026-12-17). The moment the reader
     * starts to scroll, every sheet that is off the screen is parked — never
     * pushed up again while the page is scrolled — and no sheet starts a new
     * lap. Only the ones on screen carry on round the arc and out past the
     * right edge; the one nearest the way out is handed on (lib/handoff.ts),
     * and ExtraPoster's run picks up from it through the whole list. Back at the top,
     * the parked ones are let go again once they are out of sight, so the
     * deck fills back up by crossing an edge, never by popping in.
     */
    let scrolled = false;
    // Only a scroll that starts from the top is a hand-on. A page opened
    // part-way down has shown no hero to hand on from: it parks the deck and
    // leaves ExtraPoster to its opening hand.
    let seenAtTop = false;
    const lapsAt = (i: number, time: number) => Math.floor((time + OFFSETS[i] * CYCLE) / CYCLE);
    const progressAt = (i: number, time: number) => ((time + OFFSETS[i] * CYCLE) / CYCLE) % 1;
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
    // Read off the page in the frame it is drawn. A ScrollTrigger told it some
    // frames late: the page had already moved on and the deck then caught up
    // (2027-01-02, bug I15).
    const readLeaving = () => {
      if (!section) return;
      const b = section.getBoundingClientRect();
      leaving = b.height ? Math.max(0, Math.min(1, -b.top / b.height)) : 0;
    };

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
    /**
     * The deck's travel stands still while the page is scrolled (owner,
     * 2026-12-21: scrolling back up must bring the posters back into the
     * hero). It used to keep drifting by the clock: the sheets that had gone
     * out lapped while the reader was below, were parked, and the way back
     * up found the hero empty. Now the scroll alone carries the deck away and
     * back, so scrolling up runs exactly the same ground backwards and the
     * sheets that went out come back round the arc to where they left from.
     * The paper keeps fluttering by the real clock; back at the top the
     * travel picks up from where it stood.
     */
    let travel = -1;
    /**
     * How fast the travel runs, 1 by the clock, 0 standing still. It eases
     * from one to the other (2027-01-02, bug I15): stopped in one frame, a
     * deck caught in the middle of a push lost up to 20 px a frame as the
     * reader touched the scroll, and the posters jerked.
     */
    let pace = 1;

    const tick = () => {
      if (!onScreen) return;
      const resized = fit();
      // Where each sheet was drawn last frame, before the wipe forgets it:
      // that is what tells which ones are on screen when the scroll starts.
      const seen = last.slice();
      wipe(resized);
      // Without the preloader, the deck waits for Pinky to land. It is not drawn at all
      // until then: in a window taller than the hero its starting places
      // under the edge are in plain sight.
      if (beforeLanding()) {
        // Its flight starts from nothing, also when she jumps a second time.
        travel = -1;
        pace = 1;
        return;
      }
      const clock = deckClock();
      readLeaving();
      const held = leaving > 0.0005 || gone > 0;
      const dt = Math.min(0.05, gsap.ticker.deltaRatio(60) / 60);
      // At most a tenth of a second at a time: a deck not drawn for a while
      // (off the screen, a hidden tab) goes on from where it stood.
      const span = Math.min(0.1, clock - lastClock);
      // A clock that starts over takes the travel with it.
      if (travel < 0 || span < 0) { travel = clock; pace = held ? 0 : 1; }
      else {
        pace += ((held ? 0 : 1) - pace) * (1 - Math.exp(-dt / tokens.motion.posters.holdLag));
        if (held && pace < 0.002) pace = 0;
        else if (!held && pace > 0.998) pace = 1;
        travel += span * pace;
      }
      const d = pushed(travel);
      // A poster leans into the shove and swings back as it slows: speed
      // above the average tips it forward, the drift after tips it back.
      // While the travel is held it neither leans nor swings.
      const v = span > 0.0005 ? (d - lastTravel) / span : pace;
      lastTravel = d;
      lastClock = clock;
      lean += (P.lean * (v - pace) - lean) * (1 - Math.exp(-dt / P.leanLag));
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
      const nowScrolled = leaving > 0.0005;
      if (nowScrolled && !scrolled) {
        // Which sheets are still on screen as the scroll starts: those go on.
        const going: { i: number; p: number }[] = [];
        for (let i = 0; i < COUNT; i++) {
          if (parked[i] === -1 && onScreenBox(seen[i])) going.push({ i, p: progressAt(i, time) });
          else parked[i] = lapsAt(i, time);
        }
        going.sort((a, b) => b.p - a.p);
        if (seenAtTop) handOn(going.map((g) => carrying[g.i]));
      } else if (!nowScrolled && gone === 0) {
        // Back at the top: a parked sheet out of sight is free to come round.
        for (let i = 0; i < COUNT; i++) if (parked[i] !== -1 && !onScreenBox(parkedBox[i])) parked[i] = -1;
      }
      scrolled = nowScrolled;
      if (!nowScrolled && seen.some(Boolean)) seenAtTop = true;
      for (let i = 0; i < COUNT; i++) {
        // Each sheet starts at the place the design puts it, a third of the
        // arc from the next, so the first frame drawn is the Figma frame and
        // the loop simply carries on from it.
        const raw = (time + OFFSETS[i] * CYCLE) / CYCLE - heldBack(i, clock);
        const p = raw % 1;
        const lap = Math.floor(raw);
        // Carried out past the end of the arc by the scroll: not drawn, and
        // not a new lap either (no new picture, not parked). Scrolling back
        // up brings it back over the edge it went out by.
        if (scrolled && laps[i] !== -1 && lap > laps[i]) {
          last[i] = null;
          parkedBox[i] = null;
          continue;
        }
        // A new poster only on the way forward. A shove carries a sheet a
        // hair past its place and back, and the scroll can wind the deck
        // backwards; neither should hand out a poster for crossing a lap twice.
        if (laps[i] === -1) laps[i] = lap;
        else if (lap > laps[i]) {
          handedOut = (handedOut + 1) % posters.length;
          carrying[i] = handedOut;
          laps[i] = lap;
          parked[i] = scrolled || edgeShows() ? lap : -1;
        } else if (lap < laps[i] - 1) laps[i] = lap;
        // A parked sheet is let go only at the top and out of sight (above).
        // It used to be let go too when the scroll wound the deck back past
        // the lap it was parked on: scrolling back up then put a poster in
        // the middle of the hero out of nowhere (owner, 2026-12-19).
        if (parked[i] !== -1 && lap < parked[i] && !scrolled && !onScreenBox(parkedBox[i])) parked[i] = -1;
        if (parked[i] !== -1) {
          // Keep where it would be, so coming back to the top can tell
          // whether letting it go would show it popping in.
          const a = art[carrying[i] % posters.length];
          const sh = a ? buildSheet(arcAt(p, LEAD, TAIL), clock, i * 2.1, 0, tuningRef.current, path) : null;
          last[i] = null;
          parkedBox[i] = sh ? { x: sh.x, y: sh.y, w: sh.w, h: sh.h } : null;
          continue;
        }
        // The sheet only starts living once the design frame has been seen.
        const settle = tuningRef.current.settleIn;
        last[i] = draw(i, carrying[i], arcAt(p, LEAD, TAIL), clock, settle <= 0 ? 1 : Math.min(1, clock / settle), 1, i * 2.1, lean);
      }

    };

    tick();
    gsap.ticker.add(tick);
    return () => {
      io.disconnect();
      gsap.ticker.remove(tick);
    };
  }, [path, shown]);

  return <canvas className={className} ref={canvas} aria-hidden data-block="posters" style={{ height: r(path.board.h + path.reach) }} />;
}
