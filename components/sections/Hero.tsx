"use client";

import { useEffect, useRef } from "react";
import { email, intro as introCopy, nav } from "@/lib/content";
import { prefersReducedMotion } from "@/lib/motion";
import { intro } from "@/lib/reveal";
import Pinky from "../Pinky";
import Posters from "../Posters";
import Tab from "../Tab";
import { HEIGHTS } from "./meta";
import { r } from "@/lib/px";
import { capTop } from "@/lib/capline";
import { fontsReady } from "@/lib/fonts";

const HEIGHT = HEIGHTS.hero;

export default function Hero({ top }: { top: number }) {
  const root = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = root.current;
    // Both heroes are in the page at every width; only one of them is shown.
    // Animating the hidden one costs a timeline nobody sees and, worse, it
    // finishes on its own schedule and would hand the stage to the board
    // while the hero on screen is still writing itself.
    if (!el || prefersReducedMotion() || el.offsetParent === null) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    // Split after the real faces are in, or the word boxes are measured
    // against the fallback and jump when Moraic lands.
    fontsReady().then(() => {
      if (!cancelled) cleanup = intro(el);
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  return (
    <section ref={root} data-section="hero" className="sec heroOpen" style={{ top: r(top), height: r(HEIGHT) }}>
      <p className="t d60 d60i" data-reveal="eyebrow" data-handed="preloader" style={{ left: r(64), top: r(41), color: "var(--color-purple)" }}>(dict)</p>
      <h1 className="t d140" data-reveal="display" style={{ left: r(252), top: r(41) }}>Interface</h1>
      <p className="t d160" data-reveal="display" style={{ left: r(713), top: r(44) }}>Designer</p>

      <p className="t up12" data-reveal="micro" style={{ left: r(260), top: r(167) }}>Long for</p>
      <div className="t up12" data-reveal="micro" style={{ left: r(371), top: r(167) }}>
        <span style={{ display: "block" }}>Super</span>
        <span style={{ display: "block" }}>Workaholic</span>
      </div>

      <p className="t cap12" data-reveal="micro" data-block="nav" style={{ left: r(64), top: r(312.5) }}>Go to</p>
      <nav className="navRow" data-block="nav" style={{ left: r(175), top: r(305), width: r(426) }}>
        {nav.map((n) => (
          <Tab key={n.label} label={n.label} href={n.href} state={n.state} />
        ))}
      </nav>

      <p className="t d60 d60i" data-reveal="eyebrow" style={{ left: r(938), top: r(194) }}>(that)</p>

      <h2 className="t d140" data-reveal="display" style={{ left: r(64), top: r(427) }}>Make</h2>
      <p className="t d140" data-reveal="display" style={{ left: r(359), top: r(430), width: r(323) }}>Your</p>
      <p className="t d140" data-reveal="display" style={{ left: r(329), top: r(543) }}>Product</p>
      <p className="t d160" data-reveal="display" style={{ left: r(329), top: r(659) }}>on</p>
      <p className="t d160" data-reveal="display" style={{ left: r(476), top: r(659) }}>Brand</p>

      <p className="t cap12" data-reveal="micro" data-block="intro" style={{ left: r(933), top: capTop("desktop", 461, "b20", "cap12") }}>About</p>
      <p className="t b20 wrapText indent" data-reveal="body" data-block="intro" style={{ left: r(933), top: r(461), width: r(332) }}>
        <span data-field="hero.intro.lead">{introCopy.lead}</span>
        <span data-field="hero.intro.quiet" style={{ color: "var(--color-inkSoft)" }}>{introCopy.quiet}</span>
        <span data-field="hero.intro.rest">{introCopy.rest}</span>
      </p>

      <p className="t up12" data-reveal="micro" style={{ left: r(64), top: r(624) }}>Dict</p>
      <p className="t up12" data-reveal="micro" style={{ left: r(154), top: r(624) }}>/</p>
      <div className="t up12" data-reveal="micro" style={{ left: r(175), top: r(624) }}>
        <span style={{ display: "block" }}>Ngan</span>
        <span style={{ display: "block" }}>Nguyen</span>
      </div>

      <a className="t d60 d60i" data-reveal="eyebrow" data-block="nav" data-field="site.email" href={`mailto:${email}`} style={{ left: r(1147), top: r(713), color: "var(--color-ink)" }}>
        (say hola!)
      </a>

      <Pinky left={639} top={243} enter="reload" />

      <Posters />
    </section>
  );
}
