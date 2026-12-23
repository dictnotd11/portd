"use client";

import gsap from "gsap";
import { drawnScale } from "./drawnScale";
import { CLEAR, CLEAR_LIFT } from "./motion";
import { firstTop, keepPlaceOf } from "./keepPlace";

/**
 * A mask reveal that cannot change where the text breaks.
 *
 * Splitting a paragraph into lines hands every line its own block, and a block
 * re-wraps: the first line of an indented paragraph has only what is left
 * after the indent, so the copy collapses into a narrow column for as long as
 * the split is up. Nothing here touches the paragraph's own box. Its contents
 * are moved into one block span, the paragraph is clipped to its own box with
 * the bottom edge closed, and the span rises from behind that edge. The span
 * fills the paragraph's content box, so the text wraps exactly as it did.
 */
export type Unmask = () => void;

/**
 * `bleed`, in em, drops the bottom edge below the box.
 *
 * The type on this board is trimmed to its baseline, so an edge laid on the
 * box bottom shaves the descenders. An entrance can close it flat because it
 * takes the mask down again at the end and leaves the frame untouched. A mask
 * that stays up all the way to a standstill — Services keeps one on every
 * paragraph it moves — cannot: it would sit on the resting page as a row of
 * clipped tails. Dropping the edge a quarter of an em clears them, and the
 * line simply goes behind it a few pixels lower down.
 *
 * Since 2026-12-23 `bleed` is only for what has no words of its own to
 * measure (a picture): words get their edge from their ink (`edgeUnder`).
 */
/**
 * The baseline of the last line of text inside `root`, from its line boxes
 * and the font's own ascent and descent. The board's type is trimmed to its
 * baseline, so a box that holds all its words ends at that baseline; one that
 * ends above it has words hanging out of it. The roll's second copy is left
 * out: the roll keeps it hidden below the first.
 */
let ruler: CanvasRenderingContext2D | null = null;
function lastBaseline(root: HTMLElement): number | null {
  let best: { bottom: number; base: number } | null = null;
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const z = drawnScale(root);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const host = n.parentElement;
    if (!n.textContent?.trim() || !host || host.closest(".rollNext, .sr-only")) continue;
    range.selectNodeContents(n);
    const rects = [...range.getClientRects()].filter((q) => q.width >= 0.5);
    const q = rects[rects.length - 1];
    if (!q || (best && q.bottom <= best.bottom)) continue;
    ruler ??= document.createElement("canvas").getContext("2d");
    if (!ruler) return null;
    const cs = getComputedStyle(host);
    ruler.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = ruler.measureText("H");
    const a = m.fontBoundingBoxAscent * z, d = m.fontBoundingBoxDescent * z;
    best = { bottom: q.bottom, base: q.top + (q.height - (a + d)) / 2 + a };
  }
  return best ? best.base : null;
}

/** How far the deepest glyph of `root`'s text hangs below its baseline, px on screen. */
function depthOf(root: Element): number {
  let depth = 0;
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const z = drawnScale(root);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const host = n.parentElement;
    const said = n.textContent?.trim();
    if (!said || !host || host.closest(".rollNext, .sr-only")) continue;
    ruler ??= document.createElement("canvas").getContext("2d");
    if (!ruler) return 0;
    const cs = getComputedStyle(host);
    ruler.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    // Set in capitals, a word has no tails, whatever it is written with.
    const text = cs.textTransform === "uppercase" ? said.toUpperCase() : said;
    depth = Math.max(depth, ruler.measureText(text).actualBoundingBoxDescent * z);
  }
  return depth;
}

/**
 * Where a mask's lower edge belongs (page px): right under the words' own ink.
 *
 * Owner, 2026-12-23: *lỗi mask từ vị trí quá xa*. The edge used to be let down
 * a flat half em for any tail there might be, below a box that often hangs
 * under the words already, so a headline came out of nowhere 91 px under its
 * place and floated up. Now it is the last baseline in `piece`, plus how far
 * the deepest letter of the whole element (`all`) hangs below it, so every
 * word of one title still comes up from one line, plus a hair of air.
 */
