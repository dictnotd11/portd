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
  const tl = gsap.timeline({ defaults: { ease: EASE.out } });

  const display = root.querySelectorAll<HTMLElement>('[data-reveal="display"]');
  if (display.length) {
    const split = SplitText.create(display, {
      type: "words",
      mask: "words",
      wordsClass: "revealWord",
      autoSplit: true,
    });
    splits.push(split);
    tl.from(split.words, {
      yPercent: 115,
      duration: DUR.display,
      stagger: STAGGER.word,
    }, 0);
  }

  const at = (sel: string, vars: gsap.TweenVars, time: number) => {
    const els = root.querySelectorAll<HTMLElement>(sel);
    if (els.length) tl.from(els, vars, time);
  };

  at('[data-reveal="eyebrow"]', {
    autoAlpha: 0, y: 20, duration: DUR.text, stagger: STAGGER.group,
  }, BEAT * 2.4);

  at('[data-reveal="mascot"]', {
    autoAlpha: 0, scale: 0.68, transformOrigin: "50% 88%",
    duration: 0.9, ease: "back.out(1.6)",
  }, BEAT * 3.2);

  at('[data-reveal="body"]', {
    autoAlpha: 0, y: 16, duration: DUR.text,
  }, BEAT * 3.8);

  at('[data-reveal="micro"]', {
    autoAlpha: 0, y: 12, duration: DUR.micro, stagger: 0.045,
  }, BEAT * 4.1);

  at(".tab", {
    autoAlpha: 0, y: 12, duration: DUR.micro, stagger: 0.07,
  }, BEAT * 4.4);

  at(".posters", {
    autoAlpha: 0, duration: 1.2, ease: EASE.glide,
  }, BEAT * 1.6);

  return () => {
    tl.kill();
    splits.forEach((s) => s.revert());
  };
}
