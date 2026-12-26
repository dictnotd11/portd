"use client";

import { useEffect } from "react";
import { rootSize } from "@/lib/board";

/**
 * Keeps one rem equal to sixteen design pixels as the window changes.
 *
 * The stylesheet does the same with viewport units, but 100vw counts a
 * classic scrollbar and the board came out a per cent too wide; this measures
 * the page itself.
 */
export default function RootScale() {
  useEffect(() => {
    const el = document.documentElement;
    // On a tablet the browser's bars come and go with the scroll: a little
    // less or more height there is not a new window.
    const finger = window.matchMedia("(hover: none)");
    let at = { w: 0, h: 0 };
    const fit = () => {
      const w = el.clientWidth;
      if (!w) return;
      const h = window.innerHeight;
      if (finger.matches && w === at.w && w > h === at.w > at.h && Math.abs(h - at.h) < at.h * 0.15) return;
      at = { w, h };
      el.style.fontSize = `${rootSize(w, h)}px`;
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    window.addEventListener("resize", fit);
    window.addEventListener("orientationchange", fit);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
      window.removeEventListener("orientationchange", fit);
    };
  }, []);
  return null;
}