export function edgeUnder(piece: HTMLElement, all: Element = piece): number | null {
  const base = lastBaseline(piece);
  if (base === null) return null;
  const z = drawnScale(piece);
  const fs = (parseFloat(getComputedStyle(piece).fontSize) || 16) * z;
  return base + depthOf(all) + Math.max(1.5 * z, 0.03 * fs);
}

/** Lays the lower edge of ready-made masks (words, lines, letters) under their ink. Read at rest. */
export function hugMasks(masks: HTMLElement[], all: Element) {
  const edges = masks.map((m) => {
    const cs = getComputedStyle(m);
    const inset = cs.clipPath.startsWith("inset(") ? cs.clipPath.slice(6, -1).split(/\s+/) : null;
    const edge = inset ? edgeUnder(m, all) : null;
    if (!inset || edge === null) return null;
    const fs = parseFloat(cs.fontSize) || 16;
    const [t, right = t, , left = right] = inset;
    const b = (m.getBoundingClientRect().bottom - edge) / drawnScale(m) / fs;
    return `inset(${t} ${right} ${b.toFixed(4)}em ${left})`;
  });
  masks.forEach((m, i) => { if (edges[i]) m.style.clipPath = edges[i]!; });
}

/**
 * How far, in yPercent of the shift, a masked piece is parked or sent out:
 * the house distance (motion.mask.clearLift), stretched for words taller than
 * their own box (see maskUp).
 */
/** The top of the ink of the first line inside `root` (its tallest glyph). */
function firstInkTop(root: HTMLElement): number | null {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const z = drawnScale(root);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const host = n.parentElement;
    if (!n.textContent?.trim() || !host || host.closest(".rollNext, .sr-only")) continue;
    range.selectNodeContents(n);
    const q = [...range.getClientRects()].find((r) => r.width >= 0.5);
    if (!q) continue;
    ruler ??= document.createElement("canvas").getContext("2d");
    if (!ruler) return null;
    const cs = getComputedStyle(host);
    ruler.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = ruler.measureText(n.textContent.trim());
    const a = m.fontBoundingBoxAscent * z, d = m.fontBoundingBoxDescent * z;
    return q.top + (q.height - (a + d)) / 2 + a - m.actualBoundingBoxAscent * z;
  }
  return null;
}

export function liftOf(shift: Element): number {
  const k = Number((shift as HTMLElement).dataset?.reach) || 1;
  return CLEAR_LIFT * k;
}

/**
 * WebKit paints nothing of a clipped box past its own `text-box` trim, so a
 * trimmed line (PREV., NEXT, GRADUATION PROJECT) rose with its tails, or its
 * whole second line, missing and got them back when the mask came down. For
 * the length of the mask such a box is given room on every side, past
 * whatever hangs out of it, paid back by its margins. Only there: Firefox
 * trims a padded box differently. Room that would move the words or their
 * neighbours is not taken: first the sides are given up, then all of it.
 */
const isWebKit = () => /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Edg\//.test(navigator.userAgent);
type Room = { v: number; h: number; undo: Unmask };
function giveRoom(el: HTMLElement, shift: HTMLElement, hang: number): Room | null {
  const cs = getComputedStyle(el);
  if (!isWebKit() || (cs.getPropertyValue("text-box-trim") || "none") === "none") return null;
  const px = (v: string) => parseFloat(v) || 0;
  const em = px(cs.fontSize) || 16;
  const sides = ["Top", "Right", "Bottom", "Left"] as const;
  const old = sides.map((s) => [el.style[`padding${s}`], el.style[`margin${s}`]]);
  const at = sides.map((s) => [px(cs[`padding${s}`]), px(cs[`margin${s}`])]);
  const undo = () => sides.forEach((s, i) => { [el.style[`padding${s}`], el.style[`margin${s}`]] = old[i]; });
  const around = () => [shift, el.parentElement, el.nextElementSibling].flatMap((n) => {
    const q = n?.getBoundingClientRect();
    return q ? [q.top, q.bottom, q.left, q.right] : [0, 0, 0, 0];
  });
  const was = around();
  const v = em + hang;
  for (const h of [em / 2, 0]) {
    sides.forEach((s, i) => {
      const room = i % 2 ? h : v;
      if (!room) return;
      el.style[`padding${s}`] = `${at[i][0] + room}px`;
      el.style[`margin${s}`] = `${at[i][1] - room}px`;
    });
    if (around().every((n, i) => Math.abs(n - was[i]) <= 0.25)) return { v, h, undo };
    undo();
  }
  return null;
}

