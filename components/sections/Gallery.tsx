"use client";

import { useEffect, useRef } from "react";
import { email, intro as introCopy } from "@/lib/content";
import { prefersReducedMotion } from "@/lib/motion";
import { intro } from "@/lib/reveal";
import { DESK_RAIL, runOf } from "@/lib/rail";
import { useRail } from "@/lib/useRail";
import { tokens } from "@/lib/tokens";
import { works } from "@/lib/content";
import { capTop } from "@/lib/capline";
import { r } from "@/lib/px";
import Pinky from "../Pinky";
import Tab from "../Tab";
import RailHit from "../works/RailHit";
import { fontsReady } from "@/lib/fonts";

const RUN = tokens.motion.rail.desktopRun;
/** Scroll the page holds while the deck runs through every project. */
export const GALLERY_RUN = runOf(RUN, works.length);

/** The Works page's nav: you are on WORKS, so it is the grey one. */
export const WORKS_NAV: { label: string; href: string; state: "active" | "inactive" }[] = [
  { label: "Home", href: "/", state: "inactive" },
  { label: "archive", href: "/collect", state: "inactive" },
  { label: "Works", href: "/works", state: "active" },
];

/**
 * The Works page as drawn at 1440 (Figma 39:140).
 *
 * The hero's composition with its own words, and the hero's poster deck run
 * as a picker on the right: the middle sheet is the project being looked at,
 * scrolling pushes the deck on to the next (lib/useRail.ts).
 */
export default function Gallery() {
  const section = useRef<HTMLElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const index = useRail(DESK_RAIL, RUN, "desktopStep", { section, board, canvas });

  useEffect(() => {
    const el = section.current;
    if (!el || prefersReducedMotion() || el.offsetParent === null) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    fontsReady().then(() => {
      // The poster strip runs in a moment after the headings have risen (lib/useRail.ts).
      if (!cancelled)
        cleanup = intro(el, {
          onHeadings: () => el.setAttribute("data-headings", ""),
          onDone: () => el.setAttribute("data-entered", ""),
        });
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  return (
    <section
      ref={section}
      id="works"
      data-section="gallery"
      className="gallery"
      style={{ "--run": r(GALLERY_RUN), "--bh": r(800) } as React.CSSProperties}
    >
      <div className="galleryStick" data-stick>
        <canvas ref={canvas} className="railCanvas" aria-hidden />
        <div ref={board} className="galleryBoard" style={{ width: r(1440), height: r(800) }}>
          <p className="t d60 d60i" data-reveal="eyebrow" style={{ left: r(64), top: r(41), color: "var(--color-purple)" }}>(work)</p>
          <h1 className="t d140" data-reveal="display" style={{ left: r(252), top: r(41) }}>Creative</h1>
          <p className="t d160" data-reveal="display" style={{ left: r(64), top: r(161) }}>Builder</p>

          <p className="t d60 d60i" data-reveal="eyebrow" style={{ left: r(1091), top: r(41), color: "var(--color-ink)" }}>(pick a work)</p>

          <p className="t cap12" data-reveal="micro" data-block="nav" style={{ left: r(64), top: r(312.5) }}>Go to</p>
          <nav className="navRow" data-block="nav" style={{ left: r(175), top: r(305), width: r(426) }}>
            {WORKS_NAV.map((n) => (
              <Tab key={n.label} label={n.label} href={n.href} state={n.state} />
            ))}
          </nav>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="galleryPhoto"
            data-fig
            data-block="photo"
            src="/figma/works-portrait.webp"
            alt="Dict"
            style={{ left: r(64), top: r(379), width: r(95), height: r(97) }}
          />

          <h2 className="t d140" data-reveal="display" style={{ left: r(258), top: r(377) }}>Young</h2>
          <p className="t d160" data-reveal="display" style={{ left: r(258), top: r(512) }}>Workaholic</p>

          <Pinky left={696} top={400} width={97.44} enter />

          <p className="t cap12" data-reveal="micro" data-block="intro" style={{ left: r(285), top: capTop("desktop", 668, "b20", "cap12") }}>About</p>
          <p className="t b20 wrapText indent" data-reveal="body" data-block="intro" style={{ left: r(285), top: r(668), width: r(332) }}>
            <span data-field="hero.intro.lead">{introCopy.lead}</span>
            <span data-field="hero.intro.quiet" style={{ color: "var(--color-inkSoft)" }}>{introCopy.quiet}</span>
            <span data-field="hero.intro.rest">{introCopy.rest}</span>
          </p>

          <a className="t d60 d60i" data-reveal="eyebrow" data-block="nav" data-field="site.email" href={`mailto:${email}`} style={{ left: r(1147), top: r(713), color: "var(--color-ink)" }}>
            (say hola!)
          </a>

          <RailHit path={DESK_RAIL} index={index} />
        </div>
      </div>
    </section>
  );
}
