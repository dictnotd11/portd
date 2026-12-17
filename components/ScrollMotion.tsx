"use client";

import { useEffect } from "react";
import { BREAKPOINT } from "@/lib/board";
import { prefersReducedMotion } from "@/lib/motion";
import { onScreen } from "@/lib/onscreen";
import { wireBoard } from "@/lib/scroll";
import { fontsReady } from "@/lib/fonts";

/**
 * Mounts the scroll score over a board.
 *
 * It is one component rather than logic inside each section so the sections
 * stay plain server-rendered markup; everything it needs is declared there as
 * data attributes. Wiring waits for the real faces, because splitting display
 * type measures word boxes and the fallback measures differently.
 *
 * Both boards are in the page at every width and only one of them is shown,
 * so only that one is wired. The wiring is redone when the breakpoint is
 * crossed and whenever the window changes width: a good deal of it is
 * measured in pixels — where a card rests, how far a layer travels — and a
 * measurement taken at one width is wrong at another. A change of height
 * alone is left to ScrollTrigger's own refresh.
 */
export default function ScrollMotion({ root }: { root: React.RefObject<HTMLElement | null> }) {
  useEffect(() => {
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    let width = 0;
    let timer = 0;

    const wire = () => {
      cleanup?.();
      cleanup = undefined;
      const el = root.current;
      width = document.documentElement.clientWidth;
      if (cancelled || !el || !onScreen(el)) return;
      cleanup = wireBoard(el, { reduced: prefersReducedMotion() });
    };
    const resized = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (document.documentElement.clientWidth !== width) wire();
      }, 220);
    };

    fontsReady().then(wire);
    const mq = window.matchMedia(`(min-width: ${BREAKPOINT}px)`);
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
    mq.addEventListener("change", wire);
    rm.addEventListener("change", wire);
    window.addEventListener("resize", resized);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      mq.removeEventListener("change", wire);
      rm.removeEventListener("change", wire);
      window.removeEventListener("resize", resized);
      cleanup?.();
    };
  }, [root]);

  return null;
}
