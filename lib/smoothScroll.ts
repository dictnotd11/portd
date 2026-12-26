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

/**
 * Run fn at the next frame it may move the page: at once when the scroll is
 * this module's own glide (`shiftBy` carries that along), else once the
 * browser's own scroll has come to rest. WebKit runs every scroll key as a
 * glide of its own, and any scroll set from code ends it where it is
 * (2026-12-23, bug H9). `now`: what cannot wait for that.
 */
const REST = 120; // ms without a move
export function whenMovable(fn: () => void, now: () => boolean = () => false) {
  let y = NaN;
  let since = 0;
  const look = (t: number) => {
    if (window.scrollY !== y) { y = window.scrollY; since = t; }
    if (own || lenis?.isScrolling === "smooth" || t - since >= REST || now()) fn();
    else requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}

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
 *
 * `from`: where the page stood before the caller changed its height. A page
 * made shorter under a reader at its foot is pulled up by the browser itself,
 * so a scroll read afterwards has the move in it already (2026-12-22, bug H7:
 * End, or the scrollbar dragged to the bottom, landed a Services run short).
 */
export function shiftBy(dy: number, from = window.scrollY) {
  const y = Math.max(0, from + dy);
  if (!lenis) {
    if (own) { own.from += dy; own.to += dy; }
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

/**
 * A glide the reader asked for by name (the nav) is on its way. A section that
 * would hold the page on the way past (ExtraPoster) lets it through: held, the
 * phone's ABOUT stopped at ExtraPoster for good (2026-12-22, bug H8). It ends
 * when the page gets there, when the reader takes over, or after GUIDE_MAX.
 */
let guided = false;
const GUIDE_MAX = 4000;
let letGo = () => {};
const guide = (top: number) => {
  letGo();
  guided = true;
  const t0 = performance.now();
  let raf = 0;
  letGo = () => {
    guided = false;
    cancelAnimationFrame(raf);
    for (const e of ["wheel", "touchmove", "keydown"]) window.removeEventListener(e, letGo);
    letGo = () => {};
  };
  const watch = () => {
    if (Math.abs(window.scrollY - top) < 2 || performance.now() - t0 > GUIDE_MAX) letGo();
    else raf = requestAnimationFrame(watch);
  };
  raf = requestAnimationFrame(watch);
  for (const e of ["wheel", "touchmove", "keydown"]) window.addEventListener(e, letGo, { passive: true });
};
export const isGuided = () => guided;

/**
 * End and Home (on a Mac also ⌘↓ and ⌘↑) on the home page are the site's own
 * glide, as the nav is. Left to the browser they are a glide too, but one that
 * ends wherever anything else sets the scroll: a layout measured again as the
 * page loads, the Services fold, ExtraPoster's hold (2026-12-23, bug H9).
 * The other pages keep the browser's.
 */
export function ownKeys(still: () => boolean) {
  const onKey = (e: KeyboardEvent) => {
    if (e.defaultPrevented || e.shiftKey || e.altKey || e.ctrlKey || window.location.pathname !== "/") return;
    if ((e.target as HTMLElement | null)?.closest?.("input, textarea, select, [contenteditable], [data-lenis-prevent], [data-cursor='off']")) return;
    const end = e.key === "End" || (e.metaKey && e.key === "ArrowDown");
    if (!end && e.key !== "Home" && !(e.metaKey && e.key === "ArrowUp")) return;
    e.preventDefault();
    const to = end ? document.documentElement.scrollHeight - window.innerHeight : 0;
    if (still()) { guide(to); jumpTo(to); }
    else if (lenis) glideTo(to);
    else strollTo(to, 1.2);
  };
  window.addEventListener("keydown", onKey);
  return () => window.removeEventListener("keydown", onKey);
}

/** A jump the reader asked for (the nav): glides with smooth scroll, else the browser's smooth. */
export function glideTo(y: number, instant = false) {
  const top = Math.max(0, Math.round(y));
  guide(top);
  if (lenis) {
    lenis.resize();
    lenis.scrollTo(top, instant ? { immediate: true, force: true } : { force: true, duration: 1.2 });
  } else window.scrollTo({ top, behavior: instant ? "auto" : "smooth" });
}

/** Eased in and out, its top speed only half as much again as its mean. */
const calm = (p: number) => p * p * (3 - 2 * p);
/** The unhurried glide where the browser scrolls on its own. */
let own: { from: number; to: number } | null = null;
let stopOwn = () => {};

/**
 * An unhurried glide over `seconds`, for a long way the reader is meant to see
 * go by (the Archive's corner button). The reader's own hand ends it.
 */
export function strollTo(y: number, seconds: number) {
  const top = Math.max(0, Math.round(y));
  guide(top);
  if (lenis) {
    lenis.resize();
    lenis.scrollTo(top, { force: true, duration: seconds, easing: calm });
    return;
  }
  stopOwn();
  const way = { from: window.scrollY, to: top };
  own = way;
  const t0 = performance.now();
  let raf = 0;
  const stop = () => {
    own = null;
    cancelAnimationFrame(raf);
    for (const e of ["wheel", "touchstart", "keydown"]) window.removeEventListener(e, stop);
    stopOwn = () => {};
  };
  const step = () => {
    const p = Math.min(1, (performance.now() - t0) / 1000 / seconds);
    window.scrollTo({ top: way.from + (way.to - way.from) * calm(p), behavior: "instant" as ScrollBehavior });
    if (p < 1) raf = requestAnimationFrame(step);
    else stopOwn();
  };
  raf = requestAnimationFrame(step);
  stopOwn = stop;
  for (const e of ["wheel", "touchstart", "keydown"]) window.addEventListener(e, stop, { passive: true });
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

/**
 * Hold the page still: no wheel, no touch, no scroll keys move it until
 * `unlock` (ExtraPoster keeps its layer held until its copy has come up,
 * owner 2026-12-22). The events are stopped where they start, so it holds
 * with smooth scroll (Lenis stops too) and with the browser's own scroll
 * alike. Locks nest by name. Never `overflow: hidden` on the root for this
 * (2026-12-22, bug I4): on html and body together it made the body clip its
 * own box and the whole screen went blank for the length of the hold.
 */
const locks = new Set<string>();
const KEYS = new Set([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "End", "Home"]);
const block = (e: Event) => {
  if (e instanceof KeyboardEvent && !KEYS.has(e.key)) return;
  // A finger already scrolling the page cannot be stopped; asking only logs an error.
  if (e.cancelable) e.preventDefault();
  // Lenis listens on the window too; it must not see these either.
  e.stopImmediatePropagation();
};
const OPT: AddEventListenerOptions = { passive: false, capture: true };
/**
 * `at`: where to hold. With smooth scroll a glide already heading past it is
 * turned to end there (it eases in and stops at `at`, no overshoot and pull
 * back); without, the page is put there.
 */
export function lock(name: string, at?: number) {
  if (locks.has(name)) return;
  locks.add(name);
  if (at !== undefined) {
    if (lenis) { lenis.resize(); lenis.scrollTo(Math.max(0, at), { force: true }); }
    else jumpTo(at);
  }
  if (locks.size > 1) return;
  window.addEventListener("wheel", block, OPT);
  window.addEventListener("touchmove", block, OPT);
  window.addEventListener("keydown", block, OPT);
  document.documentElement.classList.add("scrollLocked");
}
export function unlock(name: string) {
  if (!locks.delete(name) || locks.size) return;
  window.removeEventListener("wheel", block, OPT);
  window.removeEventListener("touchmove", block, OPT);
  window.removeEventListener("keydown", block, OPT);
  document.documentElement.classList.remove("scrollLocked");
}
