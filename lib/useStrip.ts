"use client";

import { useEffect, type RefObject } from "react";
import { prefersReducedMotion } from "./motion";
import { aimOf, glideTo, nudge, shiftBy } from "./smoothScroll";

/**
 * A page that reads sideways and never ends (10 · Collect), driven by the
 * ordinary scroll.
 *
 * The section is as tall as the window plus LOOPS times the deck of panels,
 * and its layer is `position: sticky` (as Services and Works hold the page),
 * so the page keeps a real height: a reload lands where it was, Lenis eases
 * the wheel, a phone scrolls on its own thread. Script only turns how far
 * down the page is into how far along the strip, one pixel for one.
 *
 * ENDLESS. After the last panel comes the first again: a panel gone past the
 * left edge is set down one deck further on, so there is one copy of each.
 * When the scroll rests in the last loops the page moves back by whole decks
 * (`shiftBy`), which changes nothing on screen. It never moves back into the
 * first loop: that one opens with the page's headline.
 *
 * WIDTHS. A panel is `widths[i]` design px wide, or null for a picture that
 * bleeds: exactly the window's width and height, whatever the board's scale.
 *
 * Parallax, as in the reference magazine (kenh14's MCK emagazine): `p` is 0
 * with the panel's left edge on the window's (the frame's own place), +1 with
 * it at the window's right edge on its way in, −1 once it is wholly gone
 * left. A piece marked `data-px="s"` sits s·p design px from its place, and
 * the picture in a frame marked `data-pan="a"` pans a·p per cent the other
 * way. Reduced motion: the strip runs, nothing at its own depth.
 */
export const LOOPS = 5;

