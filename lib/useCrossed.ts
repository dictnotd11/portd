"use client";

import { useEffect, useState } from "react";
import { BREAKPOINT } from "./board";

/**
 * How many times the window has gone from one board to the other since the
 * page opened (a tablet turned on its side, a window dragged across the
 * breakpoint): 0 until it does.
 *
 * Both boards are in the page and one is `display: none`, so whatever draws,
 * measures or listens on a board sets itself up only for the one it finds on
 * screen. An effect that takes this in its dependencies is set up again for
 * the board now showing. Without it the Works page had no posters and the
 * Archive did not run once a tablet was turned (2026-12-26, bug H18).
 */
export function useCrossed(): number {
  const [times, setTimes] = useState(0);
  useEffect(() => {
    const mq = window.matchMedia(`(min-width: ${BREAKPOINT}px)`);
    const on = () => setTimes((n) => n + 1);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  return times;
}
