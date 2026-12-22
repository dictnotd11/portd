/**
 * Smooth scroll (owner, 2026-12-22: "smooth scroll cho toàn bộ website mà
 * không ảnh hưởng đến loading hay các hiệu ứng khác").
 *
 * Lenis eases the wheel: each notch moves the page toward where it asked, a
 * share of the way every frame (`motion.smooth.lerp`). It moves the real
 * window scroll — no wrapper, no transform — so everything that reads the
 * scroll keeps working as it did: the sticky held sections (Services, Works,
 * ExtraPoster), ScrollTrigger, the canvases, a reload landing where it was.
 *
 * Where it runs: a mouse or trackpad (a fine pointer that hovers), motion
 * allowed. A phone, a tablet's touch and reduced motion keep the browser's own
 * scroll, untouched; so does the CMS preview (it asks for reduced motion).
 * It starts after the page has loaded and holds still while the preloader runs.
 *
 * Code that moves the scroll itself goes through here, never window.scrollTo:
 * Lenis carries its own idea of where the page is and, mid-glide, would put a
 * bare jump straight back. `jumpTo` moves at once; `shiftBy` moves the page by
 * an amount and carries an unfinished glide along with it, so a section that
 * changes the page's height under the reader (the Services fold, the Works
 * page re-centring its endless run) does not jerk; `glideTo` is the nav's
 * jump; `settle` drops a glide in progress.
 */
import type Lenis from "lenis";

let lenis: Lenis | null = null;

/** Set by components/SmoothScroll.tsx; null wherever the browser scrolls on its own. */
export function setLenis(l: Lenis | null) {
  lenis = l;
}

export const smoothScrolling = () => !!lenis;

/** Where the page is headed: the end of the glide in progress, or where it is. */
export const aimOf = () => (lenis ? lenis.targetScroll : window.scrollY);

/** Move to y now. */
export function jumpTo(y: number) {
  const top = Math.max(0, y);
  if (lenis) {
    lenis.resize();
    lenis.scrollTo(top, { immediate: true, force: true });
  } else window.scrollTo({ top, behavior: "instant" as ScrollBehavior });
}

/** The parts of Lenis 1.3.32's glide this moves (pinned in package.json). */
type Glide = { isRunning: boolean; from: number; value: number; to: number };

/**
 * Move the page by dy now, and keep any glide going: the whole glide — where
 * it came from, where it is, where it is going — moves by dy, so it carries on
 * unbroken from the new place and ends dy from where it would have. The nav's
 * glide to Works crosses the Services fold and still lands on Works.
 */
export function shiftBy(dy: number) {
  const y = Math.max(0, window.scrollY + dy);
  if (!lenis) {
    window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
    return;
  }
  const glide = (lenis as unknown as { animate?: Glide }).animate;
  lenis.resize();
  if (lenis.isScrolling === "smooth" && glide?.isRunning) {
    glide.from += dy;
    glide.value += dy;
    glide.to += dy;
    lenis.animatedScroll += dy;
    lenis.targetScroll += dy;
    // Lenis leaves a native scroll alone while it glides; the next frame goes on from here.
    window.scrollTo({ top: y, behavior: "instant" as ScrollBehavior });
  } else lenis.scrollTo(y, { immediate: true, force: true });
}

/** A jump the reader asked for (the nav): glides with smooth scroll, else the browser's smooth. */
export function glideTo(y: number, instant = false) {
  const top = Math.max(0, Math.round(y));
  if (lenis) {
    lenis.resize();
    lenis.scrollTo(top, instant ? { immediate: true, force: true } : { force: true, duration: 1.2 });
  } else window.scrollTo({ top, behavior: instant ? "auto" : "smooth" });
}

/**
 * A push the reader gave sideways (a trackpad swiped left or right on the
 * Collect page): added to where the page is headed, eased like the wheel.
 */
export function nudge(dy: number) {
  if (lenis) lenis.scrollTo(Math.max(0, lenis.targetScroll + dy), { force: true });
  else window.scrollTo({ top: Math.max(0, window.scrollY + dy), behavior: "instant" as ScrollBehavior });
}

/** Drop a glide in progress where it is, so code can move the page frame by frame itself. */
export function settle() {
  if (lenis && lenis.isScrolling === "smooth") lenis.scrollTo(window.scrollY, { immediate: true, force: true });
}
