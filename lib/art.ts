import { canvasOf } from "./pictures";

/**
 * Pictures drawn on a canvas (the hero's poster deck, the Works rail).
 *
 * Why (owner, 2026-12-17: the hero's posters sometimes never appeared). A
 * canvas sheet is drawn only once its picture has decoded, and each picture
 * used to be one `new Image()` with no second chance: a single failed request
 * (a network blip, Safari dropping requests across the page transition) left
 * that poster blank for the whole visit, and when all of them failed the hero
 * was empty. Measured: one failed request per picture gave an empty hero for
 * good; on slow 4G the first poster took 9 s.
 *
 * Now a picture that fails is asked for again (1 s, 2 s, 4 s, … up to six
 * times, and again whenever the browser comes back online), and the first
 * posters are preloaded from the server's HTML (Posters.tsx), so they are on
 * their way before any script has run.
 */
const RETRIES = 6;

export type Art = { img: HTMLImageElement; ok: () => boolean };

const failed = new Set<() => void>();
let listening = false;

/** Loads `src` into an image that keeps trying until it has a picture. */
export function loadArt(upload: string): Art {
  const src = canvasOf(upload);
  const img = new Image();
  img.decoding = "async";
  let tries = 0;
  let timer = 0;
  const again = () => {
    failed.delete(again);
    window.clearTimeout(timer);
    // A new query string, so neither the browser nor a cache in between
    // hands back the response that failed.
    img.src = src + (src.includes("?") ? "&" : "?") + "retry=" + tries;
  };
  img.onerror = () => {
    if (tries >= RETRIES) return;
    tries += 1;
    failed.add(again);
    timer = window.setTimeout(again, 1000 * 2 ** (tries - 1));
    if (!listening) {
      listening = true;
      window.addEventListener("online", () => [...failed].forEach((f) => f()));
    }
  };
  img.src = src;
  return { img, ok: () => img.complete && img.naturalWidth > 0 };
}
