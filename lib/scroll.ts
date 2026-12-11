"use client";

import gsap from "gsap";
import { maskUp } from "./maskup";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { BEAT, DUR, EASE, STAGGER } from "./motion";
import { PITCH, SMALL } from "@/components/sections/Works";
import { RAIL_PERIOD } from "@/components/sections/Lively";

gsap.registerPlugin(ScrollTrigger, SplitText, Draggable, InertiaPlugin);

/** Design pixels to CSS pixels: the board is laid out in rem. */
const unit = () =>
  (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;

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

/** How each card of the shuffle flies; the markup sizes them to match. */
const SHUFFLE = [
  { lift: -176, dip: 232, spin: -24, yaw: 38, mid: -260, near: 340 },
  { lift: 96, dip: -118, spin: 17, yaw: -30, mid: 310, near: 180 },
  { lift: -42, dip: 300, spin: -9, yaw: 25, mid: -60, near: 430 },
  { lift: 214, dip: -64, spin: 29, yaw: -41, mid: 440, near: 120 },
  { lift: -232, dip: 150, spin: -16, yaw: 18, mid: -380, near: 300 },
  { lift: 44, dip: -196, spin: 23, yaw: -22, mid: 180, near: 240 },
  { lift: -110, dip: 268, spin: -31, yaw: 44, mid: -160, near: 390 },
  { lift: 168, dip: -30, spin: 11, yaw: -16, mid: 380, near: 150 },
  { lift: -68, dip: 196, spin: -20, yaw: 33, mid: 40, near: 280 },
] as const;

type Kill = () => void;

function entrance(section: HTMLElement, kills: Kill[]) {
  const splits: SplitText[] = [];
  const undoMasks: (() => void)[] = [];
  const tl = gsap.timeline({
    defaults: { ease: EASE.out },
    scrollTrigger: { trigger: section, start: ENTER, once: true },
    // The split is scaffolding for the entrance, not part of the page. Taking
    // it down afterwards puts the original markup back, so what the reader is
    // left looking at is the frame's own text with nothing wrapped round it.
    onComplete: () => { splits.forEach((sp) => sp.revert()); undoMasks.forEach((u) => u()); },
  });

  /**
   * Everything the reel owns is the reel's business, and the rail's repeat
   * copies are not read by anyone, so the entrance leaves both alone.
   */
  const pick = (sel: string) =>
    [...section.querySelectorAll<HTMLElement>(sel)].filter(
      (el) => !el.closest("[data-rowitem]") && !el.closest('[data-cardslot][aria-hidden="true"]'),
    );

  /**
   * One reveal, for type: cut the text into pieces, give each piece a mask,
   * and bring it up from behind the edge. Nothing fades - a line arrives by
   * being uncovered, which is the house move for this page.
   */
  /** Type that is one box per line's worth: lifted behind its own edge. */
  const lift = (sel: string, time: number, stagger: number, duration: number) => {
    const els = pick(sel);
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
    const els = pick(sel);
    if (!els.length) return;
    const split = SplitText.create(els, {
      type: kind,
      mask: kind,
      wordsClass: "revealWord",
    });
    splits.push(split);
    const pieces = split.words;
    if (pieces.length) tl.from(pieces, { yPercent: 112, duration, stagger }, time);
  };

  reveal(".d140, .d160", "words", 0, STAGGER.word, DUR.display);
  reveal(".d60", "words", BEAT * 1.6, STAGGER.word, DUR.text);

  // Figures are uncovered the same way, by an edge travelling across them
  // rather than by a fade. The wipe goes on whatever sits inside the figure,
  // so a figure that already carries a clip of its own keeps it.
  const figs = pick("[data-fig]")
    .map((f) => f.firstElementChild as HTMLElement | null)
    .filter((el): el is HTMLElement => !!el);
  if (figs.length) {
    tl.from(figs, {
      clipPath: "inset(0% 0% 100% 0%)",
      duration: 0.95,
      ease: "power3.inOut",
      stagger: STAGGER.group,
      clearProps: "clipPath",
    }, BEAT * 2);
  }

  lift(".h40", BEAT * 2.6, STAGGER.line, DUR.text);
  lift(".b20, .b16", BEAT * 3, STAGGER.line, DUR.text);
  lift(".cap12, .up12, .label", BEAT * 3.4, 0.045, DUR.micro);

  kills.push(() => {
    tl.scrollTrigger?.kill();
    tl.kill();
    splits.forEach((sp) => sp.revert());
    undoMasks.forEach((u) => u());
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

/**
 * The note cards.
 *
 * The annotation asks for them to come out of the bottom right corner,
 * pushing one another up the diagonal they already sit on, and then to be
 * draggable along that same diagonal while keeping the order they stack in.
 *
 * They all ride one rail, so dragging moves the row as a piece and nothing
 * can slide out of its place in the queue. The rail is dragged on x alone and
 * its y follows the slope between the first card and the last, which is what
 * keeps the motion on the diagonal rather than wandering off it.
 */
function cardRail(section: HTMLElement, kills: Kill[]) {
  const rail = section.querySelector<HTMLElement>("[data-cardrail]");
  if (!rail) return;
  const slots = [...rail.querySelectorAll<HTMLElement>("[data-cardslot]")];
  if (!slots.length) return;

  const u = unit();
  // Two laps of the rail are on the board, so the chain repeats every two
  // periods. Wrapping over that span puts every seam off the board.
  const span = { x: RAIL_PERIOD.x * 2 * u, y: RAIL_PERIOD.y * 2 * u };
  const base = slots.map((el) => ({ x: el.offsetLeft, y: el.offsetTop }));
  // The window the chain is wrapped into, centred on the board.
  const lo = section.offsetWidth / 2 - span.x / 2;

  // The chain slides along its own diagonal, so y follows x; a lap adds a
  // whole period of both, which lands the card back on the same line.
  const slope = RAIL_PERIOD.y / RAIL_PERIOD.x;

  /** Put one slot where the given rail offset says. */
  const put = (el: HTMLElement, i: number, drag: number, lean: number) => {
    const laps = Math.floor((lo - (base[i].x + drag)) / span.x) + 1;
    gsap.set(el, {
      x: drag + laps * span.x,
      y: drag * slope + laps * span.y,
      rotation: lean,
    });
  };

  /**
   * The rail has give.
   *
   * A row of cards on a table does not move as one block: the one under your
   * hand goes first and the rest take up the slack, and while they are taking
   * it up they lean into the pull. So each slot chases the rail's position on
   * its own short time constant rather than being set to it, and leans by how
   * far behind it is. Standing still the lag is nothing and the lean is
   * nothing, which is the frame again.
   */
  const CATCH = { base: 0.07, spread: 0.04, lean: 0.02, maxLean: 2.4 };
  const lag = slots.map((_, i) => CATCH.base + ((i % 4) / 3) * CATCH.spread);
  const cur = slots.map(() => 0);
  let target = 0;
  let resting = true;

  const settle = (dtMs: number) => {
    const dt = Math.min(0.05, dtMs / 1000);
    let moving = false;
    slots.forEach((el, i) => {
      const behind = target - cur[i];
      if (Math.abs(behind) > 0.01) {
        cur[i] += behind * (1 - Math.exp(-dt / lag[i]));
        moving = true;
      } else if (cur[i] !== target) {
        cur[i] = target;
        moving = true;
      }
      put(el, i, cur[i], gsap.utils.clamp(-CATCH.maxLean, CATCH.maxLean, (target - cur[i]) * CATCH.lean));
    });
    resting = !moving;
  };

  const place = (drag: number) => { target = drag; resting = false; };
  const tick = (_t: number, dt: number) => { if (!resting) settle(dt); };
  gsap.ticker.add(tick);
  kills.push(() => gsap.ticker.remove(tick));

  // --- the throw in ---------------------------------------------------------
  // Cards, not slots: the slot owns the rail's position, the card owns its
  // lean and its entrance, so the two never write the same transform.
  const tl = gsap.timeline({
    scrollTrigger: { trigger: section, start: ENTER, once: true },
  });
  const originX = (section.offsetWidth / u) * 0.72;
  const originY = section.offsetHeight / u;
  const sb = section.getBoundingClientRect();
  slots.forEach((slot, i) => {
    const card = slot.firstElementChild as HTMLElement | null;
    if (!card) return;
    const b = card.getBoundingClientRect();
    tl.from(
      card,
      {
        x: sb.left + originX * u - b.left,
        y: sb.top + originY * u - b.top,
        rotation: "+=6",
        autoAlpha: 0,
        duration: 1.15,
        ease: "power3.out",
      },
      (i % 4) * 0.13,
    );
  });

  // --- the drag -------------------------------------------------------------
  // Draggable drives a proxy rather than the rail: what moves is each slot's
  // own offset, wrapped, so the chain has no end to run into.
  const proxy = document.createElement("div");
  slots.forEach((el, i) => put(el, i, 0, 0));
  const drag = Draggable.create(proxy, {
    trigger: rail,
    type: "x",
    cursor: "grab",
    activeCursor: "grabbing",
    allowNativeTouchScrolling: true,
    // Paper on a table: a little weight under the hand, and when it is let go
    // it keeps going and rubs to a stop rather than halting with the pointer.
    inertia: true,
    dragResistance: 0.09,
    throwResistance: 900,
    minDuration: 0.5,
    maxDuration: 2.6,
    onDrag(this: Draggable) { place(this.x); },
    onThrowUpdate(this: Draggable) { place(this.x); },
  })[0];

  kills.push(() => {
    tl.scrollTrigger?.kill();
    tl.kill();
    drag?.kill();
    gsap.set(slots, { clearProps: "transform" });
  });
}

/**
 * The works reel.
 *
 * Two things, kept on two elements so they never write the same transform.
 *
 * The flight is on the wrapper: the projects arrive from the left, low and
 * behind the headline, then lift over it and settle — the same long, even
 * glide the hero's posters have, because that is the physics the rest of the
 * page has taught the reader to expect. The spread is each slot sliding out
 * from under the middle one to the pitch the design draws.
 *
 * The carousel is on the reel itself: scrolling walks the line of projects
 * past the middle slot, the slot in the middle grows to the size the design
 * gives it, and the row of detail under the headline is whichever project is
 * standing there.
 */
function reel(section: HTMLElement, kills: Kill[]) {
  const fly = section.querySelector<HTMLElement>("[data-reelfly]");
  const strip = section.querySelector<HTMLElement>("[data-reel]");
  if (!fly || !strip) return;
  const slots = [...strip.querySelectorAll<HTMLElement>("[data-slot]")];
  const rowItems = [...section.querySelectorAll<HTMLElement>("[data-rowitem]")];
  const n = rowItems.length;
  if (!n || !slots.length) return;
  /** A slot's place in the reel: the wrap-around copies sit at -1 and n. */
  const idx = (el: HTMLElement) => Number(el.dataset.slot);
  const u = unit();

  // --- where the scroll puts the reel -----------------------------------
  // The section runs two motions and they take the stage one after the other:
  // the shuffle and the flight are the entrance, and only when those have
  // finished does the scroll start moving the reel. Until then the reel holds
  // the first project, however far the page has been scrolled.
  const gate = { open: 0 };
  const place = { at: 0 };
  const where = () => place.at * gate.open;
  const render = () => {
    const u = unit();
    const at = where();
    gsap.set(strip, { x: -at * PITCH * u });
    slots.forEach((el) => {
      const d = Math.min(1, Math.abs(idx(el) - at));
      gsap.set(el, { scale: 1 - (1 - SMALL) * d });
    });
  };

  // The row under the headline is a mask reveal driven straight off the reel:
  // each line sits one band-height away per project, clamped, so the one
  // belonging to the middle slot stands in the band and its neighbours are
  // just behind the edges. No state, so it can never fall out of step.
  // The markup parks the waiting rows with translateY(100%) so the page is
  // right without script; GSAP would keep that percentage and stack its own
  // offset on top of it, so it is cleared before the reveal takes over.
  gsap.set(rowItems, { clearProps: "transform" });
  const rollRows = (at: number) => {
    rowItems.forEach((el, i) => {
      gsap.set(el, { yPercent: gsap.utils.clamp(-100, 100, (i - at) * 100) });
    });
  };
  // The reel's position is continuous, the line underneath is not: it settles
  // on whichever project is nearest the middle and rolls there, so the reader
  // never has two half lines in the band at rest.
  const row = { k: 0 };
  const rollTo = gsap.quickTo(row, "k", {
    duration: 0.42,
    ease: "power3.out",
    onUpdate: () => rollRows(row.k),
  });

  const carousel = gsap.to(place, {
    at: n - 1,
    ease: "none",
    scrollTrigger: {
      // The range is the stretch of scroll over which the reel is actually on
      // screen: it starts once the flight has landed and ends before the band
      // leaves at the top, so every project is seen in the middle slot.
      trigger: section,
      start: "top 36%",
      end: "bottom 72%",
      scrub: 0.6,
    },
    // Both of these read the eased value rather than the raw scroll, so the
    // row under the headline changes on the frame the reel actually arrives,
    // not the frame the scrollbar did.
    onUpdate: () => {
      render();
      rollTo(Math.round(where()));
    },
  });
  render();
  rollRows(0);

  // --- the shuffle ----------------------------------------------------------
  // The crowd of thumbnails the storyboard draws, crossing the frame once
  // before the reel settles. Each card comes in from the left well behind the
  // plane of the page, swells as it passes close, and leaves low to the right.
  // They start behind the type and cross in front of it on the way through,
  // which is the order the brief asks for.
  const dealer = section.querySelector<HTMLElement>("[data-dealer]");
  const hand = dealer ? [...dealer.querySelectorAll<HTMLElement>("[data-deal]")] : [];
  const deal = gsap.timeline({
    scrollTrigger: { trigger: section, start: "top 50%", once: true },
    onComplete: () => {
      if (dealer) gsap.set(dealer, { display: "none" });
      // The entrance is over. The scroll takes the reel over on a short
      // glide rather than a cut, in case the page is already well past the
      // first project by the time the crowd has gone.
      gsap.to(gate, {
        open: 1,
        duration: 0.7,
        ease: "power2.inOut",
        onUpdate: () => { render(); rollTo(Math.round(where())); },
      });
    },
  });
  if (dealer && hand.length) {
    deal.set(dealer, { zIndex: 0 }, 0).set(dealer, { zIndex: "" }, 0.34);
    hand.forEach((card, i) => {
      const a = SHUFFLE[i % SHUFFLE.length];
      const at = i * 0.085;
      deal
        .fromTo(card,
          { x: -980 * u, y: a.lift * u, z: -620 * u, rotateZ: a.spin, rotateY: a.yaw, autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.14, ease: "none" }, at)
        .to(card,
          { x: a.mid * u, y: a.lift * 0.2 * u, z: a.near * u, rotateZ: a.spin * 0.3, rotateY: a.yaw * -0.25,
            duration: 0.52, ease: "sine.inOut" }, at)
        .to(card,
          { x: 1500 * u, y: a.dip * u, z: -420 * u, rotateZ: a.spin * -1.4, rotateY: a.yaw * -1.2,
            autoAlpha: 0, duration: 0.58, ease: "sine.in" }, at + 0.52);
    });
    kills.push(() => {
      gsap.set(dealer, { clearProps: "display,zIndex" });
      gsap.set(hand, { clearProps: "transform,opacity,visibility" });
    });
  }

  // --- the flight in ------------------------------------------------------
  // On the same timeline as the shuffle, a beat behind it: the crowd is
  // crossing while the reel lifts, and the reel is in place by the time the
  // crowd has gone.
  const tl = deal;
  tl.from(fly, { x: -620 * u, y: 150 * u, duration: 1.5, ease: "power3.out" }, 0.3)
    // Over the headline for the lift, then back behind it, which is where the
    // design leaves it: the big type reads in front of the middle project.
    // Under the type on the way in, over it from the lift onwards, which is
    // where it stays: pictures sit above the type everywhere on this board.
    .set(fly, { zIndex: 0 }, 0.3)
    .set(fly, { zIndex: "" }, 0.72)
    // Stacked on the middle slot to begin with, then dealt outwards: the
    // "trai ra" of the brief.
    .from(slots, {
      x: (_i: number, el: HTMLElement) => -idx(el) * PITCH * u,
      duration: 1.25,
      ease: "power3.out",
      stagger: 0.07,
    }, 0.72)
    .from(fly, { autoAlpha: 0, duration: 0.5, ease: "none" }, 0.3);

  kills.push(() => {
    carousel.scrollTrigger?.kill();
    carousel.kill();
    tl.scrollTrigger?.kill();
    tl.kill();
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

/**
 * Wire the whole board. The hero is left alone: it plays on load, not on
 * scroll, and it already has its own entrance.
 */
/**
 * The photograph tilts towards the pointer.
 *
 * Measured off the Framer site the brief points at: a plane under an 850px
 * perspective, turning about four degrees across and six and a half degrees up
 * and down as the pointer crosses it, and receding a little as it goes — the
 * card leans into whichever corner the hand is in, then springs flat when the
 * hand leaves. Nothing moves at rest, so the frame is still the frame.
 */
const TILT = { perspective: 850, degX: 6.4, degY: 4, sink: 19, ease: 0.55, swell: 0.055 };

function photoTilt(section: HTMLElement, kills: Kill[]) {
  const plane = section.querySelector<HTMLElement>("[data-tilt]");
  if (!plane) return;

  gsap.set(plane, { transformPerspective: TILT.perspective, transformStyle: "preserve-3d" });
  const to = (p: string) => gsap.quickTo(plane, p, { duration: TILT.ease, ease: "power3.out" });
  const rx = to("rotationX");
  const ry = to("rotationY");
  const rz = to("z");
  // The frame clips the picture to its own outline, so a plane that leans away
  // would show a sliver of page at the edge. It swells just enough to cover
  // the lean, and only while it is leaning.
  const sc = to("scale");

  const aim = (e: PointerEvent) => {
    const b = plane.getBoundingClientRect();
    const nx = clamp((e.clientX - (b.left + b.width / 2)) / (b.width / 2));
    const ny = clamp((e.clientY - (b.top + b.height / 2)) / (b.height / 2));
    rx(-TILT.degX * ny);
    ry(TILT.degY * nx);
    const r = Math.min(1.4, Math.hypot(nx, ny));
    rz(-TILT.sink * r);
    sc(1 + TILT.swell * Math.min(1, r));
  };
  const rest = () => { rx(0); ry(0); rz(0); sc(1); };
  const clamp = (v: number) => Math.max(-1.4, Math.min(1.4, v));

  section.addEventListener("pointermove", aim);
  section.addEventListener("pointerleave", rest);
  kills.push(() => {
    section.removeEventListener("pointermove", aim);
    section.removeEventListener("pointerleave", rest);
    gsap.set(plane, { clearProps: "transform,transformPerspective,transformStyle" });
  });
}

export function wireBoard(root: HTMLElement): Kill {
  const kills: Kill[] = [];

  root.querySelectorAll<HTMLElement>("[data-section]").forEach((section) => {
    if (section.dataset.section !== "hero") {
      entrance(section, kills);
      cardRail(section, kills);
      reel(section, kills);
      echo(section, kills);
      photoTilt(section, kills);
    }
    depth(section, kills);
  });

  ScrollTrigger.refresh();

  return () => {
    kills.forEach((k) => k());
  };
}
