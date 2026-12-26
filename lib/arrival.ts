/**
 * Arriving under the page transition.
 *
 * A page opened by the pink transition (components/PageTransition.tsx) opens
 * under full pink: the head script in app/(site)/layout.tsx puts `arriving`
 * on <html> before the first paint. Everything on the page that moves waits
 * for the pink to draw back into its blob before it starts — the entrances
 * (lib/reveal.ts, lib/scroll.ts), the poster deck's clock (lib/posters.ts)
 * and the Works rail (lib/useRail.ts) — so the reader sees them from their
 * first frame instead of half-way through.
 *
 * A page opened any other way (typed, reloaded, from another site) has
 * nothing to wait for, and every question here answers at once.
 */

/** The sessionStorage key the leaving page sets and the head script reads. */
export const COVER_KEY = "portd:cover";

/**
 * The home page's first open in a visit plays the preloader instead
 * (components/Preloader.tsx): the head script puts `preloading` on <html>
 * and notes it here so the rest of the visit opens straight away. The page's
 * motion waits for her landing exactly as it waits for the pink.
 */
export const PRELOAD_KEY = "portd:preloaded";

let cover: boolean | null = null;
let pending: boolean | null = null;
let at = -1;
const waiters: (() => void)[] = [];

/**
 * Whether this page is still under the transition. Read off <html> the first
 * time it is asked — the head script has run by then — and kept, so the
 * transition may take the class down as soon as it has the pink in hand.
 */
export function underCover(): boolean {
  read();
  return !!cover;
}

/** Whether the page's motion still waits: under the pink, or the preloader. */
export function waiting(): boolean {
  read();
  return !!pending;
}

function read() {
  if (pending !== null) return;
  const html = typeof document !== "undefined" ? document.documentElement.classList : null;
  cover = !!html?.contains("arriving");
  pending = cover || !!html?.contains("preloading");
}

/** Resolves once the page's motion may start: at once if it never waited. */
export function arrived(): Promise<void> {
  if (!waiting()) return Promise.resolve();
  return new Promise((resolve) => waiters.push(resolve));
}

/** The transition (or the preloader) is done: let everything go. */
export function markArrived() {
  read();
  if (!pending) return;
  pending = false;
  at = performance.now();
  waiters.splice(0).forEach((w) => w());
}

/**
 * When the page's motion started, on the performance clock: the moment the
 * blob came round, or 0 if the page never waited. -1 while it still waits.
 */
export function arrivedAt(): number {
  if (waiting()) return -1;
  return at < 0 ? 0 : at;
}

/**
 * A page with Pinky on it, opened without the preloader: she jumps out of her
 * hole (components/PinkyAppear.tsx) and the page's posters (the Hero's deck,
 * the Works rail) come on only when she touches the ground (owner, 2026-12-24;
 * every page, 2026-12-26), as they do after the preloader. The type does not wait. The
 * head script's `pinkyJump` lets go by itself after 15 s, so a jump that
 * never runs cannot keep the posters away.
 */
let landed = false;
export const beforeLanding = () =>
  !landed && typeof document !== "undefined" && document.documentElement.classList.contains("pinkyJump");
export const markLanded = () => {
  landed = true;
};
/** Back from the browser's page cache: she jumps again, the posters wait again. */
export const jumpAgain = () => {
  landed = false;
  document.documentElement.classList.add("pinkyJump");
};
