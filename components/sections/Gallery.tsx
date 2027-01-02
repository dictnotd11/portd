"use client";

import SoundButton from "@/components/SoundButton";
import { fromContent } from "@/lib/contentNow";
import { useEffect, useRef } from "react";
import { email, intro as introCopy, words, worksPhoto } from "@/lib/content";
import { goTo, type GoTo } from "@/lib/sitemap";
import { prefersReducedMotion } from "@/lib/motion";
import { useCrossed } from "@/lib/useCrossed";
import { intro } from "@/lib/reveal";
import { DESK_RAIL, runOf } from "@/lib/rail";
import { useRail } from "@/lib/useRail";
import { tokens } from "@/lib/tokens";
import { works } from "@/lib/content";
import { capTop } from "@/lib/capline";
import { r } from "@/lib/px";
import PinkyAppear from "../PinkyAppear";
import Tab from "../Tab";
import RailHit from "../works/RailHit";
import RailName from "../works/RailName";
import { fontsReady } from "@/lib/fonts";

const RUN = tokens.motion.rail.desktopRun;
/** Scroll the page holds while the deck runs through every project. */
export let GALLERY_RUN: number = fromContent(() => runOf(RUN, works.length), (x) => (GALLERY_RUN = x));

/** The Works page's nav: you are on WORKS, so it is the grey one (lib/sitemap.ts). */
export let WORKS_NAV: GoTo[] = fromContent(() => goTo("works"), (x) => (WORKS_NAV = x));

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

  const crossed = useCrossed();
  useEffect(() => {
    const el = section.current;
    if (!el || prefersReducedMotion() || el.offsetParent === null) return;
    // Turned from the other board: the page is open already, its type stands.
    if (crossed) return el.setAttribute("data-entered", "");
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
  }, [crossed]);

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
          <p className="t d60 d60i" data-reveal="eyebrow" style={{ left: r(64), top: r(41), color: "var(--color-purple)" }} data-field="gallery.headline.small1">{words.gallery.headline.small1}</p>
          <h1 className="t d140" data-reveal="display" style={{ left: r(252), top: r(41) }} data-field="gallery.headline.big1">{words.gallery.headline.big1}</h1>
          <p className="t d160" data-reveal="display" style={{ left: r(64), top: r(161) }} data-field="gallery.headline.big2">{words.gallery.headline.big2}</p>

          <p className="t d60 d60i" data-reveal="eyebrow" style={{ left: r(1091), top: r(41), color: "var(--color-ink)" }} data-field="gallery.headline.small2">{words.gallery.headline.small2}</p>

          <p className="t cap12" data-reveal="micro" data-block="nav" style={{ left: r(64), top: r(312.5) }} data-field="site.nav.goTo">{words.site.nav.goTo}</p>
          <SoundButton style={{ left: r(64), top: r(335) }} />
          <nav className="navRow" data-block="nav" style={{ left: r(175), top: r(305), width: r(426) }}>
            {WORKS_NAV.map((n) => (
              <Tab key={n.label} label={n.label} href={n.href} state={n.state} field={n.field} />
            ))}
          </nav>

          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            className="galleryPhoto"
            data-fig
            data-block="photo"
            src={worksPhoto.photo}
            alt={worksPhoto.photoAlt}
            data-field="gallery.photo gallery.photoAlt"
            style={{ left: r(64), top: r(379), width: r(95), height: r(97) }}
          />

          <h2 className="t d140" data-reveal="display" style={{ left: r(258), top: r(377) }} data-field="gallery.headline.big3">{words.gallery.headline.big3}</h2>
          <p className="t d160" data-reveal="display" style={{ left: r(258), top: r(512) }} data-field="gallery.headline.big4">{words.gallery.headline.big4}</p>

          <PinkyAppear left={696} top={400} width={97.44} />

          <p className="t cap12" data-reveal="micro" data-block="intro" style={{ left: r(285), top: capTop("desktop", 668, "b20", "cap12") }} data-field="site.captions.about">{words.site.captions.about}</p>
          <p className="t b20 wrapText indent" data-reveal="body" data-block="intro" style={{ left: r(285), top: r(668), width: r(332) }}>
            <span data-field="hero.intro.lead">{introCopy.lead}</span>
            <span data-field="hero.intro.quiet" style={{ color: "var(--color-inkSoft)" }}>{introCopy.quiet}</span>
            <span data-field="hero.intro.rest">{introCopy.rest}</span>
          </p>

          <a className="t d60 d60i" data-reveal="eyebrow" data-block="nav" data-field="site.hola site.email" href={`mailto:${email}`} style={{ left: r(1147), top: r(713), color: "var(--color-ink)" }}>
            {words.site.hola}
          </a>

          <RailHit path={DESK_RAIL} index={index} />
        </div>
        <RailName on="desk" name={(works[index] ?? works[0])?.title ?? ""} />
      </div>
    </section>
  );
}
