"use client";

import { useEffect, useState } from "react";
import gsap from "gsap";
import { works } from "./content";
import { prefersReducedMotion } from "./motion";
import { DEFAULT_TUNING } from "./posterTuning";
import { sheetAt } from "./posters";
import { aimAt, placeAt, type RailPath } from "./rail";
import { dressSheet, traceSheet } from "./sheetPaint";
import { tokens } from "./tokens";
import { BREAKPOINT } from "./board";
import { arrivedAt } from "./arrival";

const R = tokens.motion.rail;
const TAU = Math.PI * 2;

type Refs = {
  section: React.RefObject<HTMLElement | null>;
  board: React.RefObject<HTMLElement | null>;
  canvas: React.RefObject<HTMLCanvasElement | null>;
};

/**
 * Runs the rail on the Works page and returns the project it is on.
 *
 * HOLDING THE PAGE
 * The page is one section, taller than the window by the rail's run. Its
 * layer is `position: sticky` and as tall as the window, so the browser holds
 * it still for the whole run with no script in the way. The board sits in the
 * middle of that layer and is scaled down only when the window is too short
 * for it, as the held sections on the home page are (lib/hold.ts).
 *
 * THE PUSH
 * How far the reader has scrolled picks a whole project (aimAt): past half a
 * step, the next one. The deck is not scrubbed to the scroll. It is pushed
 * there by a spring, so it gathers speed, carries a little past its place and
 * settles, whatever the scroll did on the way; scroll on several steps at
 * once and it runs through them in one movement.
 *
 * IDLE
 * Settled, every sheet floats up and down in its place, out of step with the
 * others, while the paper keeps the flutter the hero's posters have (the same
 * sheet, the same tuning). Nothing fades: a sheet comes on and goes off by
 * crossing the screen's edge.
 *
 * The canvas covers the held layer, which is the window, so its backing store
 * is the window's size whatever the board does, and a sheet runs off the
 * screen's own edge, not the board's.
 */
