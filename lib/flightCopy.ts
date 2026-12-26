"use client";

import gsap from "gsap";
import { clearOf, liftOf, maskUp } from "./maskup";
import { lineSplit } from "./lines";
import { CLEAR_LIFT, EASE } from "./motion";
import { fontsReady } from "./fonts";
import { arrived } from "./arrival";
import { tokens } from "./tokens";

const M = tokens.motion;
const C = M.flight.copy;

export type Cue = "intro" | "skills";

/**
 * Cues that have played on this page load, per board ("intro:flight"). Kept
 * for the life of the page, not the component: the board is wired again when
 * the window changes width, and a cue that has played does not play again
 * (owner, 2026-12-20: the copy runs once per load of the site and stays,
 * even when the reader scrolls back up over it). A reload starts over.
 */
const played = new Set<string>();

/**
 * ExtraPoster's copy (owner's annotation on Figma Section Extra, 56:450).
 *
 * Two groups on the held layer, each marked `data-cue`:
 *   intro   DICT / SKILL ACQUIRED and the sentence under it. It comes up as
 *           poster `motion.flight.copy.introAt` of the run comes in.
 *   skills  MOST FAVORITE PROJECTS and its numbered rows. It comes up once
 *           only `skillsLeft` posters are left on screen; from then on it
 *           runs by the clock, whether or not the reader keeps scrolling.
 *           The caption, then the rows `rowStagger` apart; in a row the
 *           number, the title, then the rule drawing out from the left to the
 *           row's width, `rowStep` apart (owner, 2026-12-24: one after the
 *           other, not all at once).
 *
 * The house move: captions and row words lifted whole from behind their own
 * edges, the sentence line by line, nothing fades. The groups are put behind
 * their masks once the fonts are in (the masks measure the type), and only
 * then painted (`data-cue-ready`, app/globals.css). The scroll that brings
 * the posters (lib/useFlight.ts) says when each cue is due with `reach`; a
 * cue due while the layer is off screen (a page reloaded below the section)
 * is simply shown at rest, so nothing plays where nobody sees it.
 */
export function flightCopy(stick: HTMLElement, board: string, reduced: boolean) {
  const groups: Record<Cue, HTMLElement | null> = {
    intro: stick.querySelector<HTMLElement>('[data-cue="intro"]'),
    skills: stick.querySelector<HTMLElement>('[data-cue="skills"]'),
  };
  const key = (c: Cue) => `${c}:${board}`;
  const undo: Record<Cue, (() => void)[]> = { intro: [], skills: [] };
  const tl: Partial<Record<Cue, gsap.core.Timeline>> = {};
  const due = new Set<Cue>();
  /** Cues that are wholly up: played to the end, or shown at rest. */
  const up = new Set<Cue>();
  let ready = false;
  let dead = false;

  const show = (g: HTMLElement | null) => g?.setAttribute("data-cue-ready", "");
  const settle = (c: Cue) => {
    undo[c].forEach((u) => u());
    undo[c] = [];
  };

  /** Put a group behind its masks, paused at the start of its run. */
  const arm = (c: Cue) => {
    const g = groups[c];
    if (!g) return;
    const t = gsap.timeline({ paused: true, defaults: { ease: EASE.out }, onComplete: () => { settle(c); up.add(c); } });
    if (c === "intro") {
      const caps = [...g.querySelectorAll<HTMLElement>(":scope > p:not([data-cue-body])")];
      const masks = caps.map((el) => maskUp(el, M.mask.bleed));
      undo.intro.push(() => masks.forEach((m) => m.done()));
      t.from(masks.map((m) => m.shift), { yPercent: (_: number, el: Element) => liftOf(el), duration: C.lift, stagger: M.stagger.micro * 2, immediateRender: true }, 0);
      const body = [...g.querySelectorAll<HTMLElement>("[data-cue-body]")];
      if (body.length) {
        const split = lineSplit(body);
        undo.intro.push(split.revert);
        // Parked further down than the house line (motion.mask.clear): at
        // 40 px and a 0.9 line height the capitals reach above the line's box,
        // and at 155% their tops showed under the mask's lower edge.
        if (split.lines.length) t.from(split.lines, { yPercent: (_: number, el: Element) => clearOf(el, 1, CLEAR_LIFT), duration: C.line, stagger: C.lineStagger, immediateRender: true }, C.lift * 0.35);
      }
    } else {
      const head = g.querySelector<HTMLElement>(":scope > p");
      if (head) {
        const m = maskUp(head, M.mask.bleed);
        undo.skills.push(m.done);
        t.from(m.shift, { yPercent: liftOf(m.shift), duration: C.lift, immediateRender: true }, 0);
      }
      [...g.querySelectorAll<HTMLElement>("[data-cue-row]")].forEach((row, i) => {
        const at = C.rowsAt + i * C.rowStagger;
        const words = [...row.querySelectorAll<HTMLElement>("p")];
        const masks = words.map((el) => maskUp(el, M.mask.bleed));
        undo.skills.push(() => masks.forEach((x) => x.done()));
        t.from(masks.map((x) => x.shift), { yPercent: (_: number, el: Element) => liftOf(el), duration: C.row, stagger: C.rowStep, immediateRender: true }, at);
        const rule = row.querySelector<HTMLElement>(".flightRule");
        if (rule) t.from(rule, { scaleX: 0, duration: C.rule, ease: EASE.out, immediateRender: true, clearProps: "transform" }, at + words.length * C.rowStep);
      });
    }
    tl[c] = t;
  };

  const play = (c: Cue) => {
    played.add(key(c));
    const t = tl[c];
    if (!t) return;
    arrived().then(() => { if (!dead) t.play(); });
  };
  const rest = (c: Cue) => {
    played.add(key(c));
    const t = tl[c];
    if (t) { t.progress(1).kill(); settle(c); }
    up.add(c);
  };

  if (reduced) {
    show(groups.intro);
    show(groups.skills);
    up.add("intro"); up.add("skills");
  } else {
    // Already played on this load (the board was wired again): at rest.
    (["intro", "skills"] as Cue[]).forEach((c) => { if (played.has(key(c))) { show(groups[c]); up.add(c); } });
    fontsReady().then(() => {
      if (dead) return;
      (["intro", "skills"] as Cue[]).forEach((c) => {
        if (played.has(key(c))) return;
        arm(c);
        show(groups[c]);
      });
      ready = true;
      // A cue that came due while the fonts were loading plays now.
      due.forEach((c) => play(c));
    });
  }

  return {
    /**
     * The scroll has reached cue `c`. `seen`: the held layer is on screen.
     * Each cue answers once per page load.
     */
    reach(c: Cue, seen: boolean) {
      if (reduced || played.has(key(c)) || due.has(c)) return;
      if (!ready) {
        if (seen) due.add(c);
        else { played.add(key(c)); show(groups[c]); up.add(c); }
        return;
      }
      if (seen) play(c); else rest(c);
    },
    /** Every group is wholly up (or has no part on this board). */
    finished() {
      return (["intro", "skills"] as Cue[]).every((c) => !groups[c] || up.has(c));
    },
    dispose() {
      dead = true;
      (["intro", "skills"] as Cue[]).forEach((c) => {
        const t = tl[c];
        // Taken down mid-way (a resize rewires the board): finish it in place.
        if (t) { if (played.has(key(c))) t.progress(1); t.kill(); }
        settle(c);
        // Not played yet: hidden again until the next wiring puts it behind its masks.
        if (!played.has(key(c))) groups[c]?.removeAttribute("data-cue-ready");
      });
    },
  };
}
