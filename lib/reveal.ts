"use client";

import gsap from "gsap";
import { maskUp } from "./maskup";
import { lineSplit } from "./lines";
import { SplitText } from "gsap/SplitText";
import { BEAT, DUR, EASE, STAGGER } from "./motion";

gsap.registerPlugin(SplitText);

/**
 * The house entrance.
 *
 * Display type arrives word by word from behind a mask; everything else
 * follows in order of how loud it is. The design is the resting state, so
 * every tween here is a `from` — nothing is left displaced once it finishes.
 */
export function intro(root: HTMLElement) {
  const splits: SplitText[] = [];
  const undoMasks: (() => void)[] = [];
  const tl = gsap.timeline({
    defaults: { ease: EASE.out },
    // The split is scaffolding. Taking it down afterwards puts the hero's own
    // markup back, so nothing is left wrapped in a mask that could clip the
    // tail of a swash once the entrance is over. The board below is not
    // waiting on any of it: the posters run from the moment the page opens.
    onComplete: () => {
      splits.forEach((sp) => sp.revert());
      undoMasks.forEach((u) => u());
    },
  });

  /** A reveal: cut the text up, mask each piece, bring it up from behind. */
  /** Type that is one box per line's worth: lifted behind its own edge. */
  const lift = (sel: string, time: number, stagger: number, duration: number) => {
    const els = [...root.querySelectorAll<HTMLElement>(sel)];
    if (!els.length) return;
    const masks = els.map((el) => maskUp(el));
    undoMasks.push(() => masks.forEach((m) => m.done()));
    tl.from(masks.map((m) => m.shift), { yPercent: 112, duration, stagger }, time);
  };

  /** Copy: one line at a time, each from behind its own edge. */
  const lines = (sel: string, time: number, stagger: number, duration: number) => {
    const els = [...root.querySelectorAll<HTMLElement>(sel)];
    if (!els.length) return;
    const { split, done } = lineSplit(els);
    splits.push(split);
    undoMasks.push(done);
    if (split.lines.length) tl.from(split.lines, { yPercent: 112, duration, stagger }, time);
  };

  const reveal = (
    sel: string,
    kind: "words",
    time: number,
    stagger: number,
    duration: number,
  ) => {
    const els = [...root.querySelectorAll<HTMLElement>(sel)];
    if (!els.length) return;
    const split = SplitText.create(els, {
      type: kind,
      mask: kind,
      wordsClass: "revealWord",
    });
    splits.push(split);
    const pieces = split.words;
    if (pieces.length) tl.from(pieces, { yPercent: 115, duration, stagger }, time);
  };

  reveal('[data-reveal="display"]', "words", 0, STAGGER.word, DUR.display);
  lift('[data-reveal="eyebrow"]', BEAT * 2.4, STAGGER.group, DUR.text);

  lines('[data-reveal="body"]', BEAT * 3.8, STAGGER.line, DUR.text);
  lift('[data-reveal="micro"]', BEAT * 4.1, 0.045, DUR.micro);
  lift(".tab", BEAT * 4.4, 0.07, DUR.micro);

  return () => {
    tl.kill();
    splits.forEach((s) => s.revert());
    undoMasks.forEach((u) => u());
  };
}
