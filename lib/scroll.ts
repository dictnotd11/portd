"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { BEAT, DUR, EASE, STAGGER } from "./motion";

gsap.registerPlugin(ScrollTrigger, SplitText);

/**
 * The scroll score.
 *
 * The page is one tall board, so there are no page transitions to build —
 * what there is instead is a rhythm, and the brief for it was loud, quiet,
 * loud. Every section arrives the same way, in the house voice set by the
 * hero: display type rises word by word from behind a mask, then the quieter
 * type follows in order of how loud it is. That is the constant.
 *
 * On top of it each section gets one idea of its own, and they alternate in
 * weight so the page breathes:
 *
 *   hero      loud   posters in flight, the mascot, the entrance on load
 *   about     quiet  three objects drifting at three depths
 *   services  calm   the faded second title arriving a beat after the first
 *   works     loud   the project band running against the scroll
 *   lively    loud   four cards thrown in from the edges they lean towards
 *   contact   quiet  the card settling, then the goodbye
 *
 * Everything here is a `from`: the design is the resting state, and at the
 * end of every tween the page is exactly as drawn. Nothing is left displaced.
 */

/** Where a section's entrance fires: its top at this much of the viewport. */
const ENTER = "top 82%";

type Kill = () => void;

function entrance(section: HTMLElement, kills: Kill[]) {
  const splits: SplitText[] = [];
  const tl = gsap.timeline({
    defaults: { ease: EASE.out },
    scrollTrigger: { trigger: section, start: ENTER, once: true },
  });

  const display = [...section.querySelectorAll<HTMLElement>(".d140, .d160")].filter(
    (el) => !el.closest("[data-row]"),
  );
  if (display.length) {
    const split = SplitText.create(display, {
      type: "words",
      mask: "words",
      wordsClass: "revealWord",
      autoSplit: true,
    });
    splits.push(split);
    tl.from(split.words, { yPercent: 115, duration: DUR.display, stagger: STAGGER.word }, 0);
  }

  // Anything inside a row is left to the row's own stagger, or it would be
  // animated twice and arrive out of step with the row it belongs to.
  const at = (sel: string, vars: gsap.TweenVars, time: number) => {
    const els = [...section.querySelectorAll<HTMLElement>(sel)].filter(
      (el) => !el.closest("[data-row]"),
    );
    if (els.length) tl.from(els, vars, time);
  };

  at(".d60", { autoAlpha: 0, y: 24, duration: DUR.text, stagger: STAGGER.group }, BEAT * 1.6);
  at("[data-fig]", {
    autoAlpha: 0, scale: 0.9, transformOrigin: "50% 70%",
    duration: 0.9, ease: "back.out(1.4)", stagger: STAGGER.group,
  }, BEAT * 2);
  at(".h40", { autoAlpha: 0, y: 18, duration: DUR.text, stagger: STAGGER.line }, BEAT * 2.6);
  at(".b20, .b16", { autoAlpha: 0, y: 16, duration: DUR.text, stagger: STAGGER.group }, BEAT * 3);
  at(".cap12, .up12, .label", { autoAlpha: 0, y: 12, duration: DUR.micro, stagger: 0.045 }, BEAT * 3.4);

  kills.push(() => {
    tl.scrollTrigger?.kill();
    tl.kill();
    splits.forEach((s) => s.revert());
  });
}

/**
 * Depth.
 *
 * Elements marked with data-depth drift against the scroll, so the board
 * reads as layers rather than one flat sheet. The travel is centred: at the
 * moment the section sits in the middle of the viewport every element is
 * exactly where the design puts it.
 */
function depth(section: HTMLElement, kills: Kill[]) {
  section.querySelectorAll<HTMLElement>("[data-depth]").forEach((el) => {
    const d = Number(el.dataset.depth);
    if (!d) return;
    const travel = section.offsetHeight * d;
    const tw = gsap.fromTo(
      el,
      { y: travel },
      {
        y: -travel,
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      },
    );
    kills.push(() => {
      tw.scrollTrigger?.kill();
      tw.kill();
    });
  });
}

