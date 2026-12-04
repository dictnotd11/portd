"use client";

import { useEffect, useRef } from "react";
import { stageHeight } from "./sections";

const DESIGN_W = 1440;

export default function Stage({ children }: { children: React.ReactNode }) {
  const wrap = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;

    const fit = () => {
      const w = el.clientWidth || window.innerWidth;
      const s = Math.min(1, w / DESIGN_W);
      el.style.setProperty("--s", String(s));
      el.style.height = `${stageHeight * s}px`;
    };

    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    window.addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, []);

  return (
    <div ref={wrap} className="stageWrap">
      <div className="stage" style={{ height: stageHeight }}>
        {children}
      </div>
    </div>
  );
}