export type StripOptions = {
  /** Each panel's width, design px; null bleeds to the window's edges. */
  widths: (number | null)[];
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
  const { enterAt } = o;
  const key = o.widths.join();
  useEffect(() => {
    const section = refs.section.current;
    const board = refs.board.current;
    const strip = refs.strip.current;
    // Only the board on screen runs (the other is display: none).
    if (!section || !board || !strip || section.offsetParent === null) return;
    const still = prefersReducedMotion();
    const panels = [...strip.querySelectorAll<HTMLElement>("[data-panel]")];
    const N = panels.length;
    const layers = panels.map((p) => ({
      px: [...p.querySelectorAll<HTMLElement>("[data-px]")].map((el) => ({ el, s: Number(el.dataset.px) || 0, at: NaN })),
      pan: [...p.querySelectorAll<HTMLElement>("[data-pan]")].map((el) => ({
        el: (el.querySelector("img") ?? el) as HTMLElement,
        a: Number(el.dataset.pan) || 0,
        at: NaN,
      })),
    }));
    const entered = new Set<number>();
    // The pictures are `loading="lazy"`, and the layer's clip hides them from
    // the browser's own look-ahead: they would only be asked for once in
    // sight. So the strip asks for a panel's as it comes within two windows,
    // whichever way the reader is going.
    const waiting = panels.map((p) => [...p.querySelectorAll<HTMLImageElement>('img[loading="lazy"]')]);
    const NEAR = 2;

    let s = 1; // CSS px on screen per board px (unit × the board's scale)
    let u = 1; // CSS px per design px, before the board's own scale
    let start: number[] = []; // each panel's left edge in the deck, design px
    let wide: number[] = []; // and its width
    let deck = 0; // the whole deck, design px
    const placed: number[] = panels.map(() => NaN);
    let shown = NaN;

    const measure = () => {
      u = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;
      const k = o.fit(u);
      s = u * k;
      const vw = section.clientWidth;
      const vh = window.innerHeight;
      const top = o.height === null ? 0 : Math.max(0, (vh - o.height * s) / 2);
      wide = o.widths.map((w) => w ?? vw / s);
      deck = 0;
      start = wide.map((w) => (deck += w) - w);
      section.style.height = `${Math.round(vh + deck * s * LOOPS)}px`;
      section.style.setProperty("--k", k.toFixed(4));
      section.style.setProperty("--bleed-w", `${(vw / k).toFixed(2)}px`);
      section.style.setProperty("--bleed-h", `${(vh / k).toFixed(2)}px`);
      section.style.setProperty("--bleed-t", `${(-top / k).toFixed(2)}px`);
      board.style.top = `${top}px`;
      placed.fill(NaN);
      shown = NaN;
    };

    /** How far along the whole run the page is, design px. */
    const along = () => Math.max(0, Math.min(deck * LOOPS, -section.getBoundingClientRect().top / s));

    const update = () => {
      const raw = along();
      if (raw === shown) return;
      shown = raw;
      const x = raw % deck;
      strip.style.transform = `translate3d(${(-x * u).toFixed(2)}px,0,0)`;
      o.onMove?.(raw);
      const vw = section.clientWidth;
      for (let i = 0; i < N; i++) {
        const w = wide[i];
        const at = start[i] + (start[i] + w <= x ? deck : 0);
        if (at !== placed[i]) {
          placed[i] = at;
          panels[i].style.left = `${(at * u).toFixed(2)}px`;
        }
        const left = (at - x) * s;
        const pw = w * s;
        if (waiting[i].length && Math.min(left, Math.abs(left + pw - deck * s)) < vw * NEAR) {
          waiting[i].forEach((img) => { img.loading = "eager"; });
          waiting[i] = [];
        }
        if (!entered.has(i) && left < vw * enterAt) {
          entered.add(i);
          o.onEnter(i);
        }
        // Not in the window, nor about to be: leave it where it was.
        if (left > vw * 1.3) continue;
        const p = still ? 0 : Math.min(1.2, left > 0 ? left / vw : left / pw);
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

    // Back towards the start of the run once the scroll rests, or at once at
    // its very end. Always into the second loop, never the first (headline).
    let rest = 0;
    const rewind = () => {
      const loop = Math.floor(along() / deck);
      if (loop >= LOOPS - 2) shiftBy(-(loop - 1) * deck * s);
    };

    let raf = 0;
    const soon = () => {
      clearTimeout(rest);
      if (along() >= deck * LOOPS - 2) rewind();
      else rest = window.setTimeout(rewind, 200);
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
    // ← and →: one panel back or on, landing with it at the frame's place.
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest?.("input, textarea, select, [contenteditable]")) return;
      const from = window.scrollY + section.getBoundingClientRect().top;
      const at = (aimOf() - from) / s;
      const loop = Math.floor((at + 1) / deck);
      const stops = [-1, 0, 1].flatMap((d) => start.map((v) => v + (loop + d) * deck)).filter((v) => v >= 0);
      const to = e.key === "ArrowRight" ? stops.find((v) => v > at + 1) : stops.reverse().find((v) => v < at - 1);
      e.preventDefault();
      if (to !== undefined) glideTo(from + to * s);
    };

    // The Tab key on a link (Live version) out of the window: bring its panel in (the clip
    // keeps the browser from doing it, and the focus was out of sight).
    const onFocus = (e: FocusEvent) => {
      const t = e.target as HTMLElement;
      if (!t.matches(":focus-visible")) return;
      const box = t.getBoundingClientRect();
      if (box.left >= 0 && box.right <= section.clientWidth) return;
      const i = panels.findIndex((p) => p.contains(t));
      if (i < 0) return;
      const from = window.scrollY + section.getBoundingClientRect().top;
      const at = along();
      // The panel's place in the loop nearest to where the page is, on the run.
      const loop = Math.max(0, Math.min(LOOPS - 1, Math.round((at - start[i]) / deck)));
      // So that the link itself, not only the panel's edge, is in the window.
      const inset = Math.max(0, (box.right - panels[i].getBoundingClientRect().left) - section.clientWidth) / s;
      glideTo(from + (loop * deck + start[i] + inset) * s, still);
    };

    refit();
    strip.addEventListener("focusin", onFocus);
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", refit);
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKey);
    const ro = new ResizeObserver(refit);
    ro.observe(document.documentElement);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(rest);
      strip.removeEventListener("focusin", onFocus);
      window.removeEventListener("scroll", soon);
      window.removeEventListener("resize", refit);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKey);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enterAt]);
}
