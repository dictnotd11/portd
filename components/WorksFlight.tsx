"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { works } from "@/lib/content";
import { worksLanded } from "@/lib/cue";
import { prefersReducedMotion } from "@/lib/motion";
import { CARD, STATIONS, blend, meshAt, poseAt, type Pose } from "@/lib/worksFlight";
import { HEIGHTS } from "./sections/meta";
import { PITCH, SMALL, slotList } from "./sections/Works";

gsap.registerPlugin(ScrollTrigger);

const BOARD_W = 1440;
const BOARD_H = HEIGHTS.works;

/** Where the row keeps a slot: the frame's own measurements. */
const ROW_Y = 326 + CARD.h / 2;
const ROW_X = 720.25;

/**
 * The flight, in seconds.
 *
 * One card leaves every `gap`, rides the loop for `loop`, and then takes
 * `spread` to ease out of it into the place the row keeps for it. The board
 * draws five of them strung out along the line at once, which is what the gap
 * is set to give.
 */
const TIME = { gap: 0.13, loop: 1.5, spread: 0.75 } as const;

/**
 * The Works thumbnails arriving.
 *
 * They ride the loop the board draws — in from the left small and flat,
 * swelling and bending as they climb to the right, round the right-hand end,
 * back along the bottom and up from under the left — and only then lay
 * themselves out along the reel. See lib/worksFlight.ts for the line itself.
 *
 * The flight is drawn on a canvas because a thumbnail here is a sheet of
 * paper: it bends, foreshortens and flashes edge-on, and an image element can
 * only ever be clipped, never warped. The row it lands in is the page's own
 * markup, which is where it has to end up — so the canvas holds the row's
 * place while it flies and hands it back at the landing, in the frame where
 * the two coincide. At rest the sheet is flat, and a flat sheet is exactly
 * the rectangle the row holds, so there is nothing to see in the handover.
 *
 * With motion off this draws nothing at all: the row is already right.
 */
