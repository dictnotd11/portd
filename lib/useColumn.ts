"use client";

import { useEffect, useRef, type RefObject } from "react";
import { prefersReducedMotion } from "./motion";
import { glideTo, jumpTo, shiftBy, strollTo } from "./smoothScroll";
import { tokens } from "./tokens";
import { useCrossed } from "./useCrossed";
import { LOOPS, standing, type Strip, type StripPlace } from "./useStrip";

/**
 * The same page as lib/useStrip.ts read from top to bottom: the Archive on
 * the phone board, a phone or tablet standing up (owner, 2026-12-26).
 *
 * The scroll is the browser's own and the panels are ordinary pieces of the
 * page, as tall as what is in them, so nothing has to follow the finger.
 * Script only makes it endless: there is one copy of each panel, and one gone
 * more than a window and a half past the top is set down a deck further on.
 * The section is the window plus LOOPS decks tall; when the scroll rests in
 * the last loops the page moves back by whole decks, never into the first,
 * which opens with the page's headline.
 *
 * `head` stands at the top of the slide the page opens on, and scrolls away
 * with it. Parallax: `c` is 0 with a panel in the middle of the window, +1
 * and −1 as it leaves at the bottom and at the top; `data-px="s"` sits s·c
 * design px lower, and the picture in a `data-pan="a"` frame pans a·c per
 * cent the other way.
 */
export type ColumnOptions = {
  /** The project each panel belongs to. */
  slides: number[];
  /** A panel's entrance plays once its top edge is this far down the window. */
  enterAt: number[];
  onEnter: (i: number) => void;
  onMove?: (at: StripPlace) => void;
};

/** How far past the top a panel goes before it is set down again, windows. */
const BEHIND = 1.5;
/** How near a picture is before it is asked for, windows. */
const NEAR = 2;
/** The page's own place on back and forward is put back once (the head script in app/(site)/layout.tsx notes it). */
let returned = false;

