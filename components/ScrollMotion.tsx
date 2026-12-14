"use client";

import { useEffect } from "react";
import { prefersReducedMotion } from "@/lib/motion";
import { wireBoard } from "@/lib/scroll";
import { onScreen } from "@/lib/onscreen";

/**
 * Mounts the scroll score over a board.
 *
 * It is one component rather than logic inside each section so the sections
 * stay plain server-rendered markup; everything it needs is declared there as
 * data attributes. Wiring waits for the real faces, because splitting display
 * type measures word boxes and the fallback measures differently.
 *
 * Both boards are in the page at every width and only one of them is shown.
 * A board that is not shown is measured against nothing — every trigger it
 * made would sit at the top of the page and fire at once — so only the board
 * on screen is wired, and the wiring moves with the breakpoint.
 */
export default function ScrollMotion({ root }: { root: React.RefObject<HTMLElement | null> }) {
  useEffect(() => {
    if (prefersReducedMotion()) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;

    const wire = () => {
      cleanup?.();
      cleanup = undefined;
      const el = root.current;
      if (cancelled || !el || !onScreen(el)) return;
      cleanup = wireBoard(el);
    };

    document.fonts.ready.then(wire);
    const mq = window.matchMedia("(min-width: 768px)");
    mq.addEventListener("change", wire);

    return () => {
      cancelled = true;
      mq.removeEventListener("change", wire);
      cleanup?.();
    };
  }, [root]);

  return null;
}
