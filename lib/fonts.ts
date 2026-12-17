/**
 * The site's type, and the one promise that says it is all in.
 *
 * Why this exists (owner, 2026-12-17: words jumped and changed face on page
 * changes and while scrolling). Three things together let a fallback face be
 * painted and then swapped for the real one:
 *  1. `font-display: swap` paints text in the fallback at once and swaps it
 *     when the face arrives. The faces are now `block`: text in a face that
 *     is still coming is kept invisible (up to 3 s), never drawn in another.
 *  2. The font files were served `max-age=0, must-revalidate`, so every page
 *     change (the page transition is a full load) asked the network again
 *     before using them; Safari even refetched them. They are now immutable
 *     for a year (next.config.ts). A changed font must get a new file name:
 *     scripts/check-fonts.mjs holds every file's hash and fails the build if
 *     a file changes under the same name.
 *  3. Only two of the four faces were preloaded, and `document.fonts.ready`
 *     only waits for loads already started: a face first used by something
 *     drawn later (a label, a canvas, an italic line) arrived mid-scroll.
 *     Every face is preloaded, and `fontsReady()` asks for each one by name.
 *
 * Every entrance, split and measurement waits on `fontsReady()`, never on
 * `document.fonts.ready` (the build fails on that, see check-fonts.mjs).
 */

/** Every @font-face in app/globals.css: family, style, weight, file. */
export const FACES = [
  { family: "Moraic", style: "normal", weight: 400, file: "moraic-regular.woff2" },
  { family: "Moraic", style: "italic", weight: 400, file: "moraic-italic.woff2" },
  { family: "Swear Display Cilati", style: "normal", weight: 400, file: "swear-display-cilati.woff2" },
  { family: "Swear Display", style: "italic", weight: 700, file: "swear-display-bolditalic.woff2" },
] as const;

/**
 * Moraic and Swear carry no Vietnamese marks; those glyphs come from Inter,
 * whose subsets load only when a glyph of theirs is first drawn. Asking for
 * them up front keeps a Vietnamese word from changing face as it scrolls in.
 */
const INTER_SAMPLE = "ăâđêôơư ạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ ĐƯ —…→✓✕×·";

/** The longest the page waits for type before it shows what it has. */
const LIMIT_MS = 3000;

let all: Promise<void> | null = null;

/** Resolves once every face of the site is loaded (or after 3 s at worst). */
export function fontsReady(): Promise<void> {
  if (all) return all;
  if (typeof document === "undefined" || !document.fonts) return (all = Promise.resolve());
  const loads = [
    ...FACES.map((f) => document.fonts.load(`${f.style} ${f.weight} 16px "${f.family}"`)),
    document.fonts.load(`16px "Inter Variable"`, INTER_SAMPLE),
  ].map((p) => p.catch(() => undefined));
  all = Promise.race([
    // Not document.fonts.ready after these: in Firefox it can stay pending on
    // an Inter subset nobody uses, which held every entrance for the 3 s limit.
    Promise.all(loads).then(() => undefined),
    new Promise<void>((r) => setTimeout(r, LIMIT_MS)),
  ]);
  return all;
}
