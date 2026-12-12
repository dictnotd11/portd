"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { posters } from "@/lib/content";
import { prefersReducedMotion } from "@/lib/motion";
import { onTypeset } from "@/lib/cue";
import {
  AT_A,
  AT_B,
  COUNT,
  CYCLE,
  INTERVAL,
  STATIONS,
  type Sheet,
  buildSheet,
  opacityAt,
} from "@/lib/posters";
import { usePosterTuning } from "./PosterTuning";

gsap.registerPlugin(ScrollTrigger);

/** The board the design is drawn on, in design pixels. */
const BOARD_W = 1440;
const BOARD_H = 800;

/**
 * The opening shuffle.
 *
 * The rest of the deck is dealt along the same circle as the three sheets
 * that stay, from the same place and at several times their pace, each on its
 * own speed so the hand fans out as it flies rather than travelling as a
 * block. They fade out over the last stretch and are then gone for good: this
 * is an entrance, not part of the loop.
 */
/**
 * The hero runs two motions, and they are not allowed to share the stage.
 *
 *   0.00s  the type rises from behind its masks
 *   1.15s  the board is dealt: the deck goes round the circle several times
 *          the steady pace, fanning as it flies
 *   3.35s  the deck has slowed to the steady pace and three sheets are left
 *          going round for as long as the page is open
 *
 * The second is the first, slowed down: one clock, warped, so the pace comes
 * off the rush and settles onto the loop with nothing starting twice. The
 * three that stay never appear from nowhere - they are three of the cards
 * that were dealt.
 */
const OPEN = {
  /**
   * Seconds between the type finishing and the deck being dealt — not from
   * the page opening. The entrance waits on the fonts, so counting from the
   * page would be counting from a different instant than the one this was
   * measured against; see lib/cue.ts.
   */
  delay: 0.22,
  /**
   * The head start the loop is given, in seconds.
   *
   * The hand is thrown and gone inside a second, and the first sheet of the
   * loop would otherwise still be below the frame — a half second of empty
   * hero between the two. Started this far along, it comes up the arc as the
   * hand fans out, so the one hands over to the other. It is still below the
   * frame at the open: a sheet is invisible for the first eighth of its lap.
   */
  head: 0.8,
};

/**
 * Leaving the hero.
 *
 * The deck does not simply stop being on screen when the page moves past it:
 * it is swept off, and it is swept off the same way it will arrive in Works —
 * which is the whole point of giving it an exit at all. `sweep` is how far
 * along the circle it is carried as the hero goes, in laps, on top of
 * whatever the clock was doing; by the end of the range it is round the far
 * side and faded out.
 *
 * It is read straight off the scroll rather than played, so scrolling back up
 * brings it back, and a reader who stops halfway finds it halfway.
 */
const LEAVE = { from: "bottom 45%", to: "bottom -15%", sweep: 0.62 } as const;

/**
 * The shuffle, as a throw rather than six races.
 *
 * Six cards each given a pace of its own and let go at the same instant have
 * no deck in them: they are six things leaving one point at six speeds, and
 * what they draw is a spray. A hand of cards dealt has one spine — the hand
 * travels, and the cards come off it one after another and fan behind it.
 *
 * So all six share one journey. `throwAt` is that journey: a hard release at
 * `fast` settling onto `slow` over `ease`, which is what a thrown thing does
 * and which no constant pace can imitate. On top of it, and only once the
 * hand is on its way, the fan opens — a fixed interval of arc between card
 * and card, taken to its full width over half a second. Before that the six
 * are stacked exactly, so the deck enters as one body and splits in flight.
 */
const DEAL = {
  count: 6,
  /** Seconds of the shuffle. */
  span: 1.6,
  /** Seconds of fade at the end of it. */
  out: 0.45,
  /** Where on the arc the deck sits when the page opens. */
  from: 0.03,
  /** The throw: paces at the release and after it, and the settle between. */
  fast: 11,
  slow: 5,
  ease: 0.45,
  /** The fan: arc between card and card, in laps, and when it opens. */
  fan: 0.042,
  opens: 0.14,
  over: 0.46,
  /** Mesh stations per drawn quad: the shuffle is too quick to read, so it
   *  is dressed coarsely and costs a sixth of what a settled sheet does. */
  step: 6,
} as const;

/** How far the hand has travelled, in laps of the steady pace. */
const throwAt = (t: number) =>
  t <= 0 ? 0 : DEAL.slow * t + (DEAL.fast - DEAL.slow) * DEAL.ease * (1 - Math.exp(-t / DEAL.ease));

