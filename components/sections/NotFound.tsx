"use client";

import SoundButton from "@/components/SoundButton";
import { useEffect, useLayoutEffect, useRef } from "react";
import { fontsReady } from "@/lib/fonts";
import { prefersReducedMotion } from "@/lib/motion";
import { r } from "@/lib/px";
import { intro } from "@/lib/reveal";
import { words } from "@/lib/content";
import { goTo } from "@/lib/sitemap";
import Tab from "../Tab";

/**
 * The page for an address that does not exist (docs/SITEMAP.md): the Archive
 * page's headline block, in both boards, with every tab of the Go to row open.
 * There is no Figma frame for it.
 */
function useEntrance() {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    // The section itself is what the breakpoint hides here: there is no stage inside it to ask (lib/onscreen.ts).
    if (!el || !el.getClientRects().length) return;
    if (prefersReducedMotion()) {
      el.setAttribute("data-armed", "");
      return;
    }
    let undo: (() => void) | undefined;
    let cancelled = false;
    fontsReady().then(() => {
      if (cancelled) return;
      undo = intro(el);
      el.setAttribute("data-armed", "");
    });
    return () => {
      cancelled = true;
      undo?.();
    };
  }, []);
  return ref;
}

export default function NotFound() {
  const desk = useEntrance();
  const phone = useEntrance();
  const tabs = goTo(null);
  // Next draws a 404 in the browser, not on the server, so the head's script
  // that keeps the type off the first paint has not run (app/(site)/layout.tsx).
  useLayoutEffect(() => {
    if (prefersReducedMotion()) return;
    const root = document.documentElement;
    root.classList.add("mwait");
    const t = window.setTimeout(() => root.classList.remove("mwait"), 3000);
    return () => clearTimeout(t);
  }, []);
  return (
    <>
      <div className="deskStage">
        <section ref={desk} data-section="not-found" className="missing">
          <p className="t d60 d60i" data-reveal="display" style={{ left: r(64), top: r(41), color: "var(--color-purple)" }} data-field="notFound.headline.small1">{words.notFound.headline.small1}</p>
          <h1 className="t d140" data-reveal="display" style={{ left: r(287), top: r(41) }} data-field="notFound.headline.big1">{words.notFound.headline.big1}</h1>
          <p className="t cap12" data-reveal="micro" style={{ left: r(285), top: r(170.5) }} data-field="site.nav.goTo">{words.site.nav.goTo}</p>
          <SoundButton style={{ left: r(285), top: r(193) }} />
          <nav data-block="nav" className="navRow pdNav" style={{ left: r(396), top: r(163), gap: r(64) }}>
            {tabs.map((n) => <Tab key={n.id} label={n.label} href={n.href} field={n.field} />)}
          </nav>
        </section>
      </div>
      <div className="mobStage">
        <section ref={phone} data-section="m-not-found" className="missing missing--phone">
          <p className="mt mi37" data-reveal="display" style={{ left: r(20), top: r(24), color: "var(--color-purple)" }} data-field="notFound.headline.small1">{words.notFound.headline.small1}</p>
          <h1 className="mt m78" data-reveal="display" style={{ left: r(20), top: r(76) }} data-field="notFound.headline.big1">{words.notFound.headline.big1}</h1>
          <p className="t mcap11" data-reveal="micro" style={{ left: r(20), top: r(203) }} data-field="site.nav.goTo">{words.site.nav.goTo}</p>
          <SoundButton style={{ left: r(20), top: r(221) }} />
          <nav data-block="nav" className="navRow pdmNav mnav" style={{ position: "absolute", left: r(90), top: r(196), gap: r(24) }}>
            {tabs.map((n) => <Tab key={n.id} label={n.label.toUpperCase()} href={n.href} field={n.field} />)}
          </nav>
        </section>
      </div>
    </>
  );
}
