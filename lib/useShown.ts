"use client";

import { useEffect, useState, type RefObject } from "react";
import { BREAKPOINT } from "./board";

/**
 * Whether an element is on the board being shown.
 *
 * Both boards are in the page and one is `display: none`. A canvas on the
 * hidden one has nothing to draw into, but its component still mounts — and
 * used to start a second Rive runtime and a second poster loop for nobody.
 * This answers once on mount and again whenever the breakpoint is crossed.
 */
export function useShown(ref: RefObject<HTMLElement | null>): boolean {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const check = () => setShown(!!ref.current && ref.current.getClientRects().length > 0);
    check();
    const mq = window.matchMedia(`(min-width: ${BREAKPOINT}px)`);
    mq.addEventListener("change", check);
    return () => mq.removeEventListener("change", check);
  }, [ref]);
  return shown;
}
