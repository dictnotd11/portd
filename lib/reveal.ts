"use client";

import gsap from "gsap";
import { clearOf, liftOf, maskUp } from "./maskup";
import { lineSplit } from "./lines";
import { letterSplit } from "./letters";
import { keepPlace } from "./keepPlace";
import { SplitText } from "gsap/SplitText";
import { BEAT, DUR, EASE, STAGGER } from "./motion";
import { tokens } from "./tokens";
import { arrived, waiting } from "./arrival";

const M = tokens.motion;

gsap.registerPlugin(SplitText);

/**
 * The house entrance.
 *
 * Display type arrives word by word from behind a mask; everything else
 * follows in order of how loud it is. The design is the resting state, so
 * every tween here is a `from` — nothing is left displaced once it finishes.
 */
/**
 * `onHeadings` is called the moment the display type has finished rising,
 * `onDone` when the whole entrance has.
 */
/**
 * `when`, if given, holds the whole entrance behind its masks until it
 * resolves: the Collect page arms every project's type at once and plays
 * each one as its project comes into the window.
 */
/**
 * `cues`: when each kind of piece starts, seconds into the entrance, for a
 * page whose order or pace is its own (the Archive); the house cues for
 * whatever is not given. `line` is the time between two lines of copy,
 * `lineSpan` the most there may be between the first and the last.
 * `figureFade`: pictures fade in over this long instead of being uncovered.
 */
