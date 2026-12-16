"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { COVER_KEY, markArrived, underCover } from "@/lib/arrival";
import { BREAKPOINT } from "@/lib/board";
import { lensNow, tornPolygon, wordBox } from "@/lib/lens";
import { prefersReducedMotion } from "@/lib/motion";
import { tokens } from "@/lib/tokens";

/**
 * The page transition.
 *
 * Press a button that goes to another page and the cursor's lens — the pink,
 * torn-edged shape already wrapped round that button — floods out from where
 * it stands until the screen is pink. The next page opens under that pink
 * (the head script in app/(site)/layout.tsx paints it full before anything
 * else), and once its type is ready the pink draws back into a near-round
 * blob at the middle of the screen. The page's own motion starts only then
 * (lib/arrival.ts), as the blob shrinks away.
 *
 * On a phone there is no cursor, so the shape floods out of the tapped
 * button's own box, the size the lens would have been.
 *
 * Only for links to another page of this site; jumps within a page, links out,
 * new tabs and the admin are left to the browser. With motion turned down the
 * link simply goes.
 */
const T = tokens.motion.transition;
const C = tokens.motion.cursor;
const E = tokens.motion.ease;
/** Points round the screen-sized shape: the lens's 120 are too coarse at that size. */
const POINTS = 240;
/** Pages with a root layout of their own: no pink waits for the reader there. */
const OTHER_ROOTS = /^\/(keystatic|map|api)(\/|$)/;

type Shape = { x: number; y: number; w: number; h: number };

