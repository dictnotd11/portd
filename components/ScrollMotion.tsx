"use client";

import { useEffect } from "react";
import { prefersReducedMotion } from "@/lib/motion";
import { wireBoard } from "@/lib/scroll";

/**
 * Mounts the scroll score over the board.
 *
 * It is one component rather than logic inside each section so the sections
 * stay plain server-rendered markup; everything it needs is declared there as
 * data attributes. Wiring waits for the real faces, because splitting display
 * type measures word boxes and the fallback measures differently.
 */
export default function ScrollMotion({ root }: { root: React.RefObject<HTMLElement | null> }) {
  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    document.fonts.ready.then(() => {
      if (!cancelled && root.current) cleanup = wireBoard(root.current);
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [root]);

  return null;
}
