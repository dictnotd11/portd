"use client";

import { useEffect, useRef } from "react";
import { email, nav } from "@/lib/content";
import { prefersReducedMotion } from "@/lib/motion";
import { intro } from "@/lib/reveal";
import Posters from "../Posters";
import Tab from "../Tab";
import { HEIGHTS } from "./meta";

const HEIGHT = HEIGHTS.hero;

export default function Hero({ top }: { top: number }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    // Split after the real faces are in, or the word boxes are measured
    // against the fallback and jump when Moraic lands.
    document.fonts.ready.then(() => {
      if (!cancelled) cleanup = intro(el);
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  return (
    <section ref={root} className="sec clip" style={{ top, height: HEIGHT }}>
      <p className="t d60 d60i" data-reveal="eyebrow" style={{ left: 64, top: 41, color: "var(--purple)" }}>(dict)</p>
      <h1 className="t d140" data-reveal="display" style={{ left: 252, top: 41 }}>Interface</h1>
      <p className="t d160" data-reveal="display" style={{ left: 713, top: 44 }}>Designer</p>

      <p className="t up12" data-reveal="micro" style={{ left: 260, top: 167 }}>Long for</p>
      <div className="t up12" data-reveal="micro" style={{ left: 371, top: 167 }}>
        <span style={{ display: "block" }}>Super</span>
        <span style={{ display: "block" }}>Workaholic</span>
      </div>

      <p className="t cap12" data-reveal="micro" style={{ left: 64, top: 309 }}>Go to</p>
      <nav className="navRow" style={{ left: 175, top: 305, width: 426 }}>
        {nav.map((n) => (
          <Tab key={n.label} label={n.label} href={n.href} state={n.state} />
        ))}
      </nav>

      <p className="t d60 d60i" data-reveal="eyebrow" style={{ left: 938, top: 194 }}>(that)</p>

      <h2 className="t d140" data-reveal="display" style={{ left: 64, top: 427 }}>Make</h2>
      <p className="t d140" data-reveal="display" style={{ left: 359, top: 430, width: 323 }}>Your</p>
      <p className="t d140" data-reveal="display" style={{ left: 329, top: 543 }}>Product</p>
      <p className="t d160" data-reveal="display" style={{ left: 329, top: 659 }}>on</p>
      <p className="t d160" data-reveal="display" style={{ left: 476, top: 659 }}>Brand</p>

      <p className="t cap12" data-reveal="micro" data-layer="under" style={{ left: 933, top: 461 }}>About</p>
      <p className="t b20 wrapText indent" data-reveal="body" data-layer="under" style={{ left: 933, top: 461, width: 332 }}>
        Dict <span style={{ color: "rgba(76,60,53,0.5)" }}>(aka Ngan)</span> is an UIUX Designer with
        huge love for clean visual, micro-interaction and user-centric product for end-users.
      </p>

      <p className="t up12" data-reveal="micro" style={{ left: 64, top: 624 }}>Dict</p>
      <p className="t up12" data-reveal="micro" style={{ left: 154, top: 624 }}>/</p>
      <div className="t up12" data-reveal="micro" style={{ left: 175, top: 624 }}>
        <span style={{ display: "block" }}>Ngan</span>
        <span style={{ display: "block" }}>Nguyen</span>
      </div>

      <a className="t d60 d60i" data-reveal="eyebrow" href={`mailto:${email}`} style={{ left: 1147, top: 713, color: "var(--ink)" }}>
        (say hola!)
      </a>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/figma/mascot-eye.svg"
        alt=""
        aria-hidden
        data-reveal="mascot"
        style={{ position: "absolute", left: 639, top: 243, width: 163, height: 154.634 }}
      />

      <Posters />
    </section>
  );
}