/**
 * The posters flying through the hero.
 *
 * They ride a circular arc fitted through the two positions the design draws:
 * up from below the frame, over the top right, and out past the right edge.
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
export default function Posters() {
  const tuning = usePosterTuning();
  const tuningRef = useRef(tuning);
  tuningRef.current = tuning;
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;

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
    const last: (Box | null)[] = new Array(COUNT + DEAL.count).fill(null);

    const draw = (i: number, carried: number, p: number, time: number, alive: number, fade = 1, step = 1, seed = i * 2.1) => {
      const alpha = opacityAt(p) * fade;
      if (alpha <= 0) return null;
      const img = art[carried % posters.length];
      // A poster is its artwork and nothing else. The flat green the frame
      // carries is a note asking for a picture, not a state to fall back on,
      // so a sheet with no picture to put on it is not drawn at all.
      if (!img || !img.complete || !img.naturalWidth) return null;
      const sheet = buildSheet(p, time, seed, alive, tuningRef.current);

      ctx.save();
      ctx.globalAlpha = alpha;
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

    let dealing = true;
    const laps = new Array(COUNT).fill(-1);
    // Every poster starts on the first artwork, so the page opens on exactly
    // the composition the design draws. From then on each sheet picks up the
    // next one as it comes back round — one change every INTERVAL seconds.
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

    // Nothing is drawn until the hero's type has finished and the signal is
    // raised. A page that somehow never raises it is still a page with a
    // hero, so the deck lets itself out in the end — but only well after the
    // fonts have landed, because the entrance is waiting on those too and a
    // timer that could beat them would be the very thing this is here to
    // prevent.
    /**
     * How far the hero has been scrolled past: 0 holding, 1 gone.
     *
     * `leaving` is what the scroll says; `gone` is what the deck does about
     * it, which trails by a tenth of a second. Taken raw, the deck inherits
     * the scroll's own velocity the instant the range is crossed — it is
     * drifting one frame and flung the next — and that step change is the
     * jolt. Through the lag it takes the scroll up and puts it down.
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

    let started = 0;
    let latest = 0;
    const begin = () => { if (!started) started = performance.now(); };
    const heard = onTypeset(begin);
    document.fonts.ready.then(() => { latest = window.setTimeout(begin, 5000); });

    const tick = () => {
      if (!onScreen) return;
      const resized = fit();
      wipe(resized);
      if (!started) return;
      const d = (performance.now() - started) / 1000 - OPEN.delay;
      if (d <= 0) return;
      // One clock, one pace. The three that stay used to be run fast at the
      // open too, on the idea that they were catching up to their places —
      // but their places are where they already start, so all the rushing
      // did was sweep them across the frame right behind the shuffle, and
      // the hero dealt twice. They simply drift now; the shuffle is the
      // only thing that goes fast.
      const dt = Math.min(0.05, gsap.ticker.deltaRatio(60) / 60);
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
      const up = 1 - gone;
      for (let i = 0; i < COUNT; i++) {
        // The three that stay are not standing on the circle waiting for the
        // page to start — they fly onto it, one every INTERVAL, from the same
        // place the shuffle leaves from. Before that each one simply is not
        // there. Started from their resting offsets instead, two of them sat
        // in the middle of the frame from the first frame drawn, and the hero
        // had posters in the air before it had an entrance.
        const own = time + OPEN.head - i * INTERVAL;
        if (own < 0) { last[i] = null; continue; }
        const raw = own / CYCLE;
        const p = raw % 1;
        const lap = Math.floor(raw);
        if (laps[i] !== lap) {
          if (laps[i] !== -1) {
            handedOut = (handedOut + 1) % posters.length;
            carrying[i] = handedOut;
          }
          laps[i] = lap;
        }
        // The sheet only starts living once the design frame has been seen.
        const settle = tuningRef.current.settleIn;
        last[i] = draw(i, carrying[i], p, time, settle <= 0 ? 1 : Math.min(1, time / settle), up);
      }

      // The opening shuffle: the rest of the deck goes round the same circle,
      // several times the steady pace and all out of one place, so they fan as
      // they fly and are gone by the time the three that stay have settled.
      if (dealing) {
        if (d >= DEAL.span) {
          dealing = false;
        } else {
          const fade = Math.min(1, (DEAL.span - d) / DEAL.out);
          // One hand, one spine: every card is on the same journey, and what
          // separates them is the fan opening behind the leader.
          const hand = throwAt(time) / CYCLE;
          const open = Math.min(1, Math.max(0, (time - DEAL.opens) / DEAL.over));
          const fan = open * open * (3 - 2 * open) * DEAL.fan;
          for (let j = 0; j < DEAL.count; j++) {
            const p = (DEAL.from + hand + (DEAL.count - 1 - j) * fan) % 1;
            // Cards out of one deck bend like one deck: the seeds sit close
            // together, so the hand reads as a hand and not as six strangers.
            last[COUNT + j] = draw(COUNT + j, (j + 1) % posters.length, p, time, 1, fade * (1 - gone), DEAL.step, 7 + j * 0.4);
          }
        }
      }
    };

    tick();
    gsap.ticker.add(tick);
    return () => {
      io.disconnect();
      exit?.kill();
      gsap.ticker.remove(tick);
      clearTimeout(latest);
      heard();
    };
  }, []);

  return <canvas className="posters" ref={canvas} aria-hidden />;
}