export type IntroCues = Partial<Record<"display" | "eyebrow" | "body" | "line" | "lineSpan" | "micro" | "tabs" | "figure" | "figureFade", number>>;
export function intro(
  board: HTMLElement,
  hooks: { onHeadings?: () => void; onDone?: () => void; when?: Promise<unknown>; cues?: IntroCues } = {},
) {
  // The intro is the hero's. The phone hands over its whole board, and its
  // footer has tabs of its own, which the footer's entrance lifts: picked up
  // here as well, they were masked twice and the second unmask had nothing
  // left to put back.
  const root =
    (board.matches("[data-section]") ? board : board.querySelector<HTMLElement>('[data-section="hero"]')) ?? board;
  const cues = hooks.cues ?? {};
  const splits: SplitText[] = [];
  const undoMasks: (() => void)[] = [];
  let down = false;
  const tl = gsap.timeline({
    defaults: { ease: EASE.out },
    // The split is scaffolding. Taking it down afterwards puts the hero's own
    // markup back, so nothing is left wrapped in a mask that could clip the
    // tail of a swash once the entrance is over. The board below is not
    // waiting on any of it: the posters run from the moment the page opens.
    onComplete: () => {
      splits.forEach((sp) => sp.revert());
      undoMasks.forEach((u) => u());
      hooks.onDone?.();
    },
  });

  /** A reveal: cut the text up, mask each piece, bring it up from behind. */
  /** Type that is one box per line's worth: lifted behind its own edge. */
  const lift = (sel: string, time: number, stagger: number, duration: number) => {
    // A line that is only a red button is lifted by the button: the line's box
    // is trimmed to the capitals, and WebKit paints nothing of a masked box
    // past its trim, so PREV. and NEXT rose with their lower half missing.
    const els = [...root.querySelectorAll<HTMLElement>(sel)].map((el) =>
      el.childNodes.length === 1 ? el.querySelector<HTMLElement>(":scope > .label") ?? el : el);
    if (!els.length) return;
    const masks = els.map((el) => maskUp(el, M.mask.bleed));
    undoMasks.push(() => masks.forEach((m) => m.done()));
    tl.from(masks.map((m) => m.shift), { yPercent: (_: number, el: Element) => liftOf(el), duration, stagger }, time);
  };

  /** Copy: one line at a time, each from behind its own edge. */
  const lines = (sel: string, time: number, stagger: number, duration: number) => {
    const els = [...root.querySelectorAll<HTMLElement>(sel)];
    if (!els.length) return;
    const split = lineSplit(els);
    undoMasks.push(split.revert);
    const n = split.lines.length;
    const each = n > 1 ? Math.min(stagger, (cues.lineSpan ?? Infinity) / (n - 1)) : 0;
    if (n) tl.from(split.lines, { yPercent: (_: number, el: Element) => clearOf(el), duration, stagger: each }, time);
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
    // Every word stays exactly where the line had it (lib/keepPlace.ts).
    const split = keepPlace(els, () => SplitText.create(els, {
      type: kind,
      mask: kind,
      wordsClass: "revealWord",
    }), ".revealWord-mask");
    splits.push(split);
    const pieces = split.words;
    if (pieces.length) tl.from(pieces, { yPercent: (_: number, el: Element) => clearOf(el), duration, stagger }, time);
  };

  reveal('[data-reveal="display"]:not([data-cut="letters"])', "words", cues.display ?? 0, STAGGER.word, DUR.display);
  // A title the owner asked for letter by letter (Archived, 2026-12-23).
  root.querySelectorAll<HTMLElement>('[data-reveal="display"][data-cut="letters"]').forEach((el) => {
    const split = letterSplit(el);
    undoMasks.push(split.revert);
    tl.from(split.letters, { yPercent: (_: number, l: Element) => clearOf(l), duration: DUR.display, stagger: STAGGER.word }, cues.display ?? 0);
  });
  if (hooks.onHeadings) tl.call(hooks.onHeadings, undefined, tl.duration());
  // After the preloader the hero's (dict) is already up: the preloader put
  // its own in the same place and leaves it there (data-handed).
  const handed = document.documentElement.classList.contains("preloading");
  lift(handed ? '[data-reveal="eyebrow"]:not([data-handed])' : '[data-reveal="eyebrow"]', cues.eyebrow ?? BEAT * M.heroCue.eyebrow, STAGGER.group, DUR.text);

  lines('[data-reveal="body"]', cues.body ?? BEAT * M.heroCue.body, cues.line ?? STAGGER.line, DUR.text);
  // A figure on the board (the /works portrait) is uncovered by an edge
  // travelling down it, as figures are elsewhere (lib/scroll.ts); it used to
  // stand there from the first frame (owner, 2026-12-21).
  // `data-fig="up"` grows instead from its bottom edge, box and picture
  // together, from no height to its own (a project page's PREV. / NEXT
  // thumbnails, owner 2026-12-24): nothing of the box shows before the picture.
  const all = [...root.querySelectorAll<HTMLElement>("[data-fig]:not([data-still])")];
  const at = cues.figure ?? BEAT * M.heroCue.figure;
  const fade = cues.figureFade;
  if (fade && all.length) {
    tl.from(all, { opacity: 0, duration: fade, ease: EASE.settle, stagger: STAGGER.group, clearProps: "opacity", immediateRender: true }, at);
    undoMasks.push(() => gsap.set(all, { clearProps: "opacity" }));
  } else for (const [figs, from] of [
    [all.filter((f) => f.dataset.fig !== "up"), "inset(0% 0% 100% 0%)"],
    [all.filter((f) => f.dataset.fig === "up"), "inset(100% 0% 0% 0%)"],
  ] as const) {
    if (!figs.length) continue;
    tl.from(figs, { clipPath: from, duration: M.duration.wipe, ease: M.ease.inOut, stagger: STAGGER.group, clearProps: "clipPath", immediateRender: true }, at);
    undoMasks.push(() => gsap.set(figs, { clearProps: "clipPath" }));
  }
  lift('[data-reveal="micro"]', cues.micro ?? BEAT * M.heroCue.micro, M.stagger.micro, DUR.micro);
  // The link inside each tab, not the tab: a tab is a flex box that centres
  // its link, and a mask moves the tab's contents into one block — which took
  // the link out of the centring and dropped it a few pixels for as long as
  // the lift lasted, then snapped it back.
  lift(".tab > :is(a, button)", cues.tabs ?? BEAT * M.heroCue.tabs, M.heroCue.tabStagger, DUR.micro);

  // Every piece of the hero's type is behind its mask now, so the hero may be
  // painted: until this it was kept off the first paint (app/layout.tsx).
  root.setAttribute("data-armed", "");

  // Opened by the page transition: everything is behind its mask now, under
  // the pink, and the entrance waits for the pink to come round (lib/arrival.ts).
  if (waiting() || hooks.when) {
    tl.pause();
    Promise.all([waiting() ? arrived() : null, hooks.when]).then(() => { if (!down) tl.play(); });
  }

  return () => {
    // Taken down while still waiting: the wait must not start it afterwards.
    down = true;
    tl.kill();
    splits.forEach((s) => s.revert());
    undoMasks.forEach((u) => u());
  };
}
