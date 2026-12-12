"use client";

import gsap from "gsap";
import { maskUp } from "./maskup";
import { typeset } from "./cue";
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
    // tail of a swash once the entrance is over. Raising the signal is the
    // last thing it does: the board is waiting on it.
    onComplete: () => {
      splits.forEach((sp) => sp.revert());
      undoMasks.forEach((u) => u());
      typeset();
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

  const at = (sel: string, vars: gsap.TweenVars, time: number) => {
    const els = root.querySelectorAll<HTMLElement>(sel);
    if (els.length) tl.from(els, vars, time);
  };

  reveal('[data-reveal="display"]', "words", 0, STAGGER.word, DUR.display);
  lift('[data-reveal="eyebrow"]', BEAT * 2.4, STAGGER.group, DUR.text);

  lift('[data-reveal="body"]', BEAT * 3.8, STAGGER.line, DUR.text);
  lift('[data-reveal="micro"]', BEAT * 4.1, 0.045, DUR.micro);
  lift(".tab", BEAT * 4.4, 0.07, DUR.micro);

  // The board comes up only once the type has finished rising: the hero's
  // two motions take the stage one after the other, never together. Asked of
  // the timeline rather than counted out by hand, so adding a word to the
  // hero moves it along with everything else.
  // Nothing is drawn on it until the deal, so the canvas coming up is not a
  // motion anybody sees — it used to be placed after the type and charged the
  // hero four tenths of a second of nothing for the privilege. It now ends
  // where the type ends, which leaves the timeline the same length it would
  // have been and the deal a quarter of a second behind the last word.
  at(".posters", {
    autoAlpha: 0, duration: 0.4, ease: EASE.glide,
  }, Math.max(0, tl.duration() - 0.4));

  return () => {
    tl.kill();
    splits.forEach((s) => s.revert());
    undoMasks.forEach((u) => u());
  };
}
