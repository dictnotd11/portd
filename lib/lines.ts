"use client";

import { SplitText } from "gsap/SplitText";

/**
 * A paragraph, cut into lines, each behind a mask of its own.
 *
 * The house move for a block of copy is one line at a time: the lines come up
 * from behind their own edges in reading order — the same move the display
 * type makes word by word, read at paragraph speed.
 *
 * The indent is the whole difficulty. A first-line indent is a property of
 * the block, and the split turns one block into a stack of them, each nested
 * two deep inside a mask: the browser then applies the paragraph's indent to
 * the mask and to the line as well as to the paragraph, which leaves a third
 * of the measure for the words and shatters the copy into two words a line.
 * It is not something a class on the pieces can fix either, because the
 * damage is done while the line breaks are being measured, before anything
 * is a line.
 *
 * So for as long as the split is up the indent is not an indent. It is a
 * piece of content: an empty box exactly as wide, sitting at the head of the
 * paragraph, with the indent itself turned off. The browser breaks the lines
 * at precisely the same words it broke them at before — the first line still
 * has that much less room, and now for a reason the split cannot lose — and
 * the box travels into the first line with the words it was pushing along.
 * Both are put back when the entrance takes its scaffolding down.
 */
export function lineSplit(els: HTMLElement[]): { split: SplitText; done: () => void } {
  const padded: { el: HTMLElement; was: string }[] = [];
  els.forEach((el) => {
    const indent = parseFloat(getComputedStyle(el).textIndent);
    if (!indent) return;
    padded.push({ el, was: el.style.textIndent });
    el.style.textIndent = "0";
    const pad = document.createElement("span");
    pad.setAttribute("data-linepad", "");
    pad.setAttribute("aria-hidden", "true");
    pad.style.cssText = `display:inline-block;width:${indent}px;height:0`;
    el.insertBefore(pad, el.firstChild);
  });

  const split = SplitText.create(els, {
    type: "lines",
    mask: "lines",
    linesClass: "revealLine",
  });

  return {
    split,
    // Run after the split has been reverted: the revert puts the paragraph's
    // own markup back, and the spacer was part of that markup when it was
    // taken, so it comes back with it.
    done: () => {
      padded.forEach(({ el, was }) => {
        el.querySelectorAll("[data-linepad]").forEach((n) => n.remove());
        el.style.textIndent = was;
      });
    },
  };
}
