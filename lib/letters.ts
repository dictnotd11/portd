"use client";

import { drawnScale } from "./drawnScale";
import { keepPlace } from "./keepPlace";
import { inkOf } from "./maskup";

/**
 * A line of display type, cut into letters, each behind a mask of its own:
 * only for the titles the owner asked for by name (Archived on the Archive,
 * 2026-12-23), marked `data-cut="letters"`. Everything else goes by words.
 *
 * A letter in a box of its own loses its kerning with the next, so each
 * letter's place is read off the page before the cut and its mask is set back
 * on it: taking the masks down moves nothing. The masks are the words' own
 * (.revealWord-mask), so they are cut and checked the same way.
 *
 * `closeTop` lays every mask's top edge on the line's own ink, for a title on
 * its way out under something that sits just above it (lib/scrubLeave.ts).
 */
export function letterSplit(el: HTMLElement, o: { closeTop?: boolean } = {}): { letters: HTMLElement[]; revert: () => void } {
  const letters: HTMLElement[] = [];
  const kept = document.createDocumentFragment();
  const text = el.textContent ?? "";
  const z = drawnScale(el);
  const ink = o.closeTop ? inkOf(el) : null;
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  const lefts: number[] = [];
  for (let n = walk.nextNode() as Text | null; n; n = walk.nextNode() as Text | null) {
    for (let i = 0; i < n.data.length; i++) {
      range.setStart(n, i);
      range.setEnd(n, i + 1);
      lefts.push(range.getBoundingClientRect().left);
    }
  }

  keepPlace([el], () => {
    while (el.firstChild) kept.appendChild(el.firstChild);
    // Read aloud as the word it is, not letter by letter.
    const word = document.createElement("span");
    word.className = "sr-only";
    word.textContent = text;
    el.appendChild(word);
    for (const ch of text.split("")) {
      const mask = document.createElement("span");
      mask.className = "revealWord-mask";
      mask.setAttribute("aria-hidden", "true");
      mask.style.cssText = "position: relative; display: inline-block; white-space: pre;";
      const letter = document.createElement("span");
      letter.className = "revealWord";
      letter.style.display = "inline-block";
      letter.textContent = ch;
      mask.appendChild(letter);
      el.appendChild(mask);
      letters.push(letter);
    }
    return null;
  });

  const masks = letters.map((l) => l.parentElement as HTMLElement);
  const off = letters.map((l, i) => {
    range.selectNodeContents(l);
    return (lefts[i] - range.getBoundingClientRect().left) / z;
  });
  masks.forEach((m, i) => { if (Math.abs(off[i]) > 0.05) m.style.left = `${off[i].toFixed(2)}px`; });
  if (ink) {
    masks.forEach((m) => {
      const up = Math.max(0, m.getBoundingClientRect().top - ink.top + 1) / z;
      const [, right, bottom, left] = getComputedStyle(m).clipPath.slice(6, -1).split(/\s+/);
      m.style.clipPath = `inset(${(-up).toFixed(1)}px ${right} ${bottom} ${left ?? right})`;
    });
  }

  let down = false;
  return {
    letters,
    revert: () => {
      if (down) return;
      down = true;
      el.replaceChildren(kept);
    },
  };
}