export function useColumn(
  refs: { section: RefObject<HTMLElement | null>; column: RefObject<HTMLElement | null>; head: RefObject<HTMLElement | null> },
  o: ColumnOptions,
) {
  const opening = useRef<{ panel: number; loop: number } | null>(null);
  const handle = useRef<Strip | null>(null);
  const crossed = useCrossed();
  const met = useRef(0);
  useEffect(() => {
    const section = refs.section.current;
    const column = refs.column.current;
    const head = refs.head.current;
    // Only the board on screen runs (the other is display: none).
    if (!section || !column || !head || section.offsetParent === null) return;
    const still = prefersReducedMotion();
    const panels = [...column.querySelectorAll<HTMLElement>("[data-panel]")];
    const N = panels.length;
    const layers = panels.map((p) => ({
      px: [...p.querySelectorAll<HTMLElement>("[data-px]")].map((el) => ({ el, s: Number(el.dataset.px) || 0, at: NaN })),
      pan: [...p.querySelectorAll<HTMLElement>("[data-pan]")].map((el) => ({ el: (el.querySelector("img") ?? el) as HTMLElement, a: Number(el.dataset.pan) || 0, at: NaN })),
    }));
    const waiting = panels.map((p) => [...p.querySelectorAll<HTMLImageElement>('img[loading="lazy"]')]);
    const entered = new Set<number>();
    section.setAttribute("data-run", "");

    // All in CSS px.
    let u = 1; // per design px
    let vh = 1;
    let start: number[] = [];
    let tall: number[] = [];
    let deck = 0;
    const placed: number[] = panels.map(() => NaN);
    let headAt = NaN;
    let shown = NaN;

    const along = () => Math.max(0, Math.min(deck * LOOPS, -section.getBoundingClientRect().top));
    const topOf = () => window.scrollY + section.getBoundingClientRect().top;
    const panelAt = (x: number) => Math.max(0, start.filter((from) => from <= x + 2).length - 1);
    /** A project's first panel and how much of the deck it takes. */
    const slideOf = (n: number) => {
      const first = o.slides.indexOf(o.slides[n]);
      const size = tall.reduce((a, t, i) => a + (o.slides[i] === o.slides[n] ? t : 0), 0);
      return { first, size };
    };

    const measure = () => {
      u = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;
      vh = window.innerHeight;
      tall = panels.map((p) => p.getBoundingClientRect().height);
      deck = 0;
      start = tall.map((t) => (deck += t) - t);
      section.style.height = `calc(100svh + ${(deck * LOOPS).toFixed(2)}px)`;
      placed.fill(NaN);
      shown = NaN;
    };

    const update = () => {
      if (section.offsetParent === null || !deck) return;
      const raw = along();
      if (raw === shown) return;
      shown = raw;
      {
        const x = raw % deck;
        const n = panelAt(x);
        const { first, size } = slideOf(n);
        standing.at = { slide: o.slides[n], share: Math.max(0, x - start[first]) / size, start: raw < 1.5 };
      }
      const own = opening.current;
      const from = own ? raw - (own.loop * deck + start[own.panel]) : Infinity;
      const mine = !!own && Math.abs(from) < raw;
      const top = mine ? raw - from : 0;
      if (top !== headAt) {
        headAt = top;
        head.style.top = `${top.toFixed(2)}px`;
      }
      const past = mine ? from : raw;
      o.onMove?.({ past: past / u, window: vh / u, first: (mine ? tall[own.panel] : tall[0]) / u, landed: mine && Math.abs(from) < 1.5 });
      for (let i = 0; i < N; i++) {
        const loop = Math.max(0, Math.floor((raw - BEHIND * vh - start[i] - tall[i]) / deck) + 1);
        const at = start[i] + loop * deck;
        if (at !== placed[i]) {
          placed[i] = at;
          panels[i].style.top = `${at.toFixed(2)}px`;
        }
        const y = at - raw;
        if (waiting[i].length && y < vh * (1 + NEAR) && y + tall[i] > -vh * NEAR) {
          waiting[i].forEach((img) => { img.loading = "eager"; });
          waiting[i] = [];
        }
        if (!entered.has(i) && y < vh * o.enterAt[i] && y + tall[i] > 0) {
          entered.add(i);
          o.onEnter(i);
        }
        if (y > vh * 1.3 || y + tall[i] < -vh * 0.3) continue;
        const c = still ? 0 : Math.max(-1.2, Math.min(1.2, (y + tall[i] / 2 - vh / 2) / ((vh + tall[i]) / 2)));
        for (const l of layers[i].px) {
          const v = Math.round(l.s * c * u * 100) / 100;
          if (v !== l.at) { l.at = v; l.el.style.translate = v ? `0 ${v}px` : ""; }
        }
        for (const l of layers[i].pan) {
          const v = Math.round(-l.a * c * 100) / 100;
          if (v !== l.at) { l.at = v; l.el.style.translate = v ? `0 ${v}%` : ""; }
        }
      }
    };

    let rest = 0;
    const rewind = () => {
      const loop = Math.floor(along() / deck);
      if (loop < LOOPS - 2) return;
      if (opening.current) opening.current.loop -= loop - 1;
      shiftBy(-(loop - 1) * deck);
      // In the same frame, or the page would be seen without its panels.
      update();
    };
    let raf = 0;
    const soon = () => {
      clearTimeout(rest);
      if (along() >= deck * LOOPS - 2) rewind();
      else rest = window.setTimeout(rewind, 200);
      if (!raf) raf = requestAnimationFrame(() => { raf = 0; update(); });
    };

    // A new size, or a panel that has grown (a font arriving): the page stays
    // on the panel it was at, as far into it.
    const refit = () => {
      if (section.offsetParent === null) return;
      const was = { start, tall, deck };
      const at = deck ? along() : 0;
      measure();
      if (was.deck && at > 1 && was.tall.some((t, i) => Math.abs(t - tall[i]) > 0.05)) {
        const loop = Math.floor(at / was.deck);
        const x = at - loop * was.deck;
        const n = Math.max(0, was.start.filter((from) => from <= x + 2).length - 1);
        const into = Math.max(0, x - was.start[n]) / was.tall[n];
        shiftBy(loop * deck + start[n] + into * tall[n] - along());
      }
      update();
    };

    handle.current = {
      open: (among) => {
        const at = along();
        const loop = Math.floor(at / deck);
        const stops = [0, 1]
          .flatMap((d) => among.map((panel) => ({ panel, loop: loop + d, y: (loop + d) * deck + start[panel] })))
          .sort((a, b) => a.y - b.y);
        const next = stops.find((v) => v.y > at + 2) ?? stops[stops.length - 1];
        opening.current = { panel: next.panel, loop: next.loop };
        shown = NaN;
        const to = topOf() + next.y;
        const { nextPace, nextGlideMin, nextGlideMax } = tokens.motion.collect;
        const seconds = still ? 0 : Math.min(nextGlideMax, Math.max(nextGlideMin, ((next.y - at) / vh) * nextPace));
        if (still) glideTo(to, true);
        else strollTo(to, seconds);
        soon();
        const passed = tall.flatMap((_, n) => {
          const from = [0, 1].map((d) => (loop + d) * deck + start[n]);
          return n !== next.panel && from.some((y) => y >= at + vh && y < next.y) ? [n] : [];
        });
        return { panel: next.panel, inView: next.y < at + vh, passed, seconds };
      },
    };

    // Turned from the other board, it opens on the project that one stood on,
    // the second time round, where the headline is not.
    const from = crossed && crossed !== met.current ? standing.at : null;
    met.current = crossed;
    refit();
    if (from) {
      const { first, size } = slideOf(o.slides.indexOf(from.slide));
      jumpTo(from.start ? 0 : topOf() + deck + start[first] + from.share * size);
      update();
    } else if (!returned && (performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined)?.type === "back_forward") {
      try {
        const y = Number(sessionStorage.getItem("portd:collectAt"));
        if (y > 0) { jumpTo(y); update(); }
      } catch {}
    }
    returned = true;
    window.addEventListener("scroll", soon, { passive: true });
    window.addEventListener("resize", refit);
    let grown = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(grown);
      grown = requestAnimationFrame(() => {
        if (panels.some((p, i) => Math.abs(p.getBoundingClientRect().height - tall[i]) > 0.05)) refit();
      });
    });
    panels.forEach((p) => ro.observe(p));
    return () => {
      handle.current = null;
      cancelAnimationFrame(raf);
      cancelAnimationFrame(grown);
      clearTimeout(rest);
      window.removeEventListener("scroll", soon);
      window.removeEventListener("resize", refit);
      ro.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crossed]);
  return handle;
}
