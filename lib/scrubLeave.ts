"use client";

import gsap from "gsap";
import { clearOf, liftOf, maskUp } from "./maskup";
import { lineSplit } from "./lines";
import { letterSplit } from "./letters";
import { tokens } from "./tokens";

const M = tokens.motion;

/**
 * Text that leaves by the house's disappear (STANDARDS › Text in and out),
 * scrubbed by the scroll instead of run by the clock (owner, 2026-12-22, the
 * Collect page's headline and first crumb: *chạy theo scroll progress*).
 *
 * Each piece goes up behind its own mask's top edge, cut the way it came in:
 * a block lifted whole (`lift`), copy line by line (`lines`), a title letter
 * by letter (`letters`, all of them within the one piece's share). The pieces are
 * read in the order given, each over its own share of the stretch (`stagger`
 * into it after the one before) with `ease.leave` on that share, and a piece
 * all the way out is parked out of sight. `set(t)` with t from 0 (in place)
 * to 1 (all gone) can go back and forth: scrolling back brings them down the
 * same way. Reduced motion: hidden at once past 0, there at 0.
 *
 * The masks stay up while this lives, so it is built after the entrance has
 * taken its own scaffolding down.
 */
export type LeavePiece = { el: HTMLElement; kind: "lift" | "lines" | "letters" };

export function scrubLeave(pieces: LeavePiece[], o: { stagger: number; still: boolean }) {
  const undo: (() => void)[] = [];
  // `n`: the piece's place in the order; `from` / `len`: the part of its share this shift moves over.
  const shifts: { el: HTMLElement; to: number; n: number; from: number; len: number }[] = [];
  let n = 0;
  const add = (el: HTMLElement, to: number) => shifts.push({ el, to, n: n++, from: 0, len: 1 });
  for (const p of pieces) {
    if (o.still) {
      add(p.el, 0);
      continue;
    }
    if (p.kind === "lines") {
      const split = lineSplit([p.el]);
      undo.push(split.revert);
      split.lines.forEach((l) => add(l, clearOf(l, -1)));
    } else if (p.kind === "letters") {
      const split = letterSplit(p.el, { closeTop: true });
      undo.push(split.revert);
      // One after the other over the first half of the share, each half of it long.
      const step = 0.5 / Math.max(1, split.letters.length - 1);
      const to = split.letters.map((l) => clearOf(l, -1));
      split.letters.forEach((l, i) => shifts.push({ el: l, to: to[i], n, from: i * step, len: 0.5 }));
      n += 1;
    } else {
      // The top edge closes on the word's own ink (closeTop): left open, a
      // word on its way out showed over whatever sits just above it (the
      // phone's (collect) over Archived).
      const m = maskUp(p.el, M.mask.bleed, { closeTop: true });
      undo.push(m.done);
      add(m.shift, -liftOf(m.shift));
    }
  }
  const span = Math.max(0.05, 1 - (n - 1) * o.stagger);
  const ease = gsap.parseEase(M.ease.leave);
  const at = shifts.map(() => NaN);

  const set = (t: number) => {
    shifts.forEach((s, i) => {
      const share = (t - s.n * o.stagger) / span;
      const local = Math.min(1, Math.max(0, (share - s.from) / s.len));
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
