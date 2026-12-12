"use client";

import { useEffect, useRef } from "react";
import HeroMobile, { HEIGHT, WIDTH } from "./sections/HeroMobile";
import Stage from "./Stage";
import { prefersReducedMotion } from "@/lib/motion";
import { intro } from "@/lib/reveal";

export default function Mobile() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    // Both heroes are in the page at every width; only one of them is shown.
    // Animating the hidden one costs a timeline nobody sees and, worse, it
    // finishes on its own schedule and would hand the stage to the board
    // while the hero on screen is still writing itself.
    if (!el || prefersReducedMotion() || el.offsetParent === null) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    document.fonts.ready.then(() => {
      if (!cancelled) cleanup = intro(el);
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  return (
    <div ref={root}>
      <Stage width={WIDTH} height={HEIGHT} className="mobStage">
        <HeroMobile />
      </Stage>
    </div>
  );
}