export default function WorksFlight() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = canvas.current;
    if (!el || prefersReducedMotion()) {
      worksLanded();
      return;
    }
    const ctx = el.getContext("2d");
    const section = el.closest<HTMLElement>("[data-section]");
    const reel = section?.querySelector<HTMLElement>("[data-reelfly]");
    if (!ctx || !section || !reel) {
      worksLanded();
      return;
    }

    // Every slot the reel holds, including the wrap-around copies, so the
    // row the flight hands over is the row the reel already draws.
    const cards = slotList().map(({ i, w }, k) => {
      const img = new Image();
      img.decoding = "async";
      img.src = w.image;
      return {
        img,
        seed: k * 1.7,
        start: k * TIME.gap,
        home: {
          x: ROW_X + i * PITCH,
          y: ROW_Y,
          scale: i === 0 ? 1 : SMALL,
          flex: 0,
          spin: 0,
        } as Pose,
      };
    });

    let scale = 1;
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

    /** Lay the artwork over the mesh, one strip per pair of cross-sections. */
    const dress = (m: ReturnType<typeof meshAt>, img: HTMLImageElement, step: number) => {
      const iw = img.naturalWidth;
      const ih = img.naturalHeight;
      if (!iw || !ih) return;
      const strip = iw / (STATIONS - 1);
      for (let i = 0; i < STATIONS - 1; i += step) {
        const k = Math.min(STATIONS - 1, i + step);
        const ax = m.lx[i], ay = m.ly[i];
        const bx = m.rx[i], by = m.ry[i];
        const cx = m.lx[k], cy = m.ly[k];
        const dx = m.rx[k], dy = m.ry[k];
        // The strip is not quite a parallelogram, so it is fitted rather than
        // hung off a corner: the edge vectors are averaged across it and the
        // origin placed so the two share a centre. The clip takes the rest.
        const ux = ((cx - ax) + (dx - bx)) / 2;
        const uy = ((cy - ay) + (dy - by)) / 2;
        const vx = ((bx - ax) + (dx - cx)) / 2;
        const vy = ((by - ay) + (dy - cy)) / 2;
        const ox = (ax + bx + cx + dx) / 4 - (ux + vx) / 2;
        const oy = (ay + by + cy + dy) / 4 - (uy + vy) / 2;
        // Half a source pixel of overlap each side, or the strips show as
        // hairlines wherever the sheet is stretched on screen.
        const wide = (k - i) * strip;
        const s0 = Math.max(0, i * strip - 0.5);
        const s1 = Math.min(iw, i * strip + wide + 0.5);
        const d0 = (s0 - i * strip) / wide;
        const d1 = (s1 - i * strip) / wide;
        ctx.save();
        ctx.transform(ux, uy, vx, vy, ox, oy);
        ctx.drawImage(img, s0, 0, s1 - s0, ih, d0, 0, d1 - d0, 1);
        ctx.restore();
      }
    };

    let started = 0;
    let done = false;

    const frame = () => {
      if (done) return;
      fit();
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ctx.clearRect(0, 0, BOARD_W, BOARD_H);
      if (!started) return;

      const t = (performance.now() - started) / 1000;
      let flying = false;

      cards.forEach((card) => {
        const own = t - card.start;
        if (own <= 0) {
          flying = true;
          return;
        }
        const u = Math.min(1, own / TIME.loop);
        const out = Math.max(0, (own - TIME.loop) / TIME.spread);
        // A card that has arrived keeps being drawn in its place. The row it
        // is standing in is still put away — it only comes back when the last
        // card is down — so dropping an arrival would leave a hole in the row
        // for as long as the stragglers took.
        if (out < 1) flying = true;
        const pose = out > 0 ? blend(poseAt(1), card.home, Math.min(1, out)) : poseAt(u);
        const m = meshAt(pose, t, card.seed);
        if (m.x > BOARD_W || m.x + m.w < 0 || m.y > BOARD_H || m.y + m.h < 0) return;

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(m.lx[0], m.ly[0]);
        for (let i = 1; i < STATIONS; i++) ctx.lineTo(m.lx[i], m.ly[i]);
        for (let i = STATIONS - 1; i >= 0; i--) ctx.lineTo(m.rx[i], m.ry[i]);
        ctx.closePath();
        ctx.clip();
        // The quicker the card is moving the coarser it is dressed: nothing
        // reads a fold on a card crossing the frame in half a second, and the
        // cost falls with the strip count.
        dress(m, card.img, pose.flex > 0.5 ? 2 : 1);
        ctx.restore();
      });

      if (!flying) {
        done = true;
        ctx.clearRect(0, 0, BOARD_W, BOARD_H);
        gsap.set(reel, { clearProps: "opacity" });
        gsap.set(el, { display: "none" });
        worksLanded();
        gsap.ticker.remove(frame);
      }
    };

    // The row is the page's own markup, so it is right from the first paint
    // and right with no script at all. It is put away as soon as there is a
    // script to put it away — on mount, a whole page above the fold away from
    // being looked at — rather than on the trigger: taking it off the screen
    // at the trigger meant the reader watched a row of thumbnails blink out
    // and a flight start in the same frame, which is the hardest cut on the
    // page. Hidden this early, the flight is simply how the row arrives.
    gsap.set(reel, { opacity: 0 });
    const begin = () => {
      if (started) return;
      started = performance.now();
    };

    // The same moment the section's entrance is told it has been reached:
    // the two must not straddle a stretch of scroll, or the reel would be
    // sitting there to be seen and then taken away again.
    const trigger = ScrollTrigger.create({
      trigger: section,
      start: "top 55%",
      once: true,
      onEnter: begin,
    });

    gsap.ticker.add(frame);

    return () => {
      trigger.kill();
      gsap.ticker.remove(frame);
      gsap.set(reel, { clearProps: "opacity" });
      worksLanded();
    };
  }, []);

  return <canvas className="worksFlight" ref={canvas} aria-hidden />;
}
