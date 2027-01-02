"use client";

import { useEffect } from "react";
import type Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { prefersReducedMotion } from "@/lib/motion";
import { ownKeys, setLenis } from "@/lib/smoothScroll";
import { onTransitionTuning, transitionTuning } from "@/lib/transitionTuning";

/**
 * Smooth scroll for the whole site (lib/smoothScroll.ts says what it is and
 * the rules for code that moves the page).
 *
 * Nothing here weighs on the page's loading: Lenis is fetched on its own
 * after the load event (not in the page's script), and only on a mouse or
 * trackpad with motion allowed. It is driven from GSAP's ticker, the
 * clock every motion on the page already runs on, and hands each new scroll
 * to ScrollTrigger in the same frame. While the preloader runs it holds the
 * page still, as the preloader does.
 */
export default function SmoothScroll() {
  useEffect(() => ownKeys(prefersReducedMotion), []);
  useEffect(() => {
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    if (!fine.matches || prefersReducedMotion()) return;

    let lenis: Lenis | null = null;
    let undo: (() => void)[] = [];
    let dead = false;

    const start = async () => {
      const { default: LenisClass } = await import("lenis");
      if (dead) return;
      lenis = new LenisClass({
        lerp: transitionTuning.scrollLerp,
        wheelMultiplier: transitionTuning.scrollWheel,
        smoothWheel: true,
        syncTouch: false,
        // Owner panels and anything else that scrolls inside itself keep their own wheel.
        prevent: (node) => !!node.closest?.("[data-cursor='off'], [data-lenis-prevent]"),
      });
      setLenis(lenis);
      const l = lenis;
      const tick = (time: number) => l.raf(time * 1000);
      // First in the frame, before anything that draws by the scroll. Added at
      // the end of the line (it starts after the load, so everything else was
      // there already), the page moved after the posters were drawn: they
      // stood one frame behind it, 5 to 20 px, never the same twice, and shook
      // as ExtraPoster came up (2027-01-02, bug I12).
      gsap.ticker.add(tick, false, true);
      l.on("scroll", ScrollTrigger.update);
      // The page changes height as sections fold and hold: keep Lenis's end in step.
      const refreshed = () => l.resize();
      ScrollTrigger.addEventListener("refresh", refreshed);
      // The owner's panel (Cuộn mượt) changes the feel live.
      const off = onTransitionTuning(() => {
        l.options.lerp = transitionTuning.scrollLerp;
        l.options.wheelMultiplier = transitionTuning.scrollWheel;
        // VirtualScroll keeps its own copy of the multiplier.
        const vs = (l as unknown as { virtualScroll?: { options?: { wheelMultiplier?: number } } }).virtualScroll;
        if (vs?.options) vs.options.wheelMultiplier = transitionTuning.scrollWheel;
      });
      // Held still under the preloader, let go the moment it ends.
      const html = document.documentElement;
      const hold = () => (html.classList.contains("preloading") ? l.stop() : l.start());
      hold();
      const watch = new MutationObserver(hold);
      watch.observe(html, { attributes: true, attributeFilter: ["class"] });
      undo = [
        () => watch.disconnect(),
        off,
        () => ScrollTrigger.removeEventListener("refresh", refreshed),
        () => gsap.ticker.remove(tick),
        () => { setLenis(null); l.destroy(); },
      ];
    };

    // After the load: nothing of the page's own loading waits on it.
    const onLoad = () => void start();
    if (document.readyState === "complete") onLoad();
    else window.addEventListener("load", onLoad, { once: true });

    return () => {
      dead = true;
      window.removeEventListener("load", onLoad);

      undo.forEach((f) => f());
      lenis = null;
    };
  }, []);

  return null;
}
