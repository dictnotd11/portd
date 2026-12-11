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

export function maskUp(el: HTMLElement): { shift: HTMLElement; done: Unmask } {
  const shift = document.createElement("span");
  shift.style.display = "block";
  shift.className = "revealShift";
  while (el.firstChild) shift.appendChild(el.firstChild);
  el.appendChild(shift);
  // Open at the top for ascenders and at the sides for the swash italic's
  // tail; closed at the bottom, which is the edge the line comes up behind.
  gsap.set(el, { clipPath: "inset(-45% -0.45em 0% -0.45em)" });
  return {
    shift,
    done: () => {
      gsap.set(el, { clearProps: "clipPath" });
      gsap.set(shift, { clearProps: "transform" });
      while (shift.firstChild) el.insertBefore(shift.firstChild, shift);
      shift.remove();
    },
  };
}
