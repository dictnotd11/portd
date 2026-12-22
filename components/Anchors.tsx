"use client";

import { useEffect } from "react";
import { prefersReducedMotion } from "@/lib/motion";
import { glideTo } from "@/lib/smoothScroll";

/**
 * The nav's jumps.
 *
 * The board is one tall page of absolutely positioned sections, and leaving
 * those jumps to the browser lands them short: it resolves the anchor against
 * a layout the motion has since moved under it. Reading the section's own
 * offset and scrolling there is exact, and it keeps the glide (smooth scroll
 * when it runs, lib/smoothScroll.ts; else the browser's own).
 */
export default function Anchors() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = (e.target as HTMLElement | null)?.closest?.("a");
      const href = link?.getAttribute("href");
      if (!href || href.length < 2 || !href.startsWith("#")) return;
      const target = document.getElementById(href.slice(1));
      if (!target) return;
      e.preventDefault();
      // Measured, not summed: Services holds the page by pushing everything
      // below it down with a transform, which offsetTop does not see.
      const top = target.getBoundingClientRect().top + window.scrollY;
      glideTo(top, prefersReducedMotion());
      history.pushState(null, "", href);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
