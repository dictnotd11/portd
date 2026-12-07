"use client";

import { useEffect } from "react";
import { DESIGN_REM } from "@/lib/px";

/** The two frames the design is drawn at, and where one hands over to the other. */
const DESKTOP = 1440;
const MOBILE = 390;
const BREAKPOINT = 768;

/**
 * Sets the root font size so that one rem is 16 design pixels.
 *
 * globals.css already does this in CSS for the first paint; this exists
 * because 100vw counts the scrollbar and clientWidth does not, which on a
 * platform with classic scrollbars would otherwise draw the board about a
 * per cent wider than the page it sits in.
 */
export default function RootScale() {
  useEffect(() => {
    const el = document.documentElement;
    const fit = () => {
      const w = el.clientWidth;
      if (!w) return;
      const frame = w < BREAKPOINT ? MOBILE : DESKTOP;
      el.style.fontSize = `${(w / frame) * DESIGN_REM}px`;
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
