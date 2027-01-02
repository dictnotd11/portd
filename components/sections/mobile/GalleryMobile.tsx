"use client";

import SoundButton from "@/components/SoundButton";
import { fromContent } from "@/lib/contentNow";
import { useEffect, useRef } from "react";
import { email, intro as introCopy, socials, words, works } from "@/lib/content";
import { prefersReducedMotion } from "@/lib/motion";
import { useCrossed } from "@/lib/useCrossed";
import { intro } from "@/lib/reveal";
import { PHONE_RAIL, runOf } from "@/lib/rail";
import { useRail } from "@/lib/useRail";
import { tokens } from "@/lib/tokens";
import { capTop } from "@/lib/capline";
import { r } from "@/lib/px";
import RedButton from "../../RedButton";
import Tab from "../../Tab";
import RailHit from "../../works/RailHit";
import RailName from "../../works/RailName";
import { WORKS_NAV } from "../Gallery";
import { fontsReady } from "@/lib/fonts";

const RUN = tokens.motion.rail.phoneRun;
export let GALLERY_RUN_PHONE: number = fromContent(() => runOf(RUN, works.length), (x) => (GALLERY_RUN_PHONE = x));

/** The two rows of links: the frame's slots, which the nav row's flex already draws. */
const ROW = { left: 92.4, width: 273.6 } as const;

/**
 * The Works page as drawn at 390 (Figma 39:416).
 *
 * The phone hero's composition: the deck runs across the middle of the board
 * between the two rows of links, lower left to upper right, and away. The
 * words are the desktop's except the second headline, which keeps the
 * frame's Passionate Crafter: Workaholic does not fit the phone board.
 */
export default function GalleryMobile() {
  const section = useRef<HTMLElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const index = useRail(PHONE_RAIL, RUN, "phoneStep", { section, board, canvas });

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
      id="m-works"
      data-section="m-gallery"
      className="gallery pin"
      style={{ "--run": r(GALLERY_RUN_PHONE), "--bh": r(839) } as React.CSSProperties}
    >
      <div className="galleryStick" data-stick>
        <canvas ref={canvas} className="railCanvas" aria-hidden />
        <div ref={board} className="galleryBoard" style={{ width: r(390), height: r(839) }}>
          <p className="mt mi37" data-reveal="eyebrow" style={{ left: r(24), top: r(24), color: "var(--color-purple)" }} data-field="gallery.headline.small1">{words.gallery.headline.small1}</p>
          <h1 className="mt m78" data-reveal="display" style={{ left: r(24), top: r(80) }} data-field="gallery.headline.big1">{words.gallery.headline.big1}</h1>
          <p className="mt m90" data-reveal="display" style={{ left: r(24), top: r(139) }} data-field="gallery.headline.big2">{words.gallery.headline.big2}</p>

          <p className="mt mcap11" data-reveal="micro" data-block="nav" style={{ left: r(24), top: r(236.9) }} data-field="site.nav.goTo">{words.site.nav.goTo}</p>
          <SoundButton style={{ left: r(24), top: r(258) }} />
          <nav className="navRow mnav" data-block="nav" style={{ left: r(ROW.left), top: r(232.8), width: r(ROW.width) }}>
            {WORKS_NAV.map((n) => (
              // On the phone the home page's sections are the m- ones.
              <Tab key={n.label} label={n.label.toUpperCase()} href={n.href} state={n.state} field={n.field} />
            ))}
          </nav>

          <p className="mt mcap11" data-reveal="micro" data-block="nav" style={{ left: r(24), top: r(532.1) }} data-field="site.nav.others">{words.site.nav.others}</p>
          <nav className="navRow mnav" data-block="nav" style={{ left: r(ROW.left), top: r(528), width: r(ROW.width) }}>
            {socials.map((s, i) => (
              <span className="tab" key={s.label} data-field="site.socials.label site.socials.href" data-item={i}>
                <RedButton href={s.href} external className="tabLink">{s.label}</RedButton>
              </span>
            ))}
          </nav>

          {/* The frame's own words. The desktop's Young Workaholic does not fit
              390: Workaholic at this size runs past the board's right edge. */}
          <h2 className="mt m78" data-reveal="display" style={{ left: r(24), top: r(575.08) }} data-field="gallery.phone.big3">{words.gallery.phone.big3}</h2>
          <p className="mt m90" data-reveal="display" style={{ left: r(24), top: r(635.3) }} data-field="gallery.phone.big4">{words.gallery.phone.big4}</p>

          <p className="mt mcap11" data-reveal="micro" data-block="intro" style={{ left: r(24), top: capTop("phone", 734.64, "mbody18", "mcap11") }} data-field="site.captions.about">{words.site.captions.about}</p>
          <p className="mt mbody18 wrapText" data-reveal="body" data-block="intro" style={{ left: r(24), top: r(734.64), width: r(285.8), textIndent: r(120) }}>
            <span data-field="hero.intro.lead">{introCopy.lead}</span>
            <span data-field="hero.intro.quiet" style={{ color: "var(--color-inkSoft)" }}>{introCopy.quiet}</span>
            <span data-field="hero.intro.rest">{introCopy.rest}</span>
          </p>

          <a className="sr-only" href={`mailto:${email}`}>{email}</a>

          <RailHit path={PHONE_RAIL} index={index} named={false} />
        </div>
        <RailName on="phone" name={(works[index] ?? works[0])?.title ?? ""} />
      </div>
    </section>
  );
}
