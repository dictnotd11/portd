"use client";

import gsap from "gsap";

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
 */
export function maskUp(el: HTMLElement, bleed = 0): { shift: HTMLElement; done: Unmask } {
  // An inline element (a red button inside a plain span, as in Footer › Links)
  // cannot hold the block span: the block breaks the inline box into empty
  // fragments, the clip is cut from those, and the word showed as a sliver
  // of its first letter for the whole rise, then popped in when the mask came
  // down (owner, 2026-12-17). For the length of the mask it is an inline
  // block, whose box is the whole word.
  const wasInline = getComputedStyle(el).display === "inline";
  const priorDisplay = el.style.display;
  if (wasInline) el.style.display = "inline-block";
  const shift = document.createElement("span");
  shift.style.display = "block";
  shift.className = "revealShift";
  while (el.firstChild) shift.appendChild(el.firstChild);
  el.appendChild(shift);
  // Open at the top for ascenders and at the sides for the swash italic's
  // tail; closed at the bottom, which is the edge the line comes up behind.
  gsap.set(el, { clipPath: `inset(-45% -0.45em ${-bleed}em -0.45em)` });
  return {
    shift,
    done: () => {
      gsap.set(el, { clearProps: "clipPath" });
      gsap.set(shift, { clearProps: "transform" });
      while (shift.firstChild) el.insertBefore(shift.firstChild, shift);
      shift.remove();
      if (wasInline) el.style.display = priorDisplay;
    },
  };
}
