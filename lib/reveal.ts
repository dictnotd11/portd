"use client";

import gsap from "gsap";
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
  const tl = gsap.timeline({
    defaults: { ease: EASE.out },
    // The split is scaffolding. Taking it down afterwards puts the hero's own
    // markup back, so nothing is left wrapped in a mask that could clip the
    // tail of a swash once the entrance is over.
    onComplete: () => splits.forEach((sp) => sp.revert()),
  });

  /** A reveal: cut the text up, mask each piece, bring it up from behind. */
  const reveal = (
    sel: string,
    kind: "words" | "lines",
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
      linesClass: "revealWord",
    });
    splits.push(split);
    const pieces = kind === "words" ? split.words : split.lines;
    if (pieces.length) tl.from(pieces, { yPercent: 115, duration, stagger }, time);
  };

  const at = (sel: string, vars: gsap.TweenVars, time: number) => {
    const els = root.querySelectorAll<HTMLElement>(sel);
    if (els.length) tl.from(els, vars, time);
  };

  reveal('[data-reveal="display"]', "words", 0, STAGGER.word, DUR.display);
  reveal('[data-reveal="eyebrow"]', "lines", BEAT * 2.4, STAGGER.group, DUR.text);

  // The character is not type: she pops in, as a character should.
  at('[data-reveal="mascot"]', {
    autoAlpha: 0, scale: 0.68, transformOrigin: "50% 88%",
    duration: 0.9, ease: "back.out(1.6)",
  }, BEAT * 3.2);

  reveal('[data-reveal="body"]', "lines", BEAT * 3.8, STAGGER.line, DUR.text);
  reveal('[data-reveal="micro"]', "lines", BEAT * 4.1, 0.045, DUR.micro);
  reveal(".tab", "lines", BEAT * 4.4, 0.07, DUR.micro);

  // The board comes up only once the type has finished rising: the hero's
  // two motions take the stage one after the other, never together.
  at(".posters", {
    autoAlpha: 0, duration: 0.5, ease: EASE.glide,
  }, BEAT * 5);

  return () => {
    tl.kill();
    splits.forEach((s) => s.revert());
  };
}