/**
 * `closeTop` lays the top edge on the first line's own ink instead of 45% of
 * the box above it: for a piece leaving upward under something that sits
 * just above it (the phone Collect's Archived under (collect)), which the
 * open edge let it show over on its way out.
 */
export function maskUp(el: HTMLElement, bleed = 0, o: { closeTop?: boolean } = {}): { shift: HTMLElement; done: Unmask } {
  // An inline element (a red button inside a plain span, as in Footer › Links)
  // cannot hold the block span: the block breaks the inline box into empty
  // fragments, the clip is cut from those, and the word showed as a sliver
  // of its first letter for the whole rise, then popped in when the mask came
  // down (owner, 2026-12-17). For the length of the mask it is an inline
  // block, whose box is the whole word.
  const wasInline = getComputedStyle(el).display === "inline";
  const priorDisplay = el.style.display;
  const wasTop = firstTop(el);
  if (wasInline) el.style.display = "inline-block";
  const shift = document.createElement("span");
  shift.style.display = "block";
  shift.className = "revealShift";
  while (el.firstChild) shift.appendChild(el.firstChild);
  el.appendChild(shift);
  // Wrapping the words moved them in some engines (lib/keepPlace.ts): put
  // them back before anything is measured from them.
  keepPlaceOf(el, shift, wasTop);
  // Open at the top for ascenders and at the sides for the swash italic's
  // tail; closed at the bottom, which is the edge the line comes up behind.
  // The mask is the element's box, but what it holds can be taller than that
  // box: a two-line button (About › Button, graduation / project) sits in a
  // box trimmed to one line, so its second line was cut off for the whole
  // rise and popped in at the end (owner, 2026-12-17). The lower edge is let
  // down to the last line's baseline, then the usual bleed below it.
  const z = drawnScale(el); // boxes are read on screen, the clip is written in the board's own px
  const box = el.getBoundingClientRect();
  const base = lastBaseline(shift);
  const below = base === null ? 0 : Math.max(0, base - box.bottom);
  // The box itself is left alone (padding it changed how Firefox trims the
  // type and the words dropped 3-4 px for the length of the mask). The clip
  // reaches past the box instead, and the shift records how much taller its
  // words are than its box, so a rise or a leave is measured in the words'
  // height (liftOf), not the box's, and starts or ends fully out of sight.
  const h = shift.getBoundingClientRect().height;
  // The top is open by 45% of the box for ascenders; a face whose capitals
  // reach higher than that (Swear's bold italic on a short box) is let out
  // to its own ink, or the last pixels of every capital popped in at the end.
  const ink = firstInkTop(shift);
  const above = ink === null ? 0 : Math.max(0, box.top - 0.45 * box.height - ink);
  // The lower edge: right under the words, or the bleed for a piece that also holds a picture.
  const em = parseFloat(getComputedStyle(el).fontSize) || 16;
  const under = shift.querySelector("img, picture, svg, canvas, video") ? null : edgeUnder(shift);
  const bottomEdge = under !== null ? `${((box.bottom - under) / z / em).toFixed(4)}em` : below > 0.5 ? `calc(${-bleed}em - ${(below / z).toFixed(1)}px)` : `${-bleed}em`;
  const topEdge = o.closeTop
    ? `${-(Math.max(0, box.top - (ink ?? box.top) + 1) / z).toFixed(1)}px`
    : above > 0.5 ? `calc(-45% - ${(above / z).toFixed(1)}px)` : "-45%";
  // How far a piece must travel to be fully out of sight, below the lower
  // edge on the way in and above the upper edge on the way out, measured on
  // its ink. The house distance (clearLift, in the shift's height) is a
  // minimum; a piece that would still show a sliver there goes further.
  if (h > 0) {
    const fs = (parseFloat(getComputedStyle(el).fontSize) || 16) * z;
    const lowEdge = under ?? box.bottom + bleed * fs + below;
    const highEdge = box.top - 0.45 * box.height - above;
    const inkTop = ink ?? box.top;
    const inkBottom = (base ?? box.bottom) + 0.35 * fs;
    const need = Math.max(lowEdge - inkTop, inkBottom - highEdge) + 1;
    const k = Math.max(1, need / ((CLEAR_LIFT / 100) * h));
    if (k > 1.001) shift.dataset.reach = k.toFixed(3);
  }
  // With room round it the box is taller: the same two edges, read from the new box.
  const room = giveRoom(el, shift, below / z);
  const top = room ? `calc(${topEdge.replace(/-45%/, `${(-0.45 * box.height / z).toFixed(2)}px`)} + ${room.v.toFixed(2)}px)` : topEdge;
  const bottom = room ? `calc(${bottomEdge} + ${room.v.toFixed(2)}px)` : bottomEdge;
  const side = room ? `calc(-0.45em + ${room.h.toFixed(2)}px)` : "-0.45em";
  gsap.set(el, { clipPath: `inset(${top} ${side} ${bottom} ${side})` });
  return {
    shift,
    done: () => {
      gsap.set(el, { clearProps: "clipPath" });
      room?.undo();
      gsap.set(shift, { clearProps: "transform" });
      while (shift.firstChild) el.insertBefore(shift.firstChild, shift);
      shift.remove();
      if (wasInline) el.style.display = priorDisplay;
    },
  };
}

