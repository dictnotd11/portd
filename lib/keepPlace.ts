import { drawnScale } from "./drawnScale";
import { hugMasks } from "./maskup";

/**
 * Masks never move the words they hold.
 *
 * Owner, 2026-12-20: "the frame starts wide, and when the animation is done
 * it narrows: the text jerks." Measured with the layout probe
 * (scripts/layout_probe.py): wrapping type in masks changed where the browser
 * put it. The board's type is trimmed to its cap line and baseline
 * (`text-box` on .t/.mt); split into line and word boxes, WebKit no longer
 * trims the pieces the same way, so the whole entrance played 8–32 px lower
 * (Works › 8+ Projects, Most Works, and; MoreWorks; the phone's About and
 * Works) and every line jumped up when the masks came down. Firefox did the
 * same by 2–4 px (the Hero's bio, About › Button).
 *
 * So the place of every line is read before the masks go on and again after,
 * and each mask is nudged by the difference with `position: relative; top`,
 * which moves it and its clip without moving anything around it. The masks
 * go with the entrance; nothing is left behind.
 */

type Line = { top: number };

/** The tops of the lines of text inside `root`, top to bottom. */
export function lineTops(root: Element): number[] {
  const tops: number[] = [];
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    if (!n.textContent?.trim() || n.parentElement?.closest(".rollNext, .sr-only")) continue;
    range.selectNodeContents(n);
    for (const q of range.getClientRects()) if (q.width >= 0.5) tops.push(q.top);
  }
  tops.sort((a, b) => a - b);
  const lines: Line[] = [];
  for (const t of tops) {
    const last = lines[lines.length - 1];
    if (last && t - last.top < 3) continue;
    lines.push({ top: t });
  }
  return lines.map((l) => l.top);
}

/**
 * Where the lines of `el` go when its markup is laid out afresh, as it is
 * when the masks come down and the original nodes go back. Read off a copy
 * laid over it, because the nodes already on the page can still carry a
 * layout from before the last font arrived (Firefox: the Hero's bio was laid
 * out 2.5 px looser until it was put back, then closed up).
 */
function freshTops(el: HTMLElement, original: HTMLElement, width: number): number[] {
  const parent = el.parentElement;
  if (!parent) return [];
  const copy = original.cloneNode(true) as HTMLElement;
  copy.removeAttribute("id");
  copy.setAttribute("aria-hidden", "true");
  copy.style.visibility = "hidden";
  copy.style.pointerEvents = "none";
  copy.style.transform = "none";
  const cs = getComputedStyle(el);
  if (cs.position === "static" || cs.position === "relative") {
    copy.style.position = "absolute";
    copy.style.left = `${el.offsetLeft}px`;
    copy.style.top = `${el.offsetTop}px`;
    copy.style.margin = "0";
  }
  copy.style.width = `${width}px`;
  parent.insertBefore(copy, el.nextSibling);
  // Relative to the copy's own box, so whatever moves the element on the
  // page (a drift, a held layer) is left out of it.
  const top = copy.getBoundingClientRect().top;
  const tops = lineTops(copy).map((t) => t - top);
  copy.remove();
  return tops;
}

/** The top of the first line of text inside `el`, or null. */
function firstTop(el: Element): number | null {
  const t = lineTops(el);
  return t.length ? t[0] : null;
}

/**
 * Runs `build` (which wraps `els` in masks) and puts every masked line back
 * where it stood before. `masks` finds the mask boxes inside one element.
 */
export function keepPlace<T>(els: HTMLElement[], build: () => T, masks = ".revealLine-mask, .revealWord-mask"): T {
  // The markup as it is before the split: the layout to keep is its layout.
  const originals = els.map((el) => el.cloneNode(true) as HTMLElement);
  const scales = els.map(drawnScale);
  const widths = els.map((el, i) => el.getBoundingClientRect().width / scales[i]);
  const before = els.map((el) => lineTops(el));
  const out = build();
  const place = (el: HTMLElement, was: number[], z: number) => {
    if (!was.length || !el.isConnected) return;
    const boxes = [...el.querySelectorAll<HTMLElement>(masks)];
    if (!boxes.length) return;
    // Where each mask's words sit without the nudge already on it, and
    // without the entrance's own offset (the words wait below their edge).
    const moved = boxes.flatMap((b) => [...b.querySelectorAll<HTMLElement>("*")].filter((d) => d.style.transform));
    const kept = moved.map((d) => d.style.transform);
    moved.forEach((d) => { d.style.transform = "none"; });
    const at = boxes.map((b) => {
      const t = firstTop(b);
      return t === null ? null : t - (parseFloat(b.style.top) || 0) * z;
    });
    moved.forEach((d, i) => { d.style.transform = kept[i]; });
    // Group the masks into lines by where they sit.
    const rows: number[] = [];
    [...at].filter((t): t is number => t !== null).sort((a, b) => a - b).forEach((t) => {
      if (!rows.length || t - rows[rows.length - 1] >= 3) rows.push(t);
    });
    boxes.forEach((b, k) => {
      const t = at[k];
      if (t === null) return;
      const row = rows.findIndex((r) => Math.abs(r - t) < 3);
      const want = was[Math.min(row, was.length - 1)] ?? was[0];
      const d = (want - (rows[row] ?? t)) / z;
      if (Math.abs(d) < 0.3) {
        b.style.removeProperty("top");
        return;
      }
      b.style.position = "relative";
      b.style.top = `${d.toFixed(2)}px`;
    });
  };
  els.forEach((el, i) => place(el, before[i], scales[i]));
  // Every mask's lower edge right under the words it uncovers.
  els.forEach((el) => hugMasks([...el.querySelectorAll<HTMLElement>(masks)], el));
  // Read again once the page has settled: a font that has just arrived can
  // change the layout the masks come down to (Firefox closed the Hero's bio
  // up 2.5 px after the split was built). Until the entrance plays the words
  // are behind their masks, so a correction here is never seen.
  const again = () => els.forEach((el, i) => {
    if (!el.querySelector(masks)) return;
    const rel = freshTops(el, originals[i], widths[i]);
    if (!rel.length) return;
    // Back on the page, in the element's own frame. The element's box does
    // not move when its contents are split, only its height can change.
    const top = el.getBoundingClientRect().top;
    place(el, rel.map((t) => t + top), drawnScale(el));
  });
  // Then keep reading while the masks are up (a quarter of a second apart,
  // which costs nothing): whatever settles the layout, a font, a late style,
  // the words stand where they will stand once the masks come down. Most of
  // the time they are still waiting under their edge; a nudge mid-rise is a
  // few pixels spread over the rise instead of a jump at its end.
  requestAnimationFrame(() => requestAnimationFrame(again));
  const watch = window.setInterval(() => {
    if (!els.some((el) => el.isConnected && el.querySelector(masks))) {
      window.clearInterval(watch);
      document.fonts?.removeEventListener("loadingdone", again);
      return;
    }
    again();
  }, 250);
  document.fonts?.addEventListener("loadingdone", again);
  return out;
}

/** For one block put inside `el` (maskUp's shift): the same nudge, on it. */
export function keepPlaceOf(el: HTMLElement, inner: HTMLElement, wasTop: number | null) {
  if (wasTop === null) return;
  const now = firstTop(inner);
  if (now === null) return;
  const d = (wasTop - now) / drawnScale(el);
  if (Math.abs(d) < 0.3) return;
  inner.style.position = "relative";
  inner.style.top = `${d.toFixed(2)}px`;
}

export { firstTop };
