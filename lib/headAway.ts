"use client";

import gsap from "gsap";
import { liftOf, maskUp } from "./maskup";
import { tokens } from "./tokens";

const M = tokens.motion;
const D = M.detail;

/**
 * A project's page: the headline makes room for the row under it (owner,
 * 2026-12-22; Figma 72:1293).
 *
 * The moment the reader scrolls, Works then Details go up behind their masks
 * (the house's disappear) and, once they are on their way, the row under them
 * (DICT / NGAN NGUYEN, Go to, HOME, COLLECT, WORKS) glides up into their
 * place, piece after piece. It runs by the clock, not by the scroll, so it is
 * the same smooth move however hard the wheel is spun; and it runs back, the
 * row first and the headline after it, only when the pictures are back where
 * they start (the top of the page), not while the reader is on the way.
 *
 * One timeline played forwards and back, so turning round half-way carries on
 * from where every piece is. The masks are up only while it is away from
 * rest. A piece of the row moves by `--up` (0 to 1, .pdRise in globals.css),
 * in the board's own units, so a resize keeps it in place.
 *
 * Reduced motion: the same two states, without the run.
 */
export function headAway(heads: HTMLElement[], row: HTMLElement[], still: boolean) {
  let tl: gsap.core.Timeline | null = null;
  let masks: ReturnType<typeof maskUp>[] = [];
  let away = false;

  const rest = () => {
    tl?.kill();
    tl = null;
    masks.forEach((m) => {
      m.shift.style.visibility = "";
      m.done();
    });
    masks = [];
    row.forEach((el) => el.style.removeProperty("--up"));
  };

  const build = () => {
    masks = heads.map((el) => maskUp(el, M.mask.bleed, { closeTop: true }));
    const t = gsap.timeline({ paused: true, onReverseComplete: rest });
    masks.forEach((m, i) => {
      const at = i * M.reel.rowStagger;
      t.fromTo(m.shift, { yPercent: 0 }, { yPercent: -liftOf(m.shift), duration: M.reel.rowLeave, ease: M.ease.leave }, at);
      t.set(m.shift, { visibility: "hidden" }, at + M.reel.rowLeave);
    });
    t.fromTo(row, { "--up": 0 }, { "--up": 1, duration: D.rise, ease: M.ease.inOut, stagger: D.riseStagger }, M.reel.rowGap);
    return t;
  };

  const read = () => {
    const y = window.scrollY;
    // A little slack on both sides: a trackpad's tremble is not a scroll, and
    // a glide's last fraction of a pixel is already home.
    const want = away ? y > 1 : y > D.wake;
    if (want === away) return;
    away = want;
    if (away) {
      tl ??= build();
      if (still) tl.progress(1);
      else tl.play();
    } else if (still) rest();
    else tl?.reverse();
  };

  read();
  window.addEventListener("scroll", read, { passive: true });
  return () => {
    window.removeEventListener("scroll", read);
    rest();
  };
}
