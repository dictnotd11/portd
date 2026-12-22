"use client";

import gsap from "gsap";
import { clearOf, liftOf, maskUp } from "./maskup";
import { lineSplit } from "./lines";
import { tokens } from "./tokens";

const M = tokens.motion;

/**
 * Text that leaves by the house's disappear (STANDARDS › Text in and out),
 * scrubbed by the scroll instead of run by the clock (owner, 2026-12-22, the
 * Collect page's headline and first crumb: *chạy theo scroll progress*).
 *
 * Each piece goes up behind its own mask's top edge, cut the way it came in:
 * a block lifted whole (`lift`), copy line by line (`lines`). The pieces are
 * read in the order given, each over its own share of the stretch (`stagger`
 * into it after the one before) with `ease.leave` on that share, and a piece
 * all the way out is parked out of sight. `set(t)` with t from 0 (in place)
 * to 1 (all gone) can go back and forth: scrolling back brings them down the
 * same way. Reduced motion: hidden at once past 0, there at 0.
 *
 * The masks stay up while this lives, so it is built after the entrance has
 * taken its own scaffolding down.
 */
export type LeavePiece = { el: HTMLElement; kind: "lift" | "lines" };

export function scrubLeave(pieces: LeavePiece[], o: { stagger: number; still: boolean }) {
  const undo: (() => void)[] = [];
  const shifts: { el: HTMLElement; to: number }[] = [];
  for (const p of pieces) {
    if (o.still) {
      shifts.push({ el: p.el, to: 0 });
      continue;
    }
    if (p.kind === "lines") {
      const split = lineSplit([p.el]);
      undo.push(split.revert);
      split.lines.forEach((l) => shifts.push({ el: l, to: clearOf(l, -1) }));
    } else {
      // The top edge closes on the word's own ink (closeTop): left open, a
      // word on its way out showed over whatever sits just above it (the
      // phone's (collect) over Archived).
      const m = maskUp(p.el, M.mask.bleed, { closeTop: true });
      undo.push(m.done);
      shifts.push({ el: m.shift, to: -liftOf(m.shift) });
    }
  }
  const n = shifts.length;
  const span = Math.max(0.05, 1 - (n - 1) * o.stagger);
  const ease = gsap.parseEase(M.ease.leave);
  const at = shifts.map(() => NaN);

  const set = (t: number) => {
    shifts.forEach((s, i) => {
      const local = Math.min(1, Math.max(0, (t - i * o.stagger) / span));
      const k = o.still ? (t > 0 ? 1 : 0) : ease(local);
      if (k === at[i]) return;
      at[i] = k;
      if (!o.still) gsap.set(s.el, { yPercent: s.to * k });
      s.el.style.visibility = k >= 1 ? "hidden" : "";
    });
  };

  return {
    set,
    kill: () => {
      shifts.forEach((s) => {
        s.el.style.visibility = "";
        if (!o.still) gsap.set(s.el, { clearProps: "transform" });
      });
      undo.forEach((u) => u());
    },
  };
}
