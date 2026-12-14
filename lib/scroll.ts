"use client";

import gsap from "gsap";
import { maskUp, type Unmask } from "./maskup";
import { lineSplit } from "./lines";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { BEAT, CLEAR, CLEAR_LIFT, DUR, EASE, STAGGER } from "./motion";
import {
  type ReelGeo,
  type TrackGeo,
  arrival as arrivalOf,
  pitchesOut as pitchesOutOf,
  readGeo,
  reelRun,
  run as runOf,
  shotHeight as shotHeightOf,
  shotShut as shotShutOf,
  shotZoom as shotZoomOf,
  travel as travelOf,
  setOff,
} from "./track";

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

type Kill = () => void;

function entrance(section: HTMLElement, kills: Kill[]): { start: () => void; finish: () => void } {
  const splits: SplitText[] = [];
  const undoMasks: (() => void)[] = [];
  // The split is scaffolding for the entrance, not part of the page. Taking
  // it down afterwards puts the original markup back, so what the reader is
  // left looking at is the frame's own text with nothing wrapped round it.
  // Something else may need it down early — Services masks the same type a
  // second time on its way out — so it is a named step that runs once.
  let settled = false;
  const settle = () => {
    if (settled) return;
    settled = true;
    splits.forEach((sp) => sp.revert());
    undoMasks.forEach((u) => u());
  };
  const tl = gsap.timeline({
    defaults: { ease: EASE.out },
    paused: true,
    onComplete: settle,
  });

  /**
   * Everything the reel owns is the reel's business, and the rail's repeat
   * copies are not read by anyone, so the entrance leaves both alone.
   */
  /**
   * A card is one object: it arrives whole, and the words on it ride with it.
   * Lifting the type inside a card that is itself being thrown in or wiped
   * open is two entrances on one thing — the card lands and then its words
   * start moving about on it — so nothing inside a card is picked here.
   */
  const inCard = (el: HTMLElement) => !!el.parentElement?.closest(".card, [data-card], .mnote");
  const pick = (sel: string) =>
    [...section.querySelectorAll<HTMLElement>(sel)].filter(
      (el) =>
        !el.closest("[data-rowitem]") &&
        !el.closest("[data-queue]") &&
        !el.closest('[data-cardslot][aria-hidden="true"]') &&
        !inCard(el),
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
    // The lower edge is let down half an em, for the brackets and descenders
    // that hang below a trimmed baseline: clipped at the box, they were cut
    // off for the whole lift and appeared at the end of it.
    const masks = els.map((el) => maskUp(el, 0.5));
    undoMasks.push(() => masks.forEach((m) => m.done()));
    tl.from(masks.map((m) => m.shift), { yPercent: CLEAR_LIFT, duration, stagger }, time);
  };

  /** Copy: one line at a time, each from behind its own edge. */
  const lines = (sel: string, time: number, stagger: number, duration: number) => {
    const els = pick(sel);
    if (!els.length) return;
    const split = lineSplit(els);
    undoMasks.push(split.revert);
    if (split.lines.length) tl.from(split.lines, { yPercent: CLEAR, duration, stagger }, time);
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
    if (pieces.length) tl.from(pieces, { yPercent: CLEAR, duration, stagger }, time);
  };

  // The mobile board is the same score read at its own size: its display
  // faces rise word by word like the desktop's, its parentheticals follow,
  // and everything smaller is lifted from behind an edge. One set of beats,
  // two sets of type.
  reveal(".d140, .d160, .m78, .m90", "words", 0, STAGGER.word, DUR.display);
  reveal(".d60, .m37, .m37i", "words", BEAT * 1.6, STAGGER.word, DUR.text);

  // Figures are uncovered the same way, by an edge travelling across them
  // rather than by a fade. The wipe goes on whatever sits inside the figure,
  // so a figure that already carries a clip of its own keeps it. A figure
  // marked still keeps its place in the stack and its parallax and is simply
  // there when the section arrives.
  const figs = pick("[data-fig]:not([data-still])")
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

  // Cards are uncovered whole, by the same edge as the figures. A card on a
  // rail is not: the rail throws it in, and that is its entrance.
  const cards = [...section.querySelectorAll<HTMLElement>("[data-card]")].filter(
    (c) => !c.closest("[data-cardslot]") && !c.closest("[data-queue]"),
  );
  if (cards.length) {
    tl.from(cards, {
      clipPath: "inset(0% 0% 100% 0%)",
      duration: 1,
      ease: "power3.inOut",
      stagger: STAGGER.group,
      clearProps: "clipPath",
    }, BEAT * 2.2);
  }

  lines(".h40, .m24, .mnoteAddr", BEAT * 2.6, STAGGER.line, DUR.text);
  // Copy is the one thing on the page long enough to have lines of its own,
  // so it is uncovered line by line rather than as one block.
  lines(".b20, .b16, .mbody16, .mbody14, .mbody21, .mnoteBody", BEAT * 3, STAGGER.line, DUR.text);
  lift(".cap12, .up12, .label, .mcap11", BEAT * 3.4, 0.045, DUR.micro);

  // Works is the one section that does not let itself in. Its words come up
  // with the rest of its reel, which happens when the section takes hold of
  // the page — a long way past the line every other section is let in at, and
  // a moment only the reel knows. So it hands its start over; see reel().
  // The masks are up and every piece of type is at its starting place: the
  // section's type may be painted now. See the head script in app/layout.tsx.
  section.setAttribute("data-armed", "");

  // Whichever board it is on, a section with a reel hands its words over.
  const own = !section.dataset.reelgeo;
  const st = own
    ? ScrollTrigger.create({ trigger: section, start: ENTER, once: true, onEnter: () => tl.play() })
    : null;

  kills.push(() => {
    st?.kill();
    tl.kill();
    settle();
  });

  return {
    /** Let the words in now. */
    start: () => tl.play(),
    /** Put the entrance to bed, wherever it had got to. */
    finish: () => { tl.progress(1); settle(); },
  };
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
  // How far along the diagonal the chain repeats. Both boards have a rail and
  // they are different shapes, so the period is a measurement of the markup
  // rather than a constant in here: the section that drew the notes is the
  // one that knows how far apart it put them.
  const said = (rail.dataset.period ?? "").split(",").map(Number);
  const lap = said.length === 2 && said.every((n) => Number.isFinite(n) && n !== 0)
    ? { x: said[0], y: said[1] }
    : null;
  if (!lap) return;
  // Two laps of the rail are on the board, so the chain repeats every two
  // periods. Wrapping over that span puts every seam off the board.
  const span = { x: lap.x * 2 * u, y: lap.y * 2 * u };
  const base = slots.map((el) => ({ x: el.offsetLeft, y: el.offsetTop }));
  // The window the chain is wrapped into, centred on the board.
  const lo = section.offsetWidth / 2 - span.x / 2;

  // The chain slides along its own diagonal, so y follows x; a lap adds a
  // whole period of both, which lands the card back on the same line.
  const slope = lap.y / lap.x;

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
   *
   * The constants are spread wide on purpose. Close together the four read as
   * one sheet with a soft edge; a third of a second between the first and the
   * last is what makes them four separate pieces of card, each setting off
   * after the one in front of it, and gives the row the weight it is meant to
   * have under the hand.
   */
  const CATCH = { base: 0.1, spread: 0.14, lean: 0.045, maxLean: 5 };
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
  //
  // Two things pull on the rail — the reader's hand and the rail itself — and
  // they are added rather than fought over: `hand` is everything the pointer
  // has contributed since the page opened, `self.at` everything the rail has
  // given itself. Either can move without the other losing its place.
  const proxy = document.createElement("div");
  let hand = 0;
  const self = { at: 0 };
  const push = () => place(hand + self.at);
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
    onPressInit() { stop(); },
    onDrag(this: Draggable) { hand = this.x; push(); },
    onThrowUpdate(this: Draggable) { hand = this.x; push(); },
    onRelease() { start(); },
    onThrowComplete() { start(); },
  })[0];

  // --- the rail pulls itself ------------------------------------------------
  /**
   * Nothing on the board says the row can be dragged, so every two seconds it
   * drags itself: one card along the diagonal, on a glide of its own, with
   * the slots behind taking up the slack exactly as they do under a hand —
   * the same lag, the same lean, so the reader is shown the gesture rather
   * than told about it.
   *
   * A hand takes it over the instant it lands, and the clock starts again two
   * seconds after it is let go; a pull that comes round while the reader is
   * still dragging or still throwing simply waits another turn. Off screen it
   * does not run at all: there is no sense in walking a row nobody is at.
   */
  const AUTO = { every: 2, run: 1.15 };
  /** One card of the chain, in the rail's own units. */
  const stride = span.x / slots.length;
  let pull: gsap.core.Tween | null = null;
  let wait: gsap.core.Tween | null = null;
  let watching = false;

  const go = () => {
    wait = null;
    if (drag?.isDragging || drag?.isThrowing) return start();
    pull = gsap.to(self, {
      at: self.at - stride,
      duration: AUTO.run,
      ease: "power2.inOut",
      onUpdate: push,
      onComplete: () => { pull = null; start(); },
    });
  };
  function start() {
    if (!watching || wait || pull) return;
    wait = gsap.delayedCall(AUTO.every, go);
  }
  function stop() {
    pull?.kill();
    wait?.kill();
    pull = null;
    wait = null;
  }

  const seen = ScrollTrigger.create({
    trigger: section,
    start: "top bottom",
    end: "bottom top",
    onToggle: (st) => {
      watching = st.isActive;
      if (watching) start();
      else stop();
    },
  });

  // --- the card under the hand ---------------------------------------------
  // The notes overlap, and the one the reader has gone to is the one they
  // want to read: it comes to the front for as long as the pointer is on it,
  // and the stack is otherwise exactly as the frame draws it.
  let front: HTMLElement | null = null;
  const lower = () => { if (front) front.style.zIndex = ""; front = null; };
  const over = (slot: HTMLElement) => () => { lower(); front = slot; slot.style.zIndex = "4"; };
  const out = (slot: HTMLElement) => () => { if (front === slot) lower(); };
  const hovers = slots.map((slot) => {
    const on = over(slot);
    const off = out(slot);
    slot.addEventListener("pointerenter", on);
    slot.addEventListener("pointerleave", off);
    return () => {
      slot.removeEventListener("pointerenter", on);
      slot.removeEventListener("pointerleave", off);
    };
  });

  kills.push(() => {
    tl.scrollTrigger?.kill();
    tl.kill();
    stop();
    seen.kill();
    drag?.kill();
    hovers.forEach((off) => off());
    lower();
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
function reel(section: HTMLElement, kills: Kill[], words: () => void) {
  const fly = section.querySelector<HTMLElement>("[data-reelfly]");
  const strip = section.querySelector<HTMLElement>("[data-reel]");
  // The reel's shape is the section's to say: the desktop board and the
  // phone's each declare their own, and this reads whichever it is given.
  const geo = readGeo<ReelGeo>(section, "reelgeo");
  if (!fly || !strip || !geo) return;
  const PITCH = geo.pitch;
  const SMALL = geo.small;
  const WORKS = geo;
  const WORKS_IN = geo;
  const WORKS_RUN = reelRun(geo);
  const slots = [...strip.querySelectorAll<HTMLElement>("[data-slot]")];
  const rowItems = [...section.querySelectorAll<HTMLElement>("[data-rowitem]")];
  const n = rowItems.length;
  if (!n || !slots.length) return;
  /** A slot's place in the reel: the wrap-around copies sit at -1 and n. */
  const idx = (el: HTMLElement) => Number(el.dataset.slot);

  // --- where the scroll puts the reel -----------------------------------
  // The reel is the section's only motion, so the scroll owns it outright:
  // there used to be a gate here holding it on the first project until a
  // flight of thumbnails had landed on it.
  const place = { at: 0 };
  const where = () => place.at;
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

  render();
  // The row under the reel arrives with the words, not before them: until the
  // reel opens every row waits below the band's edge.
  row.k = -1;
  rollRows(row.k);

  // --- the thumbnails arrive ------------------------------------------------
  /**
   * The reel is stacked behind its middle slot and comes out from there.
   *
   * Every slot is put where the middle one is, so what the reader sees is one
   * project; the neighbours are smaller than it and exactly behind it, which
   * is why none of them has to fade in — there is nothing to see until it
   * moves. The middle one is raised for the duration, because the slots after
   * it in the markup would otherwise be painted over it.
   *
   * The slot carries this; the reel's own position is on the strip and its
   * size is a scale on the slot, so the three never write the same property.
   */
  const middle = slots.find((el) => idx(el) === 0);
  const wings = slots.filter((el) => idx(el) !== 0);
  const stack = () => {
    const u = unit();
    wings.forEach((el) => gsap.set(el, { x: -idx(el) * PITCH * u, autoAlpha: 0 }));
  };
  stack();
  if (middle) gsap.set(middle, { zIndex: 3 });

  /** True once the row is open; until then the scroll cannot move the reel. */
  let ready = false;
  const show = gsap.timeline({ paused: true, onComplete: () => { ready = true; } });
  if (middle) {
    // Shut until the section has the page. The row is not drawn and then
    // re-drawn: the first thing the reader sees of it is the one project
    // being uncovered in the middle of the board.
    gsap.set(middle, { clipPath: "inset(0% 0% 100% 0%)" });
    show.to(middle, {
      clipPath: "inset(0% 0% 0% 0%)",
      duration: 0.8,
      ease: "power3.inOut",
      clearProps: "clipPath",
    }, 0);
  }
  // The words come up as the row opens: the projects and the sentence about
  // them are one arrival, not two.
  show.call(words, undefined, WORKS_IN.hold);
  // The wings are put back on the board in the same frame they start moving.
  // They are smaller than the middle slot and exactly behind it, so there is
  // nothing to see in the switch — and nothing to see before it either, which
  // is the point: until then the board holds one project and no more.
  show.set(wings, { autoAlpha: 1 }, WORKS_IN.hold);
  // The first project's row comes up into the band as the words do.
  show.to(row, { k: 0, duration: 0.8, ease: "power3.out", onUpdate: () => rollRows(row.k) }, WORKS_IN.hold);
  show.to(wings, {
    x: 0,
    duration: WORKS_IN.spread,
    ease: "power3.out",
    // The pair beside the middle leaves first and the ones behind them follow,
    // so the row opens outward rather than all at once.
    stagger: (_i, t) =>
      (Math.abs(idx(t as HTMLElement)) - 1) * WORKS_IN.stagger,
    onComplete: () => {
      if (middle) gsap.set(middle, { clearProps: "zIndex" });
      gsap.set(wings, { clearProps: "visibility,opacity" });
    },
  }, WORKS_IN.hold);

  /**
   * The row opens when the section takes hold of the page, not when the
   * section is first touched by the viewport. Works is a tall section with
   * everything in the middle of it: at the line the other sections are let in
   * at, its reel is still below the fold, and an arrival nobody is looking at
   * is not an arrival. See seat() below, which calls this.
   */
  let opened = false;
  let peek: gsap.core.Tween | null = null;
  const open = () => {
    if (opened) return;
    opened = true;
    peek?.kill();
    peek = null;
    show.play();
  };
  /**
   * The one project is uncovered as it comes into view, not when the page
   * stops. Held back until then, the section came up the screen empty — on
   * the phone for most of a screen's worth of scroll — and the first thing in
   * it appeared only once it had stopped moving. Now the middle slot opens as
   * its foot comes over the bottom of the screen, rides up into place on its
   * own, and the row spreads from it when the page takes hold: the two steps
   * of the arrival, one on the way in and one at rest.
   */
  const lookIn = () => {
    if (opened || peek) return;
    peek = show.tweenTo(Math.max(0, WORKS_IN.hold - 0.01));
  };
  /** For a reader who lands below the section: no arrival, just the room. */
  const opened_already = () => {
    if (opened) return;
    opened = true;
    peek?.kill();
    peek = null;
    show.progress(1);
    ready = true;
  };

  kills.push(() => {
    show.kill();
    gsap.set(slots, { clearProps: "x,zIndex,clipPath,opacity,visibility" });
  });

  // --- the page stands still while the reel runs ---------------------------
  // The section is held the way Services is, and for the same reason: a reel
  // going past while the page goes past is two motions fighting for the same
  // eye. See serviceTrack below for why the hold is a fixed layer rather than
  // a transform read off the scrollbar.
  const stick = section.querySelector<HTMLElement>("[data-stick]");
  if (!stick) return;

  /** Where the scroll says the reel should be, and where it actually is. */
  let reach = 0;
  let shown = 0;
  /** Seconds the reel takes to catch the scroll: a flick reads as a glide. */
  const LAG = 0.13;

  const step = () => {
    const near = Math.abs(reach - shown) <= 0.0008;
    if (near && shown === reach) return;
    if (near) shown = reach;
    else {
      const dt = Math.min(0.05, gsap.ticker.deltaRatio(60) / 60);
      shown += (reach - shown) * (1 - Math.exp(-dt / LAG));
    }
    place.at = shown;
    render();
    rollTo(Math.round(shown));
  };
  gsap.ticker.add(step);

  let pad = 0;
  let edge = 0;
  const measure = () => {
    pad = (window.innerHeight - section.offsetHeight) / 2;
    edge = section.getBoundingClientRect().left;
  };
  const latch = () => {
    gsap.set(stick, { clearProps: "transform" });
    stick.style.position = "fixed";
    stick.style.left = `${edge}px`;
    stick.style.top = `${pad}px`;
    stick.style.width = `${section.getBoundingClientRect().width}px`;
  };
  const park = (p: number) => {
    stick.style.position = "";
    stick.style.left = "";
    stick.style.top = "";
    stick.style.width = "";
    gsap.set(stick, { y: (p >= 1 ? WORKS_RUN : 0) / 16 + "rem" });
  };

  let mode = "";
  let pin: ScrollTrigger | undefined;
  const hold = (p: number) => {
    // The lead and the tail are pauses, not travel: the reel starts once the
    // section has settled and holds the last project for a moment before the
    // page is let go, so neither end of the run is a cut. And it does not
    // start at all until the row has finished opening — the two motions take
    // the section one after the other.
    const run = (p * WORKS_RUN - WORKS.lead) / Math.max(1, (n - 1) * WORKS.step);
    reach = ready ? Math.min(1, Math.max(0, run)) * (n - 1) : 0;
  };
  const seat = () => {
    if (!pin) return;
    const want = pin.isActive ? "held" : pin.scroll() >= pin.end ? "after" : "before";
    if (want === mode) return;
    mode = want;
    if (want === "held") { open(); return latch(); }
    if (want === "after") opened_already();
    reach = want === "after" ? n - 1 : 0;
    shown = reach;
    place.at = shown;
    render();
    if (opened) rollTo(Math.round(shown));
    park(want === "after" ? 1 : 0);
  };

  measure();
  /** How far down the section the middle slot's foot is, in CSS pixels. */
  const foot = () => {
    if (!middle) return 0;
    return middle.getBoundingClientRect().bottom - stick.getBoundingClientRect().top;
  };
  const near = ScrollTrigger.create({
    trigger: section,
    start: () => `top bottom-=${foot()}`,
    invalidateOnRefresh: true,
    onEnter: lookIn,
  });
  kills.push(() => { near.kill(); peek?.kill(); });
  pin = ScrollTrigger.create({
    trigger: section,
    start: () => `top top+=${pad}`,
    end: () => `+=${WORKS_RUN * unit()}`,
    invalidateOnRefresh: true,
    onRefreshInit: () => { measure(); mode = ""; },
    onToggle: seat,
    onUpdate: (self) => { hold(self.progress); seat(); },
    onRefresh: (self) => { hold(self.progress); seat(); },
  });
  seat();

  kills.push(() => {
    gsap.ticker.remove(step);
    pin?.kill();
    mode = "";
    park(0);
    gsap.set(stick, { clearProps: "transform" });
  });
}

/**
 * Services: the page stops, and the services run past it.
 *
 * The board is one sheet of absolutely positioned sections, so there is
 * nothing for a pinned element to push against — a pin that reserved its own
 * space would reserve it underneath everything. The section makes its room
 * instead: the board grows by the length of the run and everything below
 * Services moves down by the same amount, so the hold is a real stretch of
 * page rather than a trick played on the layout. While the page scrolls
 * through it the section is pushed down at exactly the rate the page goes up,
 * which is what holding still is.
 *
 * Three things happen in that stretch, in this order:
 *
 *   the intro   the headline and the note at the foot sink away behind their
 *               own bottom edges, smallest type first, and the rules that
 *               divide the services draw in behind them
 *   the track   the columns slide left a pitch at a time; as each one comes
 *               in its title comes up to full weight, its paragraph rises
 *               from behind its edge and its picture unrolls downward
 *   the settle  the track stops and the columns that are still filling catch
 *               up, which is the last pair of frames of the storyboard
 *
 * Nothing in here is a tween against the scrollbar. Every column chases its
 * own target at its own rate, so a column that has just arrived is still
 * filling while the one before it has finished — the lag is the softness, and
 * it is the same integrator the note cards are dragged on.
 */
const SVC_LAG = { hold: 0.09, track: 0.12, fill: 0.44, spread: 0.1 } as const;

/** The mask's bottom edge sits a quarter em below the box; the type clears it. */
const SVC_BLEED = 0.26;
/**
 * Far enough to carry a line past that lowered edge.
 *
 * The type is trimmed to cap height and baseline, so a line's box is smaller
 * than the ink in it: an ascender starts above the box and the edge now sits
 * a quarter em below it, and the smaller the type the larger both are as a
 * share of the box. This is the travel that clears the smallest line on the
 * page; on the biggest it is a long way past gone, which costs nothing.
 */
const SVC_SINK = 180;

/** When each piece of the intro starts leaving, as a share of the intro. */
const SVC_EXIT = [0, 0.08, 0.15, 0.22, 0.46] as const;

/**
 * A cluster's words, line by line.
 *
 * The storyboard draws an arriving cluster as a staircase: the title's first
 * line is up, its second is half out from behind the edge, and the five lines
 * of the paragraph beneath it are each a little further back than the one
 * above. So a line is not given the cluster's arrival directly — it is given
 * the part of it that is its own. `step` is how much of the arrival each line
 * waits for the line before it, `span` how much of it one line takes to come
 * all the way up. The two together are the depth of the staircase: with seven
 * lines on a cluster the last one sets off when the first is already home.
 */
const SVC_LINE = { step: 0.085, span: 0.42 } as const;

function serviceTrack(section: HTMLElement, finishEntrance: () => void, kills: Kill[]) {
  const stick = section.querySelector<HTMLElement>("[data-stick]");
  const track = section.querySelector<HTMLElement>("[data-track]");
  const eyebrow = section.querySelector<HTMLElement>("[data-eyebrow]");
  // As with the reel: the track's shape is declared by the section, so the
  // same motion runs the desktop's three columns and the phone's.
  const G = readGeo<TrackGeo>(section, "svc");
  if (!stick || !track || !eyebrow || !G) return;
  const SVC = G;
  const SVC_TRAVEL = travelOf(G);
  const SVC_RUN = runOf(G);
  /** Held scroll at which the track sets off. */
  const SVC_OFF = setOff(G);
  const pitchesOut = (i: number, t = 0) => pitchesOutOf(G, i, t);
  const arrival = (u: number) => arrivalOf(G, u);
  const shotHeight = (u: number, fill: number, done = 0) => shotHeightOf(G, u, fill, done);
  const shotShut = (h: number) => shotShutOf(G, h);
  const shotZoom = (h: number) => shotZoomOf(G, h);
  /** Scroll per pixel of track: the phone gives each column more of it. */
  const pace = G.pace ?? 1;
  /**
   * Where the track stands for a given reading of the scroll.
   *
   * On the desktop the track runs straight off the scroll: three columns are
   * on the board at once, and one arriving while another settles is the
   * point. A phone shows one column at a time, and a column that never stops
   * cannot be read — so there the track comes to rest with each column at
   * home for a part of every column's worth of scroll (`dwell`), and eases
   * from one resting place to the next in between.
   */
  const rests = [0, ...Array.from({ length: G.count }, (_, i) => G.x0 - G.home + i * G.pitch)]
    .filter((v) => v <= SVC_TRAVEL + 0.5);
  const dwell = G.dwell ?? 0;
  const stepped = (t: number) => {
    if (dwell <= 0) return t;
    for (let k = 1; k < rests.length; k++) {
      const a = rests[k - 1];
      const b = rests[k];
      if (t <= b || k === rests.length - 1) {
        const f = clamp01((t - a) / Math.max(1, b - a));
        // The first leg starts from the track's own rest, not from a column
        // standing at home, so there is nothing to stand still for: it sets
        // off moving and only slows into the first column's resting place.
        if (k === 1) {
          const g = clamp01(f / (1 - dwell / 2));
          return a + (b - a) * (1 - (1 - g) * (1 - g));
        }
        const g = clamp01((f - dwell / 2) / (1 - dwell));
        return a + (b - a) * g * g * (3 - 2 * g);
      }
    }
    return t;
  };

  const cols = [...section.querySelectorAll<HTMLElement>("[data-col]")].map((el) => {
    const i = Number(el.dataset.col);
    return {
      i,
      lag: SVC_LAG.fill + (i % 3) * SVC_LAG.spread,
      rule: el.querySelector<HTMLElement>("[data-rule]"),
      title: el.querySelector<HTMLElement>("[data-title]"),
      shot: el.querySelector<HTMLElement>("[data-shot]"),
      shotIn: el.querySelector<HTMLElement>("[data-shotin]"),
      img: el.querySelector<HTMLElement>("[data-img]"),
      body: el.querySelector<HTMLElement>("[data-body]"),
      copy: el.querySelector<HTMLElement>("[data-body] p"),
      // The title's lines, then the paragraph's, in reading order: that is
      // the order they come up in, and the only order the staircase has.
      heads: [] as HTMLElement[],
      lines: [] as HTMLElement[],
      undo: [] as (() => void)[],
      // The first cluster's picture is uncovered by the section's entrance,
      // so it is not this track's to wipe.
      wipe: null as gsap.core.Tween | null,
      fill: arrival(pitchesOut(i)),
    };
  });
  const exits = [...section.querySelectorAll<HTMLElement>("[data-exit]")].map((el) => ({
    at: SVC_EXIT[Math.min(SVC_EXIT.length - 1, Number(el.dataset.exit) || 0)],
    el,
    mask: null as { shift: HTMLElement; done: Unmask } | null,
  }));

  const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const leave = gsap.parseEase("power2.in");
  const rem = () => unit() * 16;
  const hairless = (h: number) => (h * unit() < 1.5 ? 0 : h);

  /**
   * How far the section has been held.
   *
   * `reach` is what the scrollbar says and `held` is what the section makes
   * of it, a tenth of a second behind. The track and the columns were
   * already chasing their own marks, but the headline leaving was read
   * straight off the bar — so on a flick the type jumped while everything
   * around it slid, which is the seam. Everything is on the same lag now.
   * The section itself cannot move either way: while it is held it is fixed.
   */
  let reach = 0;
  let held = 0;
  /** The track's own position, which trails the scroll a little. */
  let at = 0;

  /**
   * The masks are only made once the section is actually moving, because the
   * entrance masks the same paragraphs on the way in and takes its own
   * wrappers down again when it finishes. Putting the entrance to bed first
   * means the two never nest.
   */
  let armed = false;
  const arm = () => {
    if (armed) return;
    armed = true;
    finishEntrance();
    exits.forEach((e) => { e.mask = maskUp(e.el, SVC_BLEED); });
    cols.forEach((c) => {
      if (c.body) c.body.style.clipPath = "";
      // Title and paragraph are both cut into lines, and each line is given a
      // mask of its own. One call per piece, so the title's lines can be told
      // apart from the paragraph's: the title sinks with the intro when its
      // cluster is still waiting off the right edge, where the frame draws it
      // faded, and the paragraph is simply not there until it arrives.
      if (c.title) {
        const split = lineSplit([c.title]);
        c.heads = split.lines;
        c.undo.push(split.revert);
      }
      if (c.copy) {
        const split = lineSplit([c.copy]);
        c.lines = split.lines;
        c.undo.push(split.revert);
      }
    });
  };

  const paint = (intro: number, done: number) => {
    gsap.set(track, { x: -at * rem() / 16 });
    gsap.set(eyebrow, { x: Math.max(0, at - (SVC.x0 - SVC.home)) * rem() / 16 });

    exits.forEach((e) => {
      if (!e.mask) return;
      gsap.set(e.mask.shift, { yPercent: SVC_SINK * (leave(clamp01((intro - e.at) / (1 - e.at))) as number) });
    });

    const sunk = leave(clamp01(intro)) as number;

    cols.forEach((c) => {
      const u = pitchesOut(c.i, at);
      // The frame draws a waiting cluster's title at a fifth of its weight,
      // off the right edge. It is at full weight well before it is all the
      // way up, which is how the storyboard draws it: black type coming out
      // from behind an edge, not grey type fading on.
      if (c.title) gsap.set(c.title, { opacity: 0.2 + 0.8 * Math.min(1, c.fill * 2.5) });
      /** How far up line `k` of this cluster is: 0 behind the edge, 1 home. */
      const up = (k: number) => clamp01((c.fill - k * SVC_LINE.step) / SVC_LINE.span);
      // The title is on the board before its cluster arrives, so it leaves
      // the way the rest of the intro does and comes back up with the
      // cluster. The paragraph was never there to leave.
      c.heads.forEach((line, k) => {
        gsap.set(line, { yPercent: SVC_SINK * (1 - up(k)) * (G.offstage ? 1 : sunk) });
      });
      c.lines.forEach((line, k) => {
        gsap.set(line, { yPercent: SVC_SINK * (1 - up(c.heads.length + k)) });
      });
      // The picture is uncovered by an edge crossing it, once, the moment the
      // cluster starts to arrive — the same wipe, at the same pace, that the
      // entrance gives the first cluster. Taken back off the reader who
      // scrolls away before it has arrived, so the cluster still has its
      // reveal to make when they come down again.
      // Any picture the section's entrance does not uncover is this track's
      // to uncover: on the desktop that is every column but the first, on the
      // phone — where no column is on the board at rest — all of them.
      if (c.shotIn && !c.shotIn.hasAttribute("data-fig")) {
        if (c.fill > 0 && !c.wipe) {
          c.wipe = gsap.to(c.shotIn, {
            clipPath: "inset(0% 0% 0% 0%)",
            duration: 0.95,
            ease: "power3.inOut",
          });
        } else if (c.fill <= 0 && c.wipe) {
          c.wipe.kill();
          c.wipe = null;
          gsap.set(c.shotIn, { clipPath: "inset(0% 0% 100% 0%)" });
        }
      }
      // Below a pixel and a half a picture is not a picture and a rule is not
      // a rule — it is one row of grey the frame does not have. The chase can
      // take a second to give back its last thousandth, so anything thinner
      // than that is closed now rather than then.
      const h = hairless(shotHeight(u, c.fill, done));
      if (c.shot) gsap.set(c.shot, { clipPath: `inset(0 0 ${shotShut(h)}% 0)` });
      if (c.img) gsap.set(c.img, { scale: shotZoom(h) });
      if (c.rule)
        gsap.set(c.rule, {
          scaleY: hairless(intro * (SVC.ruleMin + (SVC.ruleMax - SVC.ruleMin) * c.fill)) / SVC.ruleMax,
        });
    });
  };

  /**
   * One step of the chase. Position and fill both ease towards where the
   * scroll says they should be rather than snapping to it, which is what
   * keeps a fast flick from reading as a cut.
   */
  /** Set when the scroll moves, so a frame is painted for the new reading. */
  let moved = false;

  const step = () => {
    if (!armed) return;
    settle();
    // A chase that is asked to stop short of its mark leaves a thousandth of
    // a column behind, and a thousandth of a picture is still a line of
    // pixels. Inside the last thousandth the value is simply given its mark,
    // which is what lets the section come to a complete standstill.
    let chasing = false;
    if (Math.abs(reach - held) > 0.1) chasing = true;
    else if (held !== reach) { held = reach; moved = true; }

    const want = stepped(clamp01((held - SVC_OFF) / (SVC_TRAVEL * pace)) * SVC_TRAVEL);
    const done = clamp01((held - SVC_OFF - SVC_TRAVEL * pace) / SVC.tail);
    if (Math.abs(want - at) > 0.02) chasing = true;
    else if (at !== want) { at = want; moved = true; }

    const aims = cols.map((c) => Math.max(arrival(pitchesOut(c.i, at)), done));
    cols.forEach((c, k) => {
      if (Math.abs(aims[k] - c.fill) > 0.0015) chasing = true;
      else if (c.fill !== aims[k]) { c.fill = aims[k]; moved = true; }
    });
    if (!chasing && !moved) return;
    moved = false;

    const dt = Math.min(0.05, gsap.ticker.deltaRatio(60) / 60);
    paint(clamp01(held / SVC.lead), done);
    if (!chasing) return;
    held += (reach - held) * (1 - Math.exp(-dt / SVC_LAG.hold));
    at += (want - at) * (1 - Math.exp(-dt / SVC_LAG.track));
    cols.forEach((c, k) => {
      c.fill += (aims[k] - c.fill) * (1 - Math.exp(-dt / c.lag));
    });
  };

  /**
   * How the section is held.
   *
   * Pushing it down by however far the page has scrolled is a hold that only
   * exists after the browser has told this script the page moved, and the
   * page moves on the compositor without waiting to be asked. On any flick
   * the transform lands a frame behind the scroll, and a frame behind at a
   * hundred pixels a frame is a hundred pixels of the section bouncing up and
   * down against everything around it.
   *
   * So while it is held the section is simply fixed to the viewport, and the
   * browser composites it: there is no per-frame number to be late with, and
   * it cannot move vertically at all. Before and after, it goes back to
   * sitting in the board, parked at either end of the room it made. Both ends
   * land on the same pixel the fixed one did, so neither crossing shows.
   */
  let pad = 0;
  let lead = 0;
  const measure = () => {
    pad = (window.innerHeight - section.offsetHeight) / 2;
    lead = section.getBoundingClientRect().left;
  };
  const latch = () => {
    gsap.set(stick, { clearProps: "transform" });
    stick.style.position = "fixed";
    stick.style.left = `${lead}px`;
    stick.style.top = `${pad}px`;
    stick.style.width = `${section.getBoundingClientRect().width}px`;
  };
  const park = (p: number) => {
    stick.style.position = "";
    stick.style.left = "";
    stick.style.top = "";
    stick.style.width = "";
    gsap.set(stick, { y: (p >= 1 ? SVC_RUN : 0) / 16 + "rem" });
  };
  /**
   * Which of the three states the section should be in, asked of the scroll
   * position rather than of the trigger's progress — a jump from past the
   * end to above the start never makes the trigger active, so there is no
   * toggle to listen for and the progress it reports is a moment behind.
   * Asked every frame, and it only touches the page when the answer changes.
   */
  let mode = "";
  // The trigger calls back while it is still being built, so this waits for it.
  let pin: ScrollTrigger | undefined;
  const settle = () => {
    if (!pin) return;
    const want = pin.isActive ? "held" : pin.scroll() >= pin.end ? "after" : "before";
    if (want === mode) return;
    mode = want;
    if (want === "held") return latch();
    reach = want === "after" ? SVC_RUN : 0;
    held = reach;
    moved = true;
    park(want === "after" ? 1 : 0);
  };

  const hold = (p: number) => {
    reach = p * SVC_RUN;
    moved = true;
    if (reach > 0) arm();
  };

  measure();
  pin = ScrollTrigger.create({
    trigger: section,
    // The section is centred in the viewport for as long as it is held,
    // whichever is the taller. A section taller than the window used to be
    // taken from the top instead, which put all of the overflow at the
    // bottom: the board's own top margin sat there as a band of nothing while
    // the last line ran off the bottom edge, and the whole thing read as
    // having slipped down the screen. Half the overflow each way is the
    // reading the design is drawn for.
    start: () => `top top+=${pad}`,
    end: () => `+=${SVC_RUN * unit()}`,
    invalidateOnRefresh: true,
    onRefreshInit: () => { measure(); mode = ""; },
    onToggle: settle,
    onUpdate: (self) => { hold(self.progress); settle(); },
    onRefresh: (self) => { hold(self.progress); settle(); },
  });

  settle();
  gsap.ticker.add(step);

  kills.push(() => {
    gsap.ticker.remove(step);
    pin?.kill();
    exits.forEach((e) => e.mask?.done());
    cols.forEach((c) => {
      c.undo.forEach((u) => u());
      c.wipe?.kill();
      if (c.shotIn && !c.shotIn.hasAttribute("data-fig")) gsap.set(c.shotIn, { clipPath: "inset(0% 0% 100% 0%)" });
    });
    mode = "";
    park(0);
    gsap.set([stick, track, eyebrow], { clearProps: "transform" });
  });
}

/**
 * The room the held sections hold on to.
 *
 * Two sections stop the page now — Services while its track runs, Works while
 * its reel does — and a section that stops the page has to pay for the scroll
 * it spends. The board grows by the whole bill and every section below a held
 * one moves down by what the ones above it spent, so each hold is a real
 * stretch of page rather than a trick played on the layout.
 *
 * The shifts are cumulative: the sections under Works have both runs under
 * them, the ones between Services and Works only the first. The board is laid
 * out in rem, so the stretch is written in rem too and survives a resize
 * without being recomputed.
 *
 * A section is moved by its own `top`, not by a transform. A transform makes
 * the section the containing block for anything fixed inside it, and both of
 * the held sections hold themselves by fixing a layer to the viewport — so a
 * transform on Works, which sits below Services and is therefore shifted by
 * Services' run, quietly turned its hold back into a layer that scrolls away
 * with the page. Nothing here animates, so there is nothing to be gained by
 * the compositor and everything to be lost.
 */
function makeRoom(root: HTMLElement): Kill {
  const stage = root.querySelector<HTMLElement>(".stage");
  if (!stage) return () => {};

  const all = [...root.querySelectorAll<HTMLElement>("[data-section]")];
  const grid = root.querySelector<HTMLElement>(".grid");
  const wasStage = stage.style.height;
  const wasGrid = grid?.style.height ?? "";

  let spent = 0;
  const moved: { el: HTMLElement; was: string }[] = [];
  all.forEach((section) => {
    if (spent > 0) {
      const was = section.style.top;
      moved.push({ el: section, was });
      section.style.top = `${(parseFloat(was) || 0) + spent / 16}rem`;
    }
    // A held section says how much scroll it holds on to; any section that
    // says nothing holds none.
    const own = Number(section.dataset.run) || 0;
    if (own > 0) spent += own;
  });
  if (spent <= 0) return () => {};

  const tall = `${(parseFloat(wasStage) || 0) + spent / 16}rem`;
  stage.style.height = tall;
  if (grid) grid.style.height = tall;

  return () => {
    stage.style.height = wasStage;
    if (grid) grid.style.height = wasGrid;
    moved.forEach(({ el, was }) => { el.style.top = was; });
  };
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
const TILT = { perspective: 850, degX: 6.4, degY: 4, sink: 19, ease: 0.55 };

function photoTilt(section: HTMLElement, kills: Kill[]) {
  const plane = section.querySelector<HTMLElement>("[data-tilt]");
  if (!plane) return;

  gsap.set(plane, { transformPerspective: TILT.perspective, transformStyle: "preserve-3d" });
  const to = (p: string) => gsap.quickTo(plane, p, { duration: TILT.ease, ease: "power3.out" });
  const rx = to("rotationX");
  const ry = to("rotationY");
  const rz = to("z");

  const aim = (e: PointerEvent) => {
    const b = plane.getBoundingClientRect();
    const nx = clamp((e.clientX - (b.left + b.width / 2)) / (b.width / 2));
    const ny = clamp((e.clientY - (b.top + b.height / 2)) / (b.height / 2));
    rx(-TILT.degX * ny);
    ry(TILT.degY * nx);
    const r = Math.min(1.4, Math.hypot(nx, ny));
    rz(-TILT.sink * r);
  };
  const rest = () => { rx(0); ry(0); rz(0); };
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

  // The board grows before anything is measured, so every trigger below is
  // built against the layout the page will actually have.
  kills.push(makeRoom(root));

  root.querySelectorAll<HTMLElement>("[data-section]").forEach((section) => {
    if (section.dataset.section !== "hero") {
      const ent = entrance(section, kills);
      cardRail(section, kills);
      reel(section, kills, ent.start);
      serviceTrack(section, ent.finish, kills);
      photoTilt(section, kills);
    }
    depth(section, kills);
  });

  ScrollTrigger.refresh();

  return () => {
    kills.forEach((k) => k());
  };
}
