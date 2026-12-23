"use client";

import gsap from "gsap";
import { liftOf, maskUp } from "./maskup";
import { tokens } from "./tokens";
import { aimOf } from "./smoothScroll";

const M = tokens.motion;
const D = M.detail;

/**
 * A project's page: the headline makes room for the row under it (owner,
 * 2026-12-22; Figma 72:1293).
 *
 * The moment the reader scrolls, Works then Details go up behind their masks
 * (the house's disappear) and `detail.gap` (0.2 s) later the row under them
 * (DICT / NGAN NGUYEN, Go to, HOME, ARCHIVE, WORKS) glides up into their
 * place, piece after piece. It runs by the clock, not by the scroll, so it is
 * the same smooth move however hard the wheel is spun.
 *
 * Back only when the pictures are back where they start (the top of the
 * page): the row goes down, fast first (`detail.fall`), and, `detail.back` (0.1 s) after it starts, Works
 * and Details come down from behind their top edge (owner, 2026-12-23; before,
 * the whole run played backwards and the headline waited about 0.9 s).
 * With the smooth scroll on, "at the top" is the glide heading for 0 and
 * within `detail.home` of it, so the glide's slow last pixels add no wait.
 *
 * Each way is its own run from wherever every piece is, so turning round
 * half-way carries on from there. The masks are up only while it is away
 * from rest. A piece of the row moves by `--up` (0 to 1, .pdRise in
 * globals.css), in the board's own units, so a resize keeps it in place.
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
      gsap.set(m.shift, { clearProps: "transform,visibility" });
      m.done();
    });
    masks = [];
    row.forEach((el) => el.style.removeProperty("--up"));
  };

  const leave = () => {
    tl?.kill();
    if (!masks.length) masks = heads.map((el) => maskUp(el, M.mask.bleed, { closeTop: true }));
    const t = gsap.timeline();
    masks.forEach((m, i) => {
      t.to(m.shift, { yPercent: -liftOf(m.shift), duration: M.reel.rowLeave, ease: M.ease.leave }, i * M.reel.rowStagger);
      t.set(m.shift, { visibility: "hidden" });
    });
    t.to(row, { "--up": 1, duration: D.rise, ease: M.ease.inOut, stagger: D.riseStagger }, D.gap);
    tl = t;
    if (still) t.progress(1);
  };

  const come = () => {
    tl?.kill();
    if (still || !masks.length) return rest();
    const t = gsap.timeline({ onComplete: rest });
    t.to(row, { "--up": 0, duration: D.fall, ease: M.ease.out, stagger: D.riseStagger }, 0);
    masks.forEach((m, i) => {
      t.set(m.shift, { visibility: "visible" }, D.back);
      t.to(m.shift, { yPercent: 0, duration: M.duration.text, ease: M.ease.out }, D.back + i * M.reel.rowStagger);
    });
    tl = t;
  };

  const read = () => {
    const y = window.scrollY;
    // A little slack on both sides: a trackpad's tremble is not a scroll, and
    // a glide's last pixels are already home.
    const home = y <= 1 || (aimOf() <= 1 && y <= D.home);
    // Not away again while the glide is still on its way home.
    const want = away ? !home : y > D.wake && aimOf() > D.wake;
    if (want === away) return;
    away = want;
    if (away) leave();
    else come();
  };

  read();
  window.addEventListener("scroll", read, { passive: true });
  return () => {
    window.removeEventListener("scroll", read);
    rest();
  };
}
