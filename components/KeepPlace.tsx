"use client";

import { useEffect } from "react";
import { isDesk } from "@/lib/board";
import { aimOf, jumpTo } from "@/lib/smoothScroll";

/**
 * The home page stays on the section being read when the window changes width
 * (a phone or tablet turned, a window dragged): the boards are scaled to the
 * width, and across the breakpoint they are two different drawings, so the
 * same scroll number is another section (2026-12-26, bug H18).
 *
 * The place is a section and how far into it: through its hold when it is
 * held longer than the window on both sides of the change, else where the
 * middle of the window falls on it. A change of height alone (the address
 * bar of a phone) is left alone. The Works page and the Archive keep their
 * project themselves (lib/useRail.ts, lib/useStrip.ts).
 */
type Place = { name: string; middle: number; run: number | null };

/** The rewiring of the board for a new width comes 220 ms after the last resize (components/ScrollMotion.tsx). */
const SETTLED = 420;

export default function KeepPlace() {
  useEffect(() => {
    const shown = () =>
      [...document.querySelectorAll<HTMLElement>("[data-section]")].filter((s) => s.getClientRects().length);
    const nameOf = (s: HTMLElement) => (s.dataset.section ?? "").replace(/^m-/, "");
    const held = (h: number) => h > window.innerHeight * 1.5;

    let width = document.documentElement.clientWidth;
    const deskNow = () => isDesk(document.documentElement.clientWidth, window.innerHeight);
    let desk = deskNow();
    let place: Place | null = null;
    let settling = 0;

    const read = () => {
      if (settling || document.documentElement.clientWidth !== width || deskNow() !== desk) return;
      const mid = window.innerHeight / 2;
      const s = shown().find((el) => { const b = el.getBoundingClientRect(); return b.top <= mid && b.bottom > mid; });
      if (!s) return;
      const b = s.getBoundingClientRect();
      const run = held(b.height) ? -b.top / (b.height - window.innerHeight) : null;
      place = { name: nameOf(s), middle: (mid - b.top) / b.height, run: run !== null && run >= 0 && run <= 1 ? run : null };
    };
    const put = () => {
      if (!place) return;
      const s = shown().find((el) => nameOf(el) === place!.name);
      if (!s) return;
      const b = s.getBoundingClientRect();
      const top = b.top + window.scrollY;
      const y = place.run !== null && held(b.height)
        ? top + place.run * (b.height - window.innerHeight)
        : top + place.middle * b.height - window.innerHeight / 2;
      if (Math.abs(y - window.scrollY) > 1 || Math.abs(aimOf() - y) > 1) jumpTo(y);
    };

    const letGo = () => { window.clearTimeout(settling); settling = 0; };
    const onResize = () => {
      const w = document.documentElement.clientWidth;
      const d = deskNow();
      if (w === width && d === desk && !settling) return;
      width = w;
      desk = d;
      window.clearTimeout(settling);
      settling = window.setTimeout(() => { put(); letGo(); read(); }, SETTLED);
      requestAnimationFrame(() => { if (settling) put(); });
    };
    // The reader moves on before it has settled: theirs is the place.
    const takeOver = () => { if (settling) { letGo(); read(); } };

    let raf = 0;
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; read(); }); };
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("wheel", takeOver, { passive: true });
    window.addEventListener("touchmove", takeOver, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(settling);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("wheel", takeOver);
      window.removeEventListener("touchmove", takeOver);
    };
  }, []);
  return null;
}
