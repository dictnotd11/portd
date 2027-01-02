"use client";

import SoundButton from "@/components/SoundButton";
import { useEffect, useRef } from "react";
import { email, intro as introCopy, nav, words } from "@/lib/content";
import { prefersReducedMotion } from "@/lib/motion";
import { intro } from "@/lib/reveal";
import PinkyAppear from "../PinkyAppear";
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
      <p className="t d60 d60i" data-reveal="eyebrow" data-handed="preloader" style={{ left: r(64), top: r(41), color: "var(--color-purple)" }} data-field="hero.headline.small1">{words.hero.headline.small1}</p>
      <h1 className="t d140" data-reveal="display" style={{ left: r(252), top: r(41) }} data-field="hero.headline.big1">{words.hero.headline.big1}</h1>
      <p className="t d160" data-reveal="display" style={{ left: r(713), top: r(44) }} data-field="hero.headline.big2">{words.hero.headline.big2}</p>

      <p className="t up12" data-reveal="micro" style={{ left: r(260), top: r(167) }} data-field="hero.headline.cap1">{words.hero.headline.cap1}</p>
      <div className="t up12" data-reveal="micro" data-field="hero.headline.cap2" style={{ left: r(371), top: r(167) }}>
        {words.hero.headline.cap2.split("\n").map((line, i) => <span key={i} style={{ display: "block" }}>{line}</span>)}
      </div>

      <p className="t cap12" data-reveal="micro" data-block="nav" style={{ left: r(64), top: r(312.5) }} data-field="site.nav.goTo">{words.site.nav.goTo}</p>
      <SoundButton style={{ left: r(64), top: r(335) }} />
      <nav className="navRow" data-block="nav" style={{ left: r(175), top: r(305), width: r(426) }}>
        {nav.map((n) => (
          <Tab key={n.label} label={n.label} href={n.href} state={n.state} field={n.field} />
        ))}
      </nav>

      <p className="t d60 d60i" data-reveal="eyebrow" style={{ left: r(938), top: r(194) }} data-field="hero.headline.small2">{words.hero.headline.small2}</p>

      <h2 className="t d140" data-reveal="display" style={{ left: r(64), top: r(427) }} data-field="hero.headline.big3">{words.hero.headline.big3}</h2>
      <p className="t d140" data-reveal="display" style={{ left: r(359), top: r(430), width: r(323) }} data-field="hero.headline.big4">{words.hero.headline.big4}</p>
      <p className="t d140" data-reveal="display" style={{ left: r(329), top: r(543) }} data-field="hero.headline.big5">{words.hero.headline.big5}</p>
      <p className="t d160" data-reveal="display" style={{ left: r(329), top: r(659) }} data-field="hero.headline.big6">{words.hero.headline.big6}</p>
      <p className="t d160" data-reveal="display" style={{ left: r(476), top: r(659) }} data-field="hero.headline.big7">{words.hero.headline.big7}</p>

      <p className="t cap12" data-reveal="micro" data-block="intro" style={{ left: r(933), top: capTop("desktop", 461, "b20", "cap12") }} data-field="site.captions.about">{words.site.captions.about}</p>
      <p className="t b20 wrapText indent" data-reveal="body" data-block="intro" style={{ left: r(933), top: r(461), width: r(332) }}>
        <span data-field="hero.intro.lead">{introCopy.lead}</span>
        <span data-field="hero.intro.quiet" style={{ color: "var(--color-inkSoft)" }}>{introCopy.quiet}</span>
        <span data-field="hero.intro.rest">{introCopy.rest}</span>
      </p>

      <p className="t up12" data-reveal="micro" style={{ left: r(64), top: r(624) }} data-field="site.name.nick">{words.site.name.nick}</p>
      <p className="t up12" data-reveal="micro" style={{ left: r(154), top: r(624) }}>/</p>
      <div className="t up12" data-reveal="micro" style={{ left: r(175), top: r(624) }}>
        <span style={{ display: "block" }} data-field="site.name.first">{words.site.name.first}</span>
        <span style={{ display: "block" }} data-field="site.name.last">{words.site.name.last}</span>
      </div>

      <a className="t d60 d60i" data-reveal="eyebrow" data-block="nav" data-field="site.hola site.email" href={`mailto:${email}`} style={{ left: r(1147), top: r(713), color: "var(--color-ink)" }}>
        {words.site.hola}
      </a>

      <PinkyAppear left={639} top={243} />

      <Posters />
    </section>
  );
}