export function useRail(path: RailPath, run: { lead: number; step: number; tail: number }, { section, board, canvas }: Refs) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const sec = section.current, brd = board.current, el = canvas.current;
    if (!sec || !brd || !el || sec.offsetParent === null) return;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const n = works.length;
    if (!n) return;
    const reduced = prefersReducedMotion();
    const { w: W, h: H } = path.board;

    const art = works.map((wk) => {
      const img = new Image();
      img.decoding = "async";
      img.src = wk.image;
      return img;
    });

    // --- the board in the held layer -------------------------------------
    let unit = 1;
    let secTop = 0;
    let lift = 0;
    let dpr = 1;
    const stick = el.parentElement as HTMLElement;
    const fit = () => {
      unit = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;
      const vh = window.innerHeight;
      const sideways = window.innerWidth > vh && window.innerWidth < BREAKPOINT;
      // A phone on its side cannot be pinned: the rail would be above the
      // window for the whole hold. It is shrunk to fit instead.
      const pin = path.fit === "pin" && !sideways;
      sec.classList.toggle("pin", pin);
      let k = 1;
      if (!pin) {
        const room = vh - 2 * Math.min(24, vh * 0.03);
        k = Math.max(sideways ? 0 : tokens.motion.hold.smallest, Math.min(1, room / (H * unit)));
      }
      brd.style.transform = `translate(-50%, -50%)${k < 0.999 ? ` scale(${k.toFixed(4)})` : ""}`;
      // Pinned, the layer sticks only once its bottom edge meets the
      // window's: that much scroll comes before the hold.
      lift = Math.max(0, -parseFloat(getComputedStyle(stick).top) || 0);
      secTop = sec.getBoundingClientRect().top + window.scrollY;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(el.clientWidth * dpr), h = Math.round(el.clientHeight * dpr);
      if (w !== el.width || h !== el.height) { el.width = w; el.height = h; }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    window.addEventListener("resize", fit);

    const aim = () => aimAt((window.scrollY - secTop - lift) / unit, run, n);

    // --- state ------------------------------------------------------------
    let target = aim();
    let at = target;      // where the deck is, in projects
    let speed = 0;        // projects per second
    let lean = 0;
    let shownIndex = -1;
    const born = performance.now();
    let last = born;
    let onScreen = true;
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }, { rootMargin: "100px 0px" });
    io.observe(el);

    const omega = TAU * R.push.frequency;
    const zeta = R.push.damping;
    const bobY = R.bob.y / path.slots.current.scale;

    const frame = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      target = aim();
      if (target !== shownIndex) { shownIndex = target; setIndex(target); }
      if (!onScreen) return;

      if (reduced) {
        at = target; speed = 0;
      } else {
        // Integrated in small steps, so a long frame cannot throw it.
        let left = dt;
        while (left > 0) {
          const h = Math.min(left, 1 / 240);
          speed += (-omega * omega * (at - target) - 2 * zeta * omega * speed) * h;
          at += speed * h;
          left -= h;
        }
        if (Math.abs(at - target) < 1e-4 && Math.abs(speed) < 1e-3) { at = target; speed = 0; }
        lean += (R.push.lean * speed - lean) * (1 - Math.exp(-dt / R.push.leanLag));
      }

      // Under the page transition the rail holds still; it settles in from
      // the moment the pink has drawn back (lib/arrival.ts).
      const from = arrivedAt();
      const time = from < 0 ? 0 : (now - Math.max(born, from)) / 1000;
      const settle = DEFAULT_TUNING.settleIn;
      const alive = reduced ? 0 : settle <= 0 ? 1 : Math.min(1, time / settle);

      // Board pixels → canvas pixels, read off the board as it is laid out.
      const br = brd.getBoundingClientRect(), cr = el.getBoundingClientRect();
      const s = br.width / W;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, el.width, el.height);
      ctx.setTransform(dpr * s, 0, 0, dpr * s, dpr * (br.left - cr.left), dpr * (br.top - cr.top));
      // What of the board the canvas shows, for skipping what is off it.
      const vx0 = (cr.left - br.left) / s, vy0 = (cr.top - br.top) / s;
      const vx1 = vx0 + cr.width / s, vy1 = vy0 + cr.height / s;

      const base = Math.floor(at);
      const f = at - base;
      // The one leaving at the top is drawn first, the one arriving last:
      // the deck overlaps the way it travels.
      for (let o = -1; o <= 2; o++) {
        const m = base + o;              // which project, unwrapped
        const u = o - f;                 // where on the rail
        if (u <= -2 || u > 2) continue;
        const img = art[((m % n) + n) % n];
        if (!img.complete || !img.naturalWidth) continue;
        const place = placeAt(u, path);
        const ph = m * 2.399;            // out of step: the golden angle apart
        const bob = reduced ? 0 : alive * Math.sin((TAU * time) / R.bob.period + ph);
        const sheet = sheetAt(
          {
            x: place.x,
            y: place.y + bobY * place.scale * bob,
            spin: place.spin + (reduced ? 0 : alive * R.bob.turn * Math.sin((TAU * time) / R.bob.period + ph + 1.1)),
            scale: place.scale,
          },
          time,
          m * 2.1,
          alive,
          DEFAULT_TUNING,
          lean,
        );
        if (sheet.x > vx1 || sheet.x + sheet.w < vx0 || sheet.y > vy1 || sheet.y + sheet.h < vy0) continue;
        ctx.save();
        traceSheet(ctx, sheet);
        ctx.clip();
        dressSheet(ctx, sheet, img);
        ctx.restore();
      }
    };

    const onScroll = () => { if (reduced) frame(); };
    window.addEventListener("scroll", onScroll, { passive: true });
    frame();
    gsap.ticker.add(frame);
    art.forEach((img) => img.decode().then(frame).catch(() => {}));
    return () => {
      gsap.ticker.remove(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", fit);
      ro.disconnect();
      io.disconnect();
      brd.style.transform = "";
      sec.classList.remove("pin");
    };
  }, [path, run, section, board, canvas]);

  return index;
}
