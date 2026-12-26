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
    const fit = () => {
      const w = el.clientWidth;
      if (w) el.style.fontSize = `${rootSize(w, window.innerHeight)}px`;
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