/** The ink of every line of text inside `root`: its highest and lowest glyph, page px. */
export function inkOf(root: HTMLElement): { top: number; bottom: number } | null {
  let top = Infinity, bottom = -Infinity;
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const z = drawnScale(root);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const host = n.parentElement;
    const text = n.textContent?.trim();
    if (!text || !host || host.closest(".rollNext, .sr-only")) continue;
    ruler ??= document.createElement("canvas").getContext("2d");
    if (!ruler) return null;
    const cs = getComputedStyle(host);
    ruler.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = ruler.measureText(text);
    const a = m.fontBoundingBoxAscent * z, d = m.fontBoundingBoxDescent * z;
    range.selectNodeContents(n);
    for (const q of range.getClientRects()) {
      if (q.width < 0.5) continue;
      const base = q.top + (q.height - (a + d)) / 2 + a;
      top = Math.min(top, base - m.actualBoundingBoxAscent * z);
      bottom = Math.max(bottom, base + m.actualBoundingBoxDescent * z);
    }
  }
  return Number.isFinite(top) ? { top, bottom } : null;
}

/**
 * How far, in yPercent of its own height, a split line or word must be
 * parked below its mask (dir 1) or sent above it (dir −1) for none of its ink
 * to show: at least `least` (the house `motion.mask.clear`), further for type
 * whose glyphs reach past its line box (owner, 2026-12-22: at 155% a sliver
 * of every parked line's capitals showed under its mask's lower edge before
 * it came up, 0.7–5.6 px, on every page). Read at rest, before the tween.
 */
export function clearOf(piece: Element, dir: 1 | -1 = 1, least: number = CLEAR): number {
  const el = piece as HTMLElement;
  const mask = el.parentElement;
  const z = drawnScale(el);
  const h = el.offsetHeight * z;
  const ink = h ? inkOf(el) : null;
  if (!mask || !ink) return dir * least;
  const cs = getComputedStyle(mask);
  const fs = parseFloat(cs.fontSize) || 16;
  const len = (v: string | undefined) => (!v ? 0 : (v.endsWith("em") ? parseFloat(v) * fs : parseFloat(v) || 0) * z);
  const inset = cs.clipPath.startsWith("inset(") ? cs.clipPath.slice(6, -1).split(/\s+/) : [];
  const [t, , b = t] = inset;
  const box = mask.getBoundingClientRect();
  const ty = new DOMMatrix(getComputedStyle(el).transform).m42 * z; // read at rest; taken off if not
  // Some air past the edge: WebKit rounds a face's own ascent, and a sliver of
  // a pixel or two was still over it at 16 px type.
  const air = 0.35 * fs * z;
  const need = dir > 0 ? box.bottom - len(b) - (ink.top - ty) + air : ink.bottom - ty - (box.top + len(t)) + air;
  return dir * Math.max(least, (need / h) * 100);
}
