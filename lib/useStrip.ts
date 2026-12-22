"use client";

import { useEffect, type RefObject } from "react";
import { prefersReducedMotion } from "./motion";
import { aimOf, glideTo, nudge } from "./smoothScroll";

/**
 * A page that reads sideways (10 · Collect), driven by the ordinary scroll.
 *
 * The section is as tall as the window plus the strip's run, and its layer is
 * `position: sticky` (as Services and Works hold the page, lib/hold.ts), so
 * the page keeps its real height: the browser puts a reload back where it
 * was, Lenis eases the wheel, a phone scrolls on its own thread. All that is
 * left for script is to turn how far down the section the page is into how
 * far along the strip, one pixel down for one pixel across.
 *
 * Parallax, as in the reference magazine (kenh14's MCK emagazine): each
 * project is a panel, and `p` says where the panel is: 0 with its left edge
 * on the window's (the frame's own place), +1 with it at the window's right
 * edge on its way in, −1 once it has gone wholly past the left edge. At 0
 * everything is exactly where the frame draws it. On the way
 * in and out, a piece marked `data-px="s"` sits s·p design px from its place
 * (s < 0: further back, slower than the page; s > 0: nearer, faster), and the
 * picture inside a frame marked `data-pan="a"` pans a·p per cent the other
 * way, so the frame reads as a window onto something further off.
 *
 * Reduced motion: the strip still runs (it is how the reader gets from one
 * project to the next), with nothing moving at its own depth.
 */
export type StripOptions = {
  /** A panel's width, design px. */
  panel: number;
  /** How many panels. */
  count: number;
  /** The board's scale for this design unit (CSS px per design px). */
  fit: (unit: number) => number;
  /** The board's height in design px (centred in the window), or null to fill it. */
  height: number | null;
  /** A panel's type plays when its left edge is this far across the window. */
  enterAt: number;
  /** Called once per panel, the first time it comes in. */
  onEnter: (i: number) => void;
  /** Called with how far along the strip the page is, design px, whenever it changes. */
  onMove?: (x: number) => void;
};

export function useStrip(
  refs: {
    section: RefObject<HTMLElement | null>;
    board: RefObject<HTMLElement | null>;
    strip: RefObject<HTMLElement | null>;
  },
  o: StripOptions,
) {
  const { panel: P, count: N, enterAt } = o;
  useEffect(() => {
    const section = refs.section.current;
    const board = refs.board.current;
    const strip = refs.strip.current;
    // Only the board on screen runs (the other is display: none).
    if (!section || !board || !strip || section.offsetParent === null) return;
    const still = prefersReducedMotion();
    const panels = [...strip.querySelectorAll<HTMLElement>("[data-panel]")];
    const layers = panels.map((p) => ({
      px: [...p.querySelectorAll<HTMLElement>("[data-px]")].map((el) => ({ el, s: Number(el.dataset.px) || 0, at: NaN })),
      pan: [...p.querySelectorAll<HTMLElement>("[data-pan]")].map((el) => ({
        el: (el.querySelector("img") ?? el) as HTMLElement,
        a: Number(el.dataset.pan) || 0,
        at: NaN,
      })),
    }));
    const entered = new Set<number>();

    let u = 1; // CSS px per design px, before the board's own scale
    let k = 1; // the board's scale
    let run = 0; // design px of strip beyond the window
    let runPx = 0; // the same in page scroll
    let shown = NaN;

    const measure = () => {
      u = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;
      k = o.fit(u);
      const vw = section.clientWidth;
      const vh = window.innerHeight;
      const span = vw / (u * k);
      run = Math.max(0, N * P - span);
      runPx = run * u * k;
      section.style.height = `${Math.round(vh + runPx)}px`;
      section.style.setProperty("--k", k.toFixed(4));
      const top = o.height === null ? 0 : Math.max(0, (vh - o.height * u * k) / 2);
      board.style.top = `${top}px`;
      shown = NaN;
    };

    const update = () => {
      const top = section.getBoundingClientRect().top;
      const prog = runPx > 0 ? Math.min(1, Math.max(0, -top / runPx)) : 0;
      const x = prog * run;
      if (x !== shown) {
        shown = x;
        strip.style.transform = `translate3d(${(-x * u).toFixed(2)}px,0,0)`;
        o.onMove?.(x);
      }
      const vw = section.clientWidth;
      const pw = P * u * k;
      for (let i = 0; i < N; i++) {
        const left = (i * P - x) * u * k;
        if (!entered.has(i) && left < vw * enterAt && left + pw > 0) {
          entered.add(i);
          o.onEnter(i);
        }
        // Off screen by more than a panel: leave it where it was.
        if (left > vw + pw || left + pw < -pw) continue;
        // 0 with the panel's left edge on the window's (its place in the
        // frame), 1 at the right edge on its way in, −1 once wholly gone left.
        const p = still ? 0 : Math.max(-1.2, Math.min(1.2, left > 0 ? left / vw : left / pw));
        for (const l of layers[i].px) {
          const v = Math.round(l.s * p * u * 100) / 100;
          if (v !== l.at) {
            l.at = v;
            l.el.style.translate = v ? `${v}px 0` : "";
          }
        }
        for (const l of layers[i].pan) {
          const v = Math.round(-l.a * p * 100) / 100;
          if (v !== l.at) {
            l.at = v;
            l.el.style.translate = v ? `${v}% 0` : "";
          }
        }
      }
    };

    let raf = 0;
    const soon = () => {
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; update(); });
    };
    const refit = () => { measure(); update(); };

    // A trackpad swiped sideways moves the page down (or back up) as far.
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      const r = section.getBoundingClientRect();
      if (r.top > 1 || r.bottom < window.innerHeight - 1) return;
      e.preventDefault();
      nudge(e.deltaX * (e.deltaMode === 1 ? 40 : 1));
    };
    // ← and →: one project back or on, landing with the project at the frame's place.
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest?.("input, textarea, select, [contenteditable]")) return;
      const step = P * u * k;
      const start = window.scrollY + section.getBoundingClientRect().top;
      const at = (aimOf() - start) / step;
      const to = e.key === "ArrowRight" ? Math.floor(at + 0.001) + 1 : Math.ceil(at - 0.001) - 1;
      const y = start + Math.max(0, Math.min(runPx, to * step));
      e.preventDefault();
      glideTo(y);
    };

    refit();
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", refit);
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    const ro = new ResizeObserver(refit);
    ro.observe(document.documentElement);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", soon);
      window.removeEventListener("resize", refit);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [P, N, enterAt]);
}