export default function PageTransition() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let boil = lensNow.boil;
    let shape: Shape = { x: 0, y: 0, w: 0, h: 0 };
    let tween: gsap.core.Timeline | null = null;
    let leaving = false;

    /** The radius of a circle round (x, y) that covers the whole window, torn edge included. */
    const coverRadius = (x: number, y: number) => {
      const vw = window.innerWidth, vh = window.innerHeight;
      return Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y)) + T.jag * 2;
    };

    /** Draw the shape: the cursor's own tear while it is button-sized, a coarser one as it grows. */
    const draw = () => {
      const { x, y, w, h } = shape;
      if (w < 1 || h < 1) {
        el.style.visibility = "hidden";
        return;
      }
      // Blend from the lens's tear to the screen's as the short side grows.
      const k = Math.min(1, Math.max(0, (Math.min(w, h) - 80) / 400));
      const pad = C.jag + (T.jag - C.jag) * k;
      const grain = C.jagScale + (T.jagScale - C.jagScale) * k;
      const amp = pad * Math.min(1, Math.min(w, h) / 40);
      el.style.visibility = "visible";
      el.style.width = `${w + 2 * pad}px`;
      el.style.height = `${h + 2 * pad}px`;
      el.style.transform = `translate3d(${x - w / 2 - pad}px, ${y - h / 2 - pad}px, 0)`;
      el.style.clipPath = tornPolygon(x, y, w, h, { pad, amp, grain, boil, points: POINTS });
    };
    const tick = () => {
      boil += gsap.ticker.deltaRatio(60) / 60 * C.jagSpeed;
      draw();
    };

    // ---- arriving: the pink is up; draw it back once the page is ready ----
    if (underCover()) {
      const still = prefersReducedMotion();
      const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
      const R = coverRadius(cx, cy);
      shape = { x: cx, y: cy, w: 2 * R, h: 2 * R };
      draw();
      // The script has the pink now; the head's full-screen stand-in can go.
      document.documentElement.classList.remove("arriving");
      const phone = !window.matchMedia(`(min-width: ${BREAKPOINT}px)`).matches;
      const rest = phone ? T.restSizePhone : T.restSize;

      const ready = Promise.race([
        document.fonts.ready,
        new Promise((r) => setTimeout(r, T.wait)),
      ]).then(
        // Two frames: the sections' entrances arm on the same fonts promise
        // and need a frame to put their type behind its masks.
        () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
      );
      ready.then(() => {
        if (still) {
          shape.w = shape.h = 0;
          draw();
          markArrived();
          return;
        }
        gsap.ticker.add(tick);
        tween = gsap.timeline({
          delay: T.hold,
          onComplete: () => {
            gsap.ticker.remove(tick);
            shape.w = shape.h = 0;
            draw();
          },
        });
        tween.to(shape, { w: rest, h: rest, duration: T.shrink, ease: E.inOut });
        // Round at the middle: the page's motion starts, and the blob goes.
        tween.call(markArrived, [], `+=${T.rest}`);
        tween.to(shape, { w: 0, h: 0, duration: T.vanish, ease: E.leave });
      });
    }

    // ---- leaving: a press on a link to another page floods the screen ----
    const prefetched = new Set<string>();
    const target = (e: Event): { link: HTMLAnchorElement; url: URL } | null => {
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link) return null;
      if (link.hasAttribute("download")) return null;
      const t = link.getAttribute("target");
      if (t && t !== "_self") return null;
      let url: URL;
      try { url = new URL(link.href, location.href); } catch { return null; }
      if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return null;
      // Same page, another anchor: that is the nav's glide (components/Anchors.tsx).
      if (url.pathname === location.pathname && url.search === location.search) return null;
      if (OTHER_ROOTS.test(url.pathname)) return null;
      return { link, url };
    };

    // The next page is fetched while the pointer is on its button, so it is
    // in the cache by the time the pink has covered this one.
    const prefetch = (e: Event) => {
      const hit = target(e);
      if (!hit) return;
      const href = hit.url.pathname + hit.url.search;
      if (prefetched.has(href)) return;
      prefetched.add(href);
      const l = document.createElement("link");
      l.rel = "prefetch";
      l.href = href;
      document.head.appendChild(l);
    };

    const click = (e: MouseEvent) => {
      if (leaving) { e.preventDefault(); return; }
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (prefersReducedMotion()) return;
      const hit = target(e);
      if (!hit) return;
      e.preventDefault();
      leaving = true;
      tween?.kill();

      // Start from the lens if it is out round this button; else from the
      // button's own box, the size the lens would be; else (a card, a rail,
      // a key press) a pointer-sized blob where the press was.
      let from: Shape;
      if (lensNow.w >= 1 && lensNow.h >= 1) {
        from = { x: lensNow.x, y: lensNow.y, w: lensNow.w, h: lensNow.h };
      } else {
        const b = wordBox(hit.link);
        const small = b.width > 0 && b.width <= C.wrapMaxWidth && b.height <= C.wrapMaxHeight;
        if (small) {
          from = { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width + 2 * C.wrapPadX, h: b.height + 2 * C.wrapPadY };
        } else {
          const r = hit.link.getBoundingClientRect();
          const keyed = e.detail === 0;
          const s = C.size * C.hotScale;
          from = { x: keyed ? r.left + r.width / 2 : e.clientX, y: keyed ? r.top + r.height / 2 : e.clientY, w: s, h: s };
        }
      }
      boil = lensNow.boil;
      shape = { ...from };
      const R = coverRadius(from.x, from.y);
      const go = () => {
        try { sessionStorage.setItem(COVER_KEY, String(Date.now())); } catch { /* private mode: the page opens without the pink */ }
        location.assign(hit.url.href);
      };
      gsap.ticker.add(tick);
      tween = gsap.timeline({ onComplete: go });
      tween.to(shape, { w: 2 * R, h: 2 * R, duration: T.expand, ease: E.inOut });
    };

    // Back to this page from the next one: the browser may hand back the page
    // as it was left, pink and all. Take the pink down.
    const shown = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      leaving = false;
      tween?.kill();
      gsap.ticker.remove(tick);
      shape.w = shape.h = 0;
      draw();
    };

    document.addEventListener("click", click);
    document.addEventListener("pointerover", prefetch, { passive: true });
    document.addEventListener("touchstart", prefetch, { passive: true });
    window.addEventListener("pageshow", shown);
    return () => {
      document.removeEventListener("click", click);
      document.removeEventListener("pointerover", prefetch);
      document.removeEventListener("touchstart", prefetch);
      window.removeEventListener("pageshow", shown);
      gsap.ticker.remove(tick);
      tween?.kill();
    };
  }, []);

  return <div ref={ref} className="pageCover" aria-hidden />;
}
