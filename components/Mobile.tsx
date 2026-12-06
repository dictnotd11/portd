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
    if (!el || prefersReducedMotion()) return;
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
      <Stage width={WIDTH} height={HEIGHT} maxScale={1.35} className="mobStage">
        <HeroMobile />
      </Stage>
    </div>
  );
}
