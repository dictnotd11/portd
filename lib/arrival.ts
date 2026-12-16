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

let pending: boolean | null = null;
let at = -1;
const waiters: (() => void)[] = [];

/**
 * Whether this page is still under the transition. Read off <html> the first
 * time it is asked — the head script has run by then — and kept, so the
 * transition may take the class down as soon as it has the pink in hand.
 */
export function underCover(): boolean {
  if (pending === null) {
    pending = typeof document !== "undefined" && document.documentElement.classList.contains("arriving");
  }
  return pending;
}

/** Resolves once the page's motion may start: at once if it never waited. */
export function arrived(): Promise<void> {
  if (!underCover()) return Promise.resolve();
  return new Promise((resolve) => waiters.push(resolve));
}

/** The transition says the blob is round at the middle: let everything go. */
export function markArrived() {
  underCover();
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
  if (underCover()) return -1;
  return at < 0 ? 0 : at;
}