/** A horizontal run, for a band of images that is wider than the board. */
function band(section: HTMLElement, kills: Kill[]) {
  section.querySelectorAll<HTMLElement>("[data-band]").forEach((el) => {
    const d = Number(el.dataset.band);
    if (!d) return;
    const tw = gsap.fromTo(
      el,
      { x: d / 2 },
      {
        x: -d / 2,
        ease: "none",
        scrollTrigger: { trigger: section, start: "top bottom", end: "bottom top", scrub: 0.6 },
      },
    );
    kills.push(() => {
      tw.scrollTrigger?.kill();
      tw.kill();
    });
  });
}

/**
 * The note cards, thrown in.
 *
 * Each card leans one way in the design, so each one is thrown from the side
 * it leans towards and over-rotates a little on the way, the way a card
 * tossed onto a table does. They land on the exact angle Figma drew.
 */
function cards(section: HTMLElement, kills: Kill[]) {
  const all = section.querySelectorAll<HTMLElement>("[data-card]");
  if (!all.length) return;
  const tl = gsap.timeline({
    scrollTrigger: { trigger: section, start: ENTER, once: true },
  });
  all.forEach((el, i) => {
    const from = el.dataset.from === "right" ? 1 : -1;
    tl.from(
      el,
      {
        x: from * 180,
        y: 60,
        rotation: `-=${from * 9}`,
        autoAlpha: 0,
        duration: 1.05,
        ease: "power3.out",
      },
      i * 0.11,
    );
  });
  kills.push(() => {
    tl.scrollTrigger?.kill();
    tl.kill();
  });
}

/** A card lifts a little when the pointer is on it. */
function cardHover(section: HTMLElement, kills: Kill[]) {
  section.querySelectorAll<HTMLElement>("[data-card]").forEach((el) => {
    const enter = () => gsap.to(el, { y: "-=10", duration: DUR.react, ease: EASE.settle, overwrite: "auto" });
    const leave = () => gsap.to(el, { y: "+=10", duration: DUR.react, ease: EASE.settle, overwrite: "auto" });
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointerleave", leave);
    kills.push(() => {
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointerleave", leave);
    });
  });
}

/** The second, faded title in Services arrives a beat behind the first. */
function echo(section: HTMLElement, kills: Kill[]) {
  const el = section.querySelector<HTMLElement>("[data-echo]");
  if (!el) return;
  const tw = gsap.from(el, {
    x: 90,
    autoAlpha: 0,
    duration: 1,
    ease: EASE.out,
    delay: 0.35,
    scrollTrigger: { trigger: section, start: ENTER, once: true },
  });
  kills.push(() => {
    tw.scrollTrigger?.kill();
    tw.kill();
  });
}

/** The rows of the works list come up one after another. */
function rows(section: HTMLElement, kills: Kill[]) {
  const all = section.querySelectorAll<HTMLElement>("[data-row]");
  if (!all.length) return;
  const tw = gsap.from(all, {
    y: 36,
    autoAlpha: 0,
    duration: DUR.text,
    ease: EASE.out,
    stagger: STAGGER.line,
    scrollTrigger: { trigger: all[0], start: "top 88%", once: true },
  });
  kills.push(() => {
    tw.scrollTrigger?.kill();
    tw.kill();
  });
}

/**
 * Wire the whole board. The hero is left alone: it plays on load, not on
 * scroll, and it already has its own entrance.
 */
export function wireBoard(root: HTMLElement): Kill {
  const kills: Kill[] = [];

  root.querySelectorAll<HTMLElement>("[data-section]").forEach((section) => {
    if (section.dataset.section !== "hero") {
      entrance(section, kills);
      cards(section, kills);
      echo(section, kills);
      rows(section, kills);
    }
    depth(section, kills);
    band(section, kills);
    cardHover(section, kills);
  });

  ScrollTrigger.refresh();

  return () => {
    kills.forEach((k) => k());
  };
}
