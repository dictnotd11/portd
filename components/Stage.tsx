"use client";

import { useEffect, useRef } from "react";

/**
 * A fixed-size board scaled to the viewport.
 *
 * Both the desktop and the mobile composition are drawn at an exact pixel
 * size in Figma, so they are rendered at that size and scaled rather than
 * reflowed. Nothing moves relative to anything else.
 */
export default function Stage({
  width,
  height,
  maxScale = 1,
  className,
  children,
}: {
  width: number;
  height: number;
  maxScale?: number;
  className?: string;
  children: React.ReactNode;
}) {
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;

    const fit = () => {
      const w = el.clientWidth || window.innerWidth;
      const s = Math.min(maxScale, w / width);
      el.style.setProperty("--s", String(s));
      el.style.height = `${height * s}px`;
    };

    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    window.addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [width, height, maxScale]);

  return (
    <div ref={wrap} className={`stageWrap ${className ?? ""}`}>
      <div className="stage" style={{ width, height }}>
        {children}
      </div>
    </div>
  );
}
