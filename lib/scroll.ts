"use client";

import { play } from "@/lib/sound";
import gsap from "gsap";
import { clearOf, liftOf, maskUp, type Unmask } from "./maskup";
import { lineSplit } from "./lines";
import { keepPlace } from "./keepPlace";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { BEAT, DUR, EASE, STAGGER } from "./motion";
import { holdSection, type HoldState } from "./hold";
import { tokens } from "./tokens";
import { arrived } from "./arrival";

const M = tokens.motion;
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
import { aimOf, glideTo, jumpTo, nudge, settle, shiftBy, whenMovable } from "./smoothScroll";

gsap.registerPlugin(ScrollTrigger, SplitText, Draggable, InertiaPlugin);
// A phone's toolbars slide away as the page scrolls and the window grows by
// their height. That is not a resize anyone made: re-measuring for it moved
// every trigger mid-scroll.
ScrollTrigger.config({ ignoreMobileResize: true });

/** Design pixels to CSS pixels: the board is laid out in rem. */
let UNIT = 1;
const readUnit = () => {
  UNIT = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;
};
/**
 * Read once per layout, not once per frame: asking the root for its computed
 * style forces a style pass, and the reel and the track both ask every tick.
 */
const unit = () => UNIT;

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
const ENTER = `top ${Math.round(M.entrance.trigger * 100)}%`;

/**
 * How long a scroll-linked layer takes to catch the scroll, in seconds.
 *
 * Tied hard to the scrollbar, a layer moves in the same steps a mouse wheel
 * does. Given a little time to catch up it glides between them.
 */
const GLIDE = M.scroll.glide;

type Kill = () => void;

/**
 * Sections whose entrance has run. The board is wired again whenever the
 * window changes width, and an entrance is a one-off: a section that has
 * arrived is not hidden and brought in a second time because of a resize.
 */
const played = new WeakSet<HTMLElement>();

function entrance(section: HTMLElement, kills: Kill[]): { finish: () => void } {
  if (played.has(section)) {
    section.setAttribute("data-armed", "");
    return { finish: () => {} };
  }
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
        // ExtraPoster's copy comes up when the posters reach it (lib/flightCopy.ts).
        !el.closest("[data-cue]") &&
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
    const masks = els.map((el) => maskUp(el, M.mask.bleed));
    undoMasks.push(() => masks.forEach((m) => m.done()));
    tl.from(masks.map((m) => m.shift), { yPercent: (_: number, el: Element) => liftOf(el), duration, stagger }, time);
  };

  /** Copy: one line at a time, each from behind its own edge. */
  const lines = (sel: string, time: number, stagger: number, duration: number) => {
    const els = pick(sel);
    if (!els.length) return;
    const split = lineSplit(els);
    undoMasks.push(split.revert);
    if (split.lines.length) tl.from(split.lines, { yPercent: (_: number, el: Element) => clearOf(el), duration, stagger }, time);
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

  // The mobile board is the same score read at its own size: its display
  // faces rise word by word like the desktop's, its parentheticals follow,
  // and everything smaller is lifted from behind an edge. One set of beats,
  // two sets of type.
  reveal(".d140, .d160, .m78, .m90", "words", 0, STAGGER.word, DUR.display);
  reveal(".d60, .m37, .m37i", "words", BEAT * M.cue.parenthetical, STAGGER.word, DUR.text);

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
      duration: M.duration.wipe,
      ease: M.ease.inOut,
      stagger: STAGGER.group,
      clearProps: "clipPath",
    }, BEAT * M.cue.figure);
  }

  // Cards are uncovered whole, by the same edge as the figures. A card on a
  // rail is not: the rail throws it in, and that is its entrance.
  const cards = [...section.querySelectorAll<HTMLElement>("[data-card]")].filter(
    (c) => !c.closest("[data-cardslot]") && !c.closest("[data-queue]"),
  );
  if (cards.length) {
    tl.from(cards, {
      clipPath: "inset(0% 0% 100% 0%)",
      duration: M.duration.cardWipe,
      ease: M.ease.inOut,
      stagger: STAGGER.group,
      clearProps: "clipPath",
    }, BEAT * M.cue.card);
  }

  lines(".h40, .m24, .mnoteAddr", BEAT * M.cue.title, STAGGER.line, DUR.text);
  // Copy is the one thing on the page long enough to have lines of its own,
  // so it is uncovered line by line rather than as one block.
  lines(".b20, .b16, .mbody16, .mbody14, .mbody21, .mnoteBody", BEAT * M.cue.body, STAGGER.line, DUR.text);
  lift(".cap12, .up12, .label, .mcap11", BEAT * M.cue.caption, M.stagger.micro, DUR.micro);

  // The masks are up and every piece of type is at its starting place: the
  // section's type may be painted now. See the head script in app/layout.tsx.
  section.setAttribute("data-armed", "");

  const st = ScrollTrigger.create({
    trigger: section,
    start: ENTER,
    once: true,
    // A section already in view on a page opened by the page transition
    // waits for the pink to draw back (lib/arrival.ts).
    onEnter: () => { played.add(section); arrived().then(() => tl.play()); },
  });

  kills.push(() => {
    st.kill();
    tl.kill();
    settle();
  });

  return {
    /** Put the entrance to bed, wherever it had got to. */
    finish: () => { played.add(section); tl.progress(1); settle(); },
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
        ease: M.ease.glide,
        scrollTrigger: {
          trigger: section,
          start: "top bottom",
          end: "bottom top",
          scrub: GLIDE,
          onRefresh: settleScrub,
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
 * The type drifts.
 *
 * Once a section has arrived its type used to be one rigid block that slid
 * past with the page. Now its lines part slightly as they pass: each line of
 * the headline sits at one of three depths and drifts a few pixels against
 * the scroll, so the leading breathes on the way in and on the way out. In
 * the middle of the pass every line is exactly where the frame draws it.
 *
 * It is done by the line, never by the word. Two faces that share a line were
 * put on one baseline by hand, and words that sit side by side have their
 * spacing drawn; a drift that moved one of them and not its neighbour would
 * undo both. So everything whose boxes overlap vertically moves as one.
 *
 * A section that holds the page is left alone — its type has its own part to
 * play — and so is anything already riding a depth layer or a card.
 */
const DRIFT = M.scroll.drift;

/**
 * A refresh in the middle of a scrub's catch-up left it where it was. The
 * Services hold folds away and back with a refresh (see services()), so a
 * long jump back up the page (an anchor, the top of the page) stopped the
 * hero's lines part way: About sat 16 px high and (say hola!) 16 px low until
 * the next scroll, then jumped (2026-12-17). After every refresh a scrubbed
 * drift glides on to where the scroll now puts it.
 */
function settleScrub(self: ScrollTrigger) {
  // Read on the next frame: inside the refresh the trigger's own progress is
  // not yet the new scroll's.
  requestAnimationFrame(() => {
    const a = self.animation;
    if (!a) return;
    const want = self.progress;
    if (Math.abs(a.progress() - want) < 0.0005) return;
    if (self.getTween()?.isActive()) return; // the scrub is still carrying it there
    gsap.to(a, { progress: want, duration: GLIDE, ease: "power3.out" });
  });
}

function drift(section: HTMLElement, kills: Kill[]) {
  if (section.querySelector("[data-stick]")) return;
  const type = [...section.querySelectorAll<HTMLElement>(":scope > .t, :scope > .mt")].filter(
    (el) => !el.matches("[data-depth], [data-card]"),
  );
  if (type.length < 2) return;
  const u = unit();
  // The phone's type is half the size; the same drift would be twice as loud.
  const far = DRIFT * (section.offsetWidth / u < 600 ? M.scroll.phoneScale : 1) * u;
  // The section at the top of the page is never seen arriving, so its drift
  // starts from rest and only happens on the way out.
  const first = section.offsetTop < 2;

  // Lines: boxes that overlap vertically, read top to bottom.
  const boxes = type
    .map((el) => ({ el, top: el.offsetTop, bottom: el.offsetTop + el.offsetHeight }))
    .sort((a, b) => a.top - b.top);
  const rows: { els: HTMLElement[]; bottom: number }[] = [];
  boxes.forEach((b) => {
    const row = rows[rows.length - 1];
    if (row && (b.top + b.bottom) / 2 < row.bottom) {
      row.els.push(b.el);
      row.bottom = Math.max(row.bottom, b.bottom);
    } else rows.push({ els: [b.el], bottom: b.bottom });
  });

  // Only the lines of the headline drift, with whatever shares a line with
  // them. A caption on a line of its own usually labels something beside it
  // that is not type — a row of tabs, a picture — and stays where it is.
  //
  // Depths are dealt from the bottom line up, and the bottom line always gets
  // the one that moves with the page's own direction on the way in. A picture
  // usually sits right under a headline, on a depth layer that comes up to
  // meet it; the last line must be moving away from it, not into it.
  const heads = rows.filter((row) => row.els.some((el) => el.matches(".d140, .d160, .m78, .m90")));
  heads.forEach((row, i) => {
    const dir = ((heads.length - 1 - i) % 3) - 1;
    if (!dir) return;
    const tw = gsap.fromTo(
      row.els,
      { y: first ? 0 : far * dir },
      {
        y: -far * dir,
        ease: M.ease.glide,
        // On its own layer while it drifts: as a 2D matrix iPhone Safari
        // snapped the lines to whole pixels every frame and they shook.
        force3D: true,
        scrollTrigger: {
          trigger: section,
          start: first ? "top top" : "top bottom",
          end: "bottom top",
          scrub: GLIDE,
          onRefresh: settleScrub,
        },
      },
    );
    kills.push(() => {
      tw.scrollTrigger?.kill();
      tw.kill();
      gsap.set(row.els, { clearProps: "transform" });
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
    // force3D: the slot stays on its own layer, so its text is drawn once and
    // moved whole. Set as a 2D matrix each frame, iPhone Safari re-drew the
    // notes' text at every small turn and it shook (owner, 2026-12-19).
    gsap.set(el, {
      x: drag + laps * span.x,
      y: drag * slope + laps * span.y,
      rotation: lean,
      force3D: true,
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
  const CATCH = { base: M.cards.lag, spread: M.cards.lagSpread, lean: M.cards.lean, maxLean: M.cards.maxLean };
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
        duration: M.cards.enter,
        ease: M.ease.out,
      },
      (i % 4) * M.cards.enterStagger,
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
  /** How far the scroll has carried the rail, on top of the hand and the pull. */
  let carried = 0;
  const push = () => place(hand + self.at + carried);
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
    dragResistance: M.cards.dragResistance,
    throwResistance: M.cards.throwResistance,
    minDuration: M.cards.throwMin,
    maxDuration: M.cards.throwMax,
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
  const AUTO = { every: M.cards.every, run: M.cards.pull };
  /** One card of the chain, in the rail's own units. */
  const stride = span.x / slots.length;
  let pull: gsap.core.Tween | null = null;
  let wait: gsap.core.Tween | null = null;
  let watching = false;

  /** When the page last scrolled: the row never pulls itself while the
   *  reader is scrolling past it (owner, 2026-12-19: on the phone the notes
   *  lurched sideways under a scrolling thumb). */
  let scrolledAt = 0;
  const go = () => {
    wait = null;
    if (drag?.isDragging || drag?.isThrowing) return start();
    if (performance.now() - scrolledAt < M.cards.every * 1000) return start();
    pull = gsap.to(self, {
      at: self.at - stride,
      duration: AUTO.run,
      ease: M.ease.pull,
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

  // The rail answers the scroll as well as the hand: across the section's
  // pass it is carried a card and a half along its diagonal, and because each
  // card chases the rail at its own rate they follow one after another.
  const follow = (st: ScrollTrigger) => {
    carried = -stride * M.cards.carried * st.progress;
    scrolledAt = performance.now();
    push();
  };
  const seen = ScrollTrigger.create({
    trigger: section,
    start: "top bottom",
    end: "bottom top",
    onUpdate: follow,
    onRefresh: follow,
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
 * The carousel is on the reel itself: scrolling, or a hand dragging it left or
 * right, snaps the line of projects past the middle slot, the slot in the middle grows to the size the design
 * gives it, and the row of detail under the headline is whichever project is
 * standing there.
 */
/**
 * The project the reel is held on, and when it last was. A window
 * that changes width unwires the board and wires it again (or the other one):
 * the reel then opens on this project and not on the first (bug H18). For
 * `RESUME` ms the scroll is still being put right and is not read.
 */
let stood: { k: number; at: number } | null = null;
const RESUME = 1000;
function reel(section: HTMLElement, kills: Kill[], instant = false) {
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

  // The row under the headline: one project's year, type, title, picture and
  // VIEW at a time, changed by mask reveal (owner, 2026-12-16; reference
  // text-17-650). Every piece sits behind its own mask: the outgoing row's
  // pieces go up behind their top edges, then the incoming row's rise from
  // behind their lower edges, left to right, a line at a time, as type does
  // everywhere else on the page. The rows are stacked in one place; only the
  // one on stage is visible, so a hidden row's VIEW can never take a click.
  // The markup parks the waiting rows (hidden, pieces lowered) so the page is
  // right without script; that inline transform is cleared before GSAP takes
  // over, or it would stack its own offset on top of the percentage.
  const parts = rowItems.map((el) => [...el.querySelectorAll<HTMLElement>("[data-part]")]);
  parts.flat().forEach((el) => gsap.set(el, { clearProps: "transform" }));
  const masks = parts.map((ps) => ps.map((el) => maskUp(el, M.mask.bleed)));
  const shifts = masks.map((ms) => ms.map((m) => m.shift));
  kills.push(() => masks.flat().forEach((m) => m.done()));
  const ROW = { leave: M.reel.rowOut, enter: M.reel.rowEnter, stagger: M.reel.rowStagger } as const;
  const park = (i: number) => {
    gsap.killTweensOf(shifts[i]);
    gsap.set(shifts[i], { yPercent: (_: number, el: Element) => liftOf(el) });
    gsap.set(rowItems[i], { visibility: "hidden" });
  };
  rowItems.forEach((_, i) => park(i));
  /** The project whose row is on stage; -1 before the reel opens. */
  let onStage = -1;
  /**
   * The row is a set of places, left to right (year, type, title, picture,
   * VIEW), and a place holds one project's piece at a time: the next comes up
   * only once the one there is wholly out of sight. However fast the reader
   * goes, two projects can never lie over each other (owner, 2026-12-24); the
   * projects passed meanwhile are simply never shown.
   */
  const places = shifts[0].map((_, j) => ({
    j, row: -1, leaving: false, wait: null as gsap.core.Tween | null,
  }));
  type Place = (typeof places)[number];
  /** A row shows while any place holds a piece of it; only the one on stage takes a click. */
  const showRows = () => rowItems.forEach((el, i) => {
    el.style.visibility = places.some((p) => p.row === i) ? "visible" : "hidden";
    el.style.pointerEvents = i === onStage ? "" : "none";
  });
  const turn = (p: Place) => {
    p.wait = null;
    if (p.row === onStage) {
      if (!p.leaving) return;
      // Called back on its way out: it turns round where it is.
      p.leaving = false;
      gsap.to(shifts[p.row][p.j], { yPercent: 0, duration: ROW.enter, ease: M.ease.out, overwrite: true });
      return;
    }
    if (p.row >= 0) {
      if (p.leaving) return;
      p.leaving = true;
      const el = shifts[p.row][p.j];
      // A piece that was still rising goes back down the way it came: sending
      // it up would carry it across the spot.
      const down = Number(gsap.getProperty(el, "yPercent")) > 0.5;
      gsap.to(el, {
        yPercent: down ? liftOf(el) : -liftOf(el), duration: ROW.leave, ease: down ? M.ease.out : M.ease.leave, overwrite: true,
        onComplete: () => {
          gsap.set(el, { yPercent: liftOf(el) });
          p.row = -1;
          p.leaving = false;
          turn(p);
        },
      });
      return;
    }
    p.row = onStage;
    if (onStage >= 0) {
      const el = shifts[onStage][p.j];
      gsap.fromTo(el, { yPercent: liftOf(el) }, { yPercent: 0, duration: ROW.enter, ease: M.ease.out, overwrite: true });
    }
    showRows();
  };
  // A piece on its way out hands its place on when it is gone: not once the board is wired again.
  kills.push(() => { places.forEach((p) => p.wait?.kill()); gsap.killTweensOf(shifts.flat()); });
  /** Puts project `k`'s row on stage; `cut` skips the motion (reduced motion, a jump). */
  const swap = (k: number, cut = instant) => {
    if (k === onStage) return;
    onStage = k;
    if (cut) {
      rowItems.forEach((_, i) => park(i));
      if (k >= 0) gsap.set(shifts[k], { yPercent: 0 });
      places.forEach((p) => { p.wait?.kill(); p.wait = null; p.row = k; p.leaving = false; });
      showRows();
      return;
    }
    showRows();
    places.forEach((p) => { p.wait ??= gsap.delayedCall(p.j * ROW.stagger, turn, [p]); });
  };
  /**
   * The row follows the reel only once the opening has brought the first one
   * up, and then only the project the reel has landed on (owner, 2026-12-16):
   * while the reader is still pushing the reel back and forth the row keeps
   * the project it has, and it changes once, when the reel's snap has kept to
   * one project for a moment (step()). Following every project
   * that passed under the middle made the row restart on each flick and lay
   * two titles over each other.
   */
  let rowsOpen = false;
  const follow = (at: number) => { if (rowsOpen) swap(Math.round(at)); };

  render();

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
  // The opening is three thumbnails: the project in the middle, then the one
  // either side of it pushed out from behind it. The rest of the line is off
  // the board at rest and simply stands in its place; streaming every slot
  // out from the middle read as a burst, not an arrival.
  const wings = slots.filter((el) => Math.abs(idx(el)) === 1);
  const stack = () => {
    const u = unit();
    wings.forEach((el) => gsap.set(el, { x: -idx(el) * PITCH * u, autoAlpha: 0 }));
  };
  stack();
  if (middle) gsap.set(middle, { zIndex: 3 });

  let ready = false;
  const show = gsap.timeline({ paused: true, onComplete: () => { ready = true; } });
  if (middle) {
    // The middle comes up into its window from below — the same way every
    // line of type on the page arrives — rising a little as it opens.
    gsap.set(middle, { clipPath: "inset(100% 0% 0% 0%)", yPercent: M.reel.riseFrom });
    show.to(middle, {
      clipPath: "inset(0% 0% 0% 0%)",
      yPercent: 0,
      duration: OPENING.rise,
      ease: M.ease.out,
      clearProps: "clipPath",
    }, 0);
  }
  show.set(wings, { autoAlpha: 1 }, WORKS_IN.hold);
  // The first project's row comes up as the wings come out.
  show.call(() => { rowsOpen = true; swap(0); follow(place.at); }, [], WORKS_IN.hold);
  show.to(wings, {
    x: 0,
    duration: WORKS_IN.spread,
    ease: M.ease.inOut,
    onComplete: () => {
      if (middle) gsap.set(middle, { clearProps: "zIndex" });
      gsap.set(wings, { clearProps: "visibility,opacity" });
    },
  }, WORKS_IN.hold);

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
    // No early return: a fast scroll can leave the hold while the row is
    // still opening, and the row must not finish opening under a reel that
    // has already been put at its last project.
    opened = true;
    peek?.kill();
    peek = null;
    show.progress(1);
    ready = true;
    rowsOpen = true;
    if (onStage < 0) swap(Math.round(place.at), true);
  };
  if (instant) opened_already();

  kills.push(() => {
    show.kill();
    gsap.set(slots, { clearProps: "x,yPercent,zIndex,clipPath,opacity,visibility" });
  });

  // --- the page stands still while the reel runs ---------------------------
  // The section is held the way Services is, and for the same reason: a reel
  // going past while the page goes past is two motions fighting for the same
  // eye. The hold is a sticky layer; see lib/hold.ts.
  const stick = section.querySelector<HTMLElement>("[data-stick]");
  if (!stick) return;

  /**
   * The snap (owner, 2026-12-24). While the reader pushes, the reel runs with
   * them, evenly, on a spring that evens out the wheel's steps: no lingering
   * at a project and no leaping to the next (that read as a stutter). The
   * moment the push is over it is taken to one whole project and kept there:
   * over is the scroll at rest, or a flick already dying away, whose tail
   * (`tail`) would otherwise drag the reel on for a second more. Which project
   * is where that tail would have ended, leaning the way the reader was going.
   *
   * What the page still scrolls while the reel is kept is made up by `slip`,
   * so the next push starts from where the reel stands; once all is still the
   * page is put at the project's own place, which under the hold cannot be
   * seen, and the slip is gone.
   */
  const S = M.reel;
  const SPRING = { w: 2 * Math.PI * S.snapHz, z: S.snapDamping } as const;
  /** How far the spring trails a steady push, in seconds. */
  const TRAIL = (2 * SPRING.z) / SPRING.w;
  const REST = S.rest * 1000;
  let mode: HoldState | "" = "";
  /** The project the reel is kept on, or was last kept on. */
  let goal = 0;
  let kept = true;
  /** Since when; the row waits `rowWait` on it, so a reader going on at once changes nothing. */
  let keptAt = 0;
  /** Where the page is headed on the reel, unclamped, and what is added to it. */
  let raw = NaN;
  let slip = 0;
  /** The push: its speed (projects a second), its fastest, how long it has run on, when it last moved. */
  let push = 0;
  let top = 0;
  let run = 0;
  let movedAt = 0;
  /** While kept: the tail expected, what has gone by of it, and the slowest it has been. */
  let due = 0;
  let gone = 0;
  let low = 0;
  /** Where the reel is, and its speed, in projects and projects a second. */
  let shown = 0;
  let speed = 0;
  /** A finger is on the glass: its scroll is never a tail. */
  let touching = false;
  let byTouch = false;
  /** The hand on the reel: where it was taken, and the project it was on. */
  let held: { id: number; x: number; from: number; on: number; moving: boolean; trail: { t: number; at: number }[] } | null = null;
  /** The project a drag let go on while the page still has to glide back to the hold. */
  let pick: { k: number; until: number } | null = null;

  // The window has another width: the reel waits as it is to be wired again
  // (components/ScrollMotion.tsx). The page being put right is no push.
  const wide = document.documentElement.clientWidth;
  let stale = false;
  const sized = () => { stale = document.documentElement.clientWidth !== wide; };
  window.addEventListener("resize", sized);
  kills.push(() => window.removeEventListener("resize", sized));
  /** Until when the reel stands on the project it was on before the board was wired again. */
  const from = stood && performance.now() - stood.at < RESUME ? stood.k : -1;
  let resuming = from >= 0 ? performance.now() + RESUME : 0;

  /** The way in to the project it is kept on: a cubic from where and how fast it was. */
  let land = { from: 0, v: 0, t: 1, over: 1 };

  const last = n - 1;
  const clampTo = (v: number) => Math.min(last, Math.max(0, v));
  /** Where the page is headed on the reel, in projects; the lead and the tail
   *  are pauses, so it runs below 0 and past the last. */
  const headed = () => {
    const { start, end } = pin.range();
    return (((aimOf() - start) / Math.max(1, end - start)) * WORKS_RUN - WORKS.lead) / WORKS.step;
  };
  /** The page scroll at which project `k` stands in the middle. */
  const scrollOf = (k: number) => {
    const { start, end } = pin.range();
    return start + ((WORKS.lead + k * WORKS.step) / WORKS_RUN) * (end - start);
  };
  const keep = (k: number, tail = 0) => {
    goal = k;
    kept = true;
    due = Math.abs(tail);
    gone = 0;
    low = Math.abs(push);
    // It comes in on one curve from the speed it has, slowing all the way: as
    // long as that speed asks for, within reason, and never so long it passes.
    const way = k - shown;
    const v = way * speed > 0 ? Math.abs(way / speed) : Infinity;
    const long = Math.min(S.land.max, Math.max(S.land.min, 2.5 * v));
    land = { from: shown, v: speed, t: 0, over: Math.max(0.15, Math.min(long, 2.7 * v)) };
    keptAt = performance.now();
  };
  /** The page is put at the project's own place, the reel not moving. */
  const settlePage = () => {
    jumpTo(scrollOf(goal));
    raw = NaN;
    slip = 0;
  };
  /** The project for a push that ends at `at`, leaning the way it went. */
  const choose = (at: number) => {
    const off = at - goal;
    if (Math.abs(off) < S.snapTurn) return goal;
    return clampTo(off > 0 ? Math.floor(at + 1 - S.snapTurn) : Math.ceil(at - 1 + S.snapTurn));
  };

  /** Reads the scroll; returns where the reel should be. */
  const look = (dt: number) => {
    const now = performance.now();
    if (!ready || mode !== "held") {
      raw = NaN;
      return goal;
    }
    if (resuming) {
      if (now < resuming) return goal;
      resuming = 0;
      settlePage();
      return goal;
    }
    if (pick) {
      // A glide the site makes says where it is, not where it ends: wait for the end.
      if (Math.abs(headed() - pick.k) > 0.01 && now < pick.until) return goal;
      pick = null;
      raw = NaN;
    }
    const next = headed();
    // Nothing to measure the first step against: the hold has just begun.
    const d = Number.isNaN(raw) ? 0 : next - raw;
    const fresh = Number.isNaN(raw) && !slip && Math.abs(clampTo(next) - goal) > 0.001;
    const still = now - movedAt;
    raw = next;
    if (Math.abs(d) > 0.0002) movedAt = now;
    push += (d / dt - push) * (1 - Math.exp(-dt / 0.05));
    const pace = Math.abs(push);

    if (kept) {
      gone += Math.abs(d);
      low = Math.min(low, pace);
      const pushed = Math.abs(d) > 0.0015 && (still > REST || pace > low * 1.6 + 0.5 || gone > due * 1.3 + 0.35);
      if (!pushed && !fresh) {
        const calm = now - movedAt > REST && Math.abs(aimOf() - window.scrollY) < 1;
        // In the pauses at either end the page stays where the reader left it.
        const inside = raw > 0.001 && raw < last - 0.001;
        if (calm && !touching && inside && Math.abs(raw - goal) > 0.004) settlePage();
        return goal;
      }
      // Off again from where the reel stands, at the speed it has.
      kept = false;
      top = 0;
      run = 0;
      // Still on its way in, it starts no further on than the project it was
      // going to: a hair of scroll there would otherwise buy the next one.
      const on = shown + speed * TRAIL;
      if (!fresh) slip = (shown < goal ? Math.min(on, goal) : shown > goal ? Math.max(on, goal) : on) - clampTo(raw - d);
    }

    const at = clampTo(raw + slip);
    top = Math.max(top, pace);
    run = Math.abs(d) > 0.0002 ? run + dt : now - movedAt > 40 ? 0 : run;
    if (now - movedAt > REST && !touching) keep(choose(at));
    else if (!touching && run > 0.1 && pace < S.tailBelow && pace < top * 0.6) {
      const tail = push * (byTouch ? S.tail.touch : S.tail.wheel);
      keep(choose(clampTo(at + tail)), tail);
    }
    return kept ? goal : at;
  };

  /** One sound per project that comes to the middle while the reel moves (lib/sound.ts). */
  let sounded = -1;
  const sound = () => {
    const k = clampTo(Math.round(shown));
    if (k === sounded) return;
    if (sounded >= 0 && ready && mode === "held") play("slide", { index: k, dir: k - sounded });
    sounded = k;
  };

  const step = () => {
    if (stale) {
      if (stood && mode === "held") stood.at = performance.now();
      return;
    }
    // Still opening, it has no project of its own yet: the one the page is at.
    // Unnoted, the page being put right after a turn read as a push, and the
    // reel ended on the last project (H18).
    if (mode === "held") stood = { k: ready ? goal : clampTo(Math.round(headed())), at: performance.now() };
    if (held?.moving) return;
    const dt = Math.min(0.05, gsap.ticker.deltaRatio(60) / 60);
    const to = look(Math.max(dt, 0.004));
    if (kept && mode === "held" && performance.now() - keptAt > S.rowWait * 1000) follow(goal);
    if (shown === to && !speed) return;
    if (kept) {
      const T = land.over;
      land.t = Math.min(T, land.t + dt);
      const p = land.t / T;
      const p2 = p * p;
      const p3 = p2 * p;
      if (p >= 1) { shown = to; speed = 0; }
      else {
        shown = (2 * p3 - 3 * p2 + 1) * land.from + (p3 - 2 * p2 + p) * land.v * T + (3 * p2 - 2 * p3) * to;
        speed = ((6 * p2 - 6 * p) * (land.from - to)) / T + (3 * p2 - 4 * p + 1) * land.v;
      }
    } else {
      for (let i = 0; i < 4; i++) {
        speed += ((SPRING.w * SPRING.w * (to - shown) - 2 * SPRING.z * SPRING.w * speed) * dt) / 4;
        shown += (speed * dt) / 4;
      }
    }
    place.at = shown;
    render();
    sound();
  };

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
  const enter = (state: HoldState) => {
    if (state === mode || stale) return;
    const first = mode === "";
    mode = state;
    if (resuming && state === "held") {
      goal = shown = place.at = from;
      speed = 0;
      opened_already();
      render();
      follow(goal);
      return;
    }
    if (state === "held") { open(); return; }
    if (state === "after") opened_already();
    if (held?.moving || pick) return;
    slip = 0;
    keep(state === "after" ? last : 0);
    // A page that opens here starts at rest; otherwise the snap finishes.
    if (first) {
      shown = goal;
      speed = 0;
      place.at = shown;
      render();
    }
    if (opened) follow(goal);
  };
  // The hold may speak before it has been handed back: its first word waits.
  let said: HoldState = "before";
  let wired = false;
  const pin = holdSection(section, stick, WORKS_RUN, unit, (_, state) => {
    said = state;
    if (wired) enter(state);
  });
  wired = true;
  enter(said);
  gsap.ticker.add(step);
  const finger = (e: TouchEvent) => {
    touching = e.touches.length > 0;
    byTouch = true;
    pick = null;
    resuming = 0;
    // What was measured under the finger is the flick; the tail starts now.
    movedAt = performance.now();
  };
  const wheeled = () => { byTouch = false; pick = null; resuming = 0; };
  for (const t of ["touchstart", "touchend", "touchcancel"] as const) window.addEventListener(t, finger, { passive: true });
  window.addEventListener("wheel", wheeled, { passive: true });
  kills.push(() => {
    for (const t of ["touchstart", "touchend", "touchcancel"] as const) window.removeEventListener(t, finger);
    window.removeEventListener("wheel", wheeled);
  });

  // --- the hand on the reel -------------------------------------------------
  // Dragged left or right anywhere on the held layer (its links aside), the
  // reel follows the hand and, let go, snaps to a
  // project (owner, 2026-12-24). The page then stands where the scroll would
  // have put it for that project, so scrolling carries on from there; under
  // the hold that move cannot be seen.
  const grip = section.querySelector<HTMLElement>("[data-reeldrag]");
  const D = M.reel.drag;
  if (grip) {
    /** One project, in screen pixels: a short window scales the held layer down. */
    const stride = () => PITCH * unit() * (stick.getBoundingClientRect().width / Math.max(1, stick.offsetWidth));
    const onLink = (e: Event) => !!(e.target as Element | null)?.closest?.("a, button, [role='button']");
    const press = (e: PointerEvent) => {
      if (held || !e.isPrimary || e.button !== 0 || onLink(e)) return;
      const band = grip.getBoundingClientRect();
      if (band.top < 0 || band.bottom > window.innerHeight) return;
      held = { id: e.pointerId, x: e.clientX, from: shown, on: goal, moving: false, trail: [] };
    };
    const move = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      if (!held.moving) {
        if (Math.abs(e.clientX - held.x) < D.slop) return;
        held.moving = true;
        // A hand that comes before the row has opened opens it, quickly.
        if (!ready) {
          open();
          show.timeScale(3);
          ready = true;
        }
        // From here on, so the reel does not jump by the slop.
        held.x = e.clientX;
        held.from = shown;
        held.on = goal;
        speed = 0;
        pick = null;
        settle();
        stick.setPointerCapture(held.id);
        grip.setAttribute("data-held", "");
      }
      const at = held.from - (e.clientX - held.x) / stride();
      const inside = clampTo(at);
      shown = inside + (at - inside) * D.edge;
      const t = performance.now();
      held.trail.push({ t, at: shown });
      while (held.trail.length > 2 && t - held.trail[0].t > 80) held.trail.shift();
      place.at = shown;
      render();
      sound();
    };
    const drop = (e: PointerEvent) => {
      if (!held || e.pointerId !== held.id) return;
      const was = held;
      held = null;
      if (!was.moving) return;
      grip.removeAttribute("data-held");
      // A hand that stopped before letting go throws nothing.
      const a = was.trail[0];
      const z = was.trail[was.trail.length - 1];
      const t = performance.now();
      speed = a && z.t > a.t && t - z.t < 60 ? ((z.at - a.at) / (z.t - a.t)) * 1000 : 0;
      // The hand asks for a project long before the reel has gone half way to
      // it: `turn` px is enough for the next, `reach` counts a longer drag for
      // more. Thrown back the other way, it stays.
      const gone = shown - was.on + speed * D.throw;
      const asked = Math.abs(shown - was.from) * stride() >= D.turn || Math.abs(speed * D.throw) * stride() >= D.turn;
      const by = Math.max(1, Math.round(Math.abs(gone) * D.reach));
      const k = e.type === "pointercancel" || !asked ? was.on : clampTo(was.on + Math.sign(gone) * by);
      push = 0;
      keep(k);
      keptAt = 0;
      if (mode === "held") settlePage();
      else if (k !== was.on) {
        pick = { k, until: t + 1500 };
        glideTo(scrollOf(k), instant);
      }
    };
    // No text is selected and no picture dragged along with the reel.
    const still = (e: Event) => { if (!onLink(e)) e.preventDefault(); };
    // A trackpad swiped sideways is the same gesture: it scrolls the run, and
    // the snap does the rest. It never leaves the section.
    const swipe = (e: WheelEvent) => {
      if (mode !== "held" || e.ctrlKey || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      e.preventDefault();
      if (!ready || held?.moving) return;
      const from = aimOf();
      const to = from + e.deltaX * (e.deltaMode === 1 ? 40 : 1);
      nudge(Math.min(scrollOf(last), Math.max(scrollOf(0), to)) - from);
    };
    stick.addEventListener("pointerdown", press);
    stick.addEventListener("mousedown", still);
    stick.addEventListener("dragstart", still);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", drop);
    section.addEventListener("wheel", swipe, { passive: false });
    kills.push(() => {
      stick.removeEventListener("pointerdown", press);
      stick.removeEventListener("mousedown", still);
      stick.removeEventListener("dragstart", still);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", drop);
      section.removeEventListener("wheel", swipe);
      grip.removeAttribute("data-held");
    });
  }

  // The thumbnails breathe: each one drifts up and down a few pixels and
  // leans a degree or two, slowly and out of step with the others, like the
  // posters in the hero rather than prints pinned flat. Only while the
  // section is on screen, and not at all with motion turned down.
  if (!instant) {
    const k = (section.offsetWidth / unit() < 600 ? M.reel.float.phoneScale : 1) * unit();
    const phase = slots.map((_, i) => i * 1.9);
    const tau = Math.PI * 2;
    const breathe = () => {
      const t = gsap.ticker.time;
      slots.forEach((el, i) => {
        const ph = phase[i];
        gsap.set(el, {
          y: Math.sin((tau * t) / FLOAT.period + ph) * FLOAT.y * k,
          rotation: Math.sin((tau * t) / (FLOAT.period * 1.37) + ph * 0.7) * FLOAT.rot,
          rotationY: Math.sin((tau * t) / (FLOAT.period * 1.13) + ph * 1.3) * FLOAT.turn,
          transformPerspective: FLOAT.perspective * k,
        });
      });
    };
    let on = false;
    const seen = ScrollTrigger.create({
      trigger: section,
      start: "top bottom",
      end: "bottom top",
      onToggle: (st) => {
        if (st.isActive && !on) { gsap.ticker.add(breathe); on = true; }
        else if (!st.isActive && on) { gsap.ticker.remove(breathe); on = false; }
      },
    });
    kills.push(() => {
      seen.kill();
      gsap.ticker.remove(breathe);
      gsap.set(slots, { clearProps: "y,rotation,rotationY,transformPerspective" });
    });
  }

  kills.push(() => {
    gsap.ticker.remove(step);
    pin.kill();
  });
}

/** The opening, in seconds, beyond what the section's geometry declares. */
const OPENING = { rise: M.reel.rise } as const;

/** The thumbnails' breathing, in design pixels, degrees and seconds. */
const FLOAT = {
  y: M.reel.float.y,
  rot: M.reel.float.rotate,
  turn: M.reel.float.turn,
  period: M.reel.float.period,
  perspective: M.reel.float.perspective,
} as const;

/**
 * Services: the page stops, and the services run past it.
 *
 * The section is taller than what it draws by the length of the run, and the
 * layer it draws on is sticky: the hold is a real stretch of page, there in
 * the markup, and the browser does the holding (lib/hold.ts).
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
const SVC_LAG = {
  hold: M.services.holdLag,
  track: M.services.trackLag,
  fill: M.services.fillLag,
  spread: M.services.fillSpread,
} as const;

/** The mask's bottom edge sits a quarter em below the box; the type clears it. */
const SVC_BLEED = M.services.bleed;
/**
 * Far enough to carry a line past that lowered edge.
 *
 * The type is trimmed to cap height and baseline, so a line's box is smaller
 * than the ink in it: an ascender starts above the box and the edge now sits
 * a quarter em below it, and the smaller the type the larger both are as a
 * share of the box. This is the travel that clears the smallest line on the
 * page; on the biggest it is a long way past gone, which costs nothing.
 */
const SVC_SINK = M.services.sink;

/** When each piece of the intro starts leaving, as a share of the intro. */
const SVC_EXIT: readonly number[] = Object.values(M.services.exit);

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
const SVC_LINE = { step: M.services.lineStep, span: M.services.lineSpan } as const;

/**
 * The order a cluster comes in: words first, picture after.
 *
 * Each piece has its own share of the cluster's arrival — the scroll — and
 * its own lag behind it. The title's lines take the start of the arrival, the
 * paragraph's the middle, and the picture's mask the last part of it, opening
 * exactly as far as the page has been scrolled: stop half way and it stays
 * half open. The lags are a tenth of a second apart from piece to piece, so
 * on a quick scroll the three still land one after another.
 */
const SVC_ORDER = {
  /** where the picture starts opening, as a share of the arrival */
  shotFrom: M.services.shotFrom,
  /** time to catch the scroll, in seconds: title, then paragraph, then picture */
  lag: { title: M.services.titleLag, body: M.services.bodyLag, shot: M.services.shotLag },
  /** extra lag per line inside the title or the paragraph */
  perLine: M.services.perLine,
} as const;

/** How the next cards leave when the reader scrolls back to the headline. */
const SVC_REWIND = M.services.rewindLag;

/** The least pace a picture rolls up at on its way out, in whole pictures a second. */
const SHUT_PACE = 1.5;

/** Between Services' caption and the edge the columns' words go behind, design px. */
const CAPTION_AIR = 16;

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
      card: el.querySelector<HTMLElement>(".svcCard"),
      /** how much of the words is behind the caption's edge, design px */
      behind: 0,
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
      fill: arrival(pitchesOut(i)),
      /** each piece's own progress: the title's lines, the paragraph's, the picture */
      head: [] as number[],
      copyAt: [] as number[],
      open: 0,
      /**
       * The furthest this cluster has come, and the tallest its picture has
       * been. While the row is on its way a cluster only ever comes in:
       * scrolling back slides the row, and what has already shown stays as it
       * is. Back at the headline it goes (see `rewinding` in the hold).
       */
      peak: 0,
      keep: 0,
      tall: 0,
    };
  });
  // The frame's own state, to give back when the board is wired again (a
  // window that changes width): a card uncovered or a picture grown by the
  // last wiring would otherwise stand on the board as the default.
  const drawnAs = cols
    .flatMap((c) => [c.title, c.body, c.rule, c.shot, c.img])
    .filter((el): el is HTMLElement => !!el)
    .map((el) => ({ el, css: el.style.cssText }));
  const exits = [...section.querySelectorAll<HTMLElement>("[data-exit]")].map((el) => ({
    at: SVC_EXIT[Math.min(SVC_EXIT.length - 1, Number(el.dataset.exit) || 0)],
    el,
    mask: null as { shift: HTMLElement; done: Unmask } | null,
  }));

  const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
  const leave = gsap.parseEase(M.ease.leave);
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
   * The section itself cannot move either way: while it is held it is stuck.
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
      if (c.title) c.title.style.clipPath = "";
      // Title and paragraph are both cut into lines, and each line is given a
      // mask of its own. One call per piece, so the title's lines can be told
      // apart from the paragraph's: each has its own lag.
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
      // Every piece starts where the scroll already puts it: a cluster that
      // is on the board when the hold begins does not play its arrival again.
      c.head = c.heads.map((_, k) => lineAim(c.fill, k));
      c.copyAt = c.lines.map((_, k) => lineAim(c.fill, c.heads.length + k));
      c.open = shotAim(c.fill);
      c.peak = c.fill;
      c.keep = c.fill;
    });
  };

  /**
   * The next cards leaving, scrolled back towards the headline with the
   * section in view: a movement, never a cut. Once the section is out of the
   * window nothing moves any more: see `reset`.
   */
  let rewinding = false;

  /** A line's share of the arrival. */
  const lineAim = (fill: number, k: number) =>
    clamp01((fill - k * SVC_LINE.step) / SVC_LINE.span);
  /** The picture's share: the last part of the arrival, after the words. */
  const shotAim = (fill: number) =>
    clamp01((fill - SVC_ORDER.shotFrom) / (1 - SVC_ORDER.shotFrom));

  const paint = (intro: number, done: number) => {
    gsap.set(track, { x: -at * rem() / 16 });
    gsap.set(eyebrow, { x: Math.max(0, at - (SVC.x0 - SVC.home)) * rem() / 16 });
    // The caption stops at the left margin and the columns go on: their words
    // go behind an edge just past it instead of running over it. The phone's
    // caption stands above the titles and nothing meets it.
    if (G.visible > 1) {
      const u = rem() / 16;
      const edge = (eyebrow.offsetLeft + eyebrow.offsetWidth) / u + Math.max(0, at - (SVC.x0 - SVC.home)) + CAPTION_AIR;
      cols.forEach((c) => {
        const over = Math.max(0, edge - (SVC.x0 + c.i * SVC.pitch));
        const behind = Math.min(Math.round(over * 10) / 10, SVC.pitch);
        if (!c.card || behind === c.behind) return;
        c.behind = behind;
        c.card.style.clipPath = behind ? `inset(-2rem -4rem -2rem ${behind / 16}rem)` : "";
      });
    }

    exits.forEach((e) => {
      if (!e.mask) return;
      // Up behind its mask's top edge, as every text leaves (owner,
      // 2026-12-22: the intro used to sink downward, the one exit on the site
      // that went down). Scrolled back, it comes back down the way it went.
      gsap.set(e.mask.shift, { yPercent: -liftOf(e.mask.shift) * (leave(clamp01((intro - e.at) / (1 - e.at))) as number) });
    });

    // The rules wait for the headline: they draw in once its last piece sets
    // off, so nothing of the next card stands beside the headline at rest.
    const ruled = clamp01((intro - SVC_EXIT[SVC_EXIT.length - 1]) / (1 - SVC_EXIT[SVC_EXIT.length - 1]));

    cols.forEach((c) => {
      const u = pitchesOut(c.i, at);
      // Line `k` is up as far as its share has come: 0 behind the edge, 1
      // home. A waiting title is wholly behind it, like its paragraph: the
      // default state shows nothing of the next card (owner, 2026-12-24).
      c.heads.forEach((line, k) => {
        gsap.set(line, { yPercent: SVC_SINK * (1 - (c.head[k] ?? 0)) });
      });
      c.lines.forEach((line, k) => {
        gsap.set(line, { yPercent: SVC_SINK * (1 - (c.copyAt[k] ?? 0)) });
      });
      // The picture opens downward, as far as the scroll has brought it.
      // Any picture the section's entrance does not uncover is this track's:
      // on the desktop every column but the first, on the phone all of them.
      if (c.shotIn && !c.shotIn.hasAttribute("data-fig")) {
        const shut = 100 * (1 - c.open);
        gsap.set(c.shotIn, { clipPath: `inset(0% 0% ${shut < 0.05 ? 0 : shut.toFixed(2)}% 0%)` });
      }
      // Below a pixel and a half a picture is not a picture and a rule is not
      // a rule — it is one row of grey the frame does not have. The chase can
      // take a second to give back its last thousandth, so anything thinner
      // than that is closed now rather than then.
      if (!rewinding) {
        c.keep = Math.max(c.keep, c.fill);
        c.tall = Math.max(c.tall, shotHeight(u, c.keep, done));
      }
      const h = hairless(c.tall);
      if (c.shot) gsap.set(c.shot, { clipPath: `inset(0 0 ${shotShut(h)}% 0)` });
      if (c.img) gsap.set(c.img, { scale: shotZoom(h) });
      if (c.rule)
        gsap.set(c.rule, {
          scaleY: hairless(ruled * (SVC.ruleMin + (SVC.ruleMax - SVC.ruleMin) * c.keep)) / SVC.ruleMax,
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
    // The pieces chase the arrival itself, not the softened fill: the
    // picture's mask is the scroll, and the delays come from the lags alone.
    const near = (a: number, b: number) => Math.abs(a - b) <= 0.002;
    // Rewinding, a cluster follows the row back out instead of holding the
    // furthest it came, and the picture's window and the rule follow too.
    const talls = cols.map((c) => shotHeight(pitchesOut(c.i, at), c.fill, done));
    cols.forEach((c, k) => {
      c.peak = rewinding ? aims[k] : Math.max(c.peak, aims[k]);
      const a = c.peak;
      c.head.forEach((v, j) => { if (!near(v, lineAim(a, j))) chasing = true; });
      c.copyAt.forEach((v, j) => { if (!near(v, lineAim(a, c.heads.length + j))) chasing = true; });
      if (!near(c.open, shotAim(a))) chasing = true;
      if (rewinding && (!near(c.keep, c.fill) || Math.abs(c.tall - talls[k]) > 0.5)) chasing = true;
    });
    if (!chasing) rewinding = false;
    if (!chasing && !moved) return;
    moved = false;

    const dt = Math.min(0.05, gsap.ticker.deltaRatio(60) / 60);
    paint(clamp01(held / SVC.lead), done);
    if (!chasing) return;
    const chase = (lag: number) => 1 - Math.exp(-dt / lag);
    const ease = (lag: number) => chase(rewinding ? SVC_REWIND : lag);
    // The headline and the row answer the scroll at their own pace, also
    // while the clusters are on the slow way back.
    held += (reach - held) * chase(SVC_LAG.hold);
    at += (want - at) * chase(SVC_LAG.track);
    cols.forEach((c, k) => {
      c.fill += (aims[k] - c.fill) * ease(c.lag);
      if (rewinding) {
        c.keep += (c.fill - c.keep) * ease(SVC_REWIND);
        c.tall += (talls[k] - c.tall) * ease(SVC_REWIND);
      }
      const a = c.peak;
      c.head = c.head.map((v, j) => v + (lineAim(a, j) - v) * ease(SVC_ORDER.lag.title + j * SVC_ORDER.perLine));
      c.copyAt = c.copyAt.map(
        (v, j) => v + (lineAim(a, c.heads.length + j) - v) * ease(SVC_ORDER.lag.body + j * SVC_ORDER.perLine),
      );
      const was = c.open;
      c.open += (shotAim(a) - c.open) * ease(SVC_ORDER.lag.shot);
      // Going away, the last of a picture closes at a steady pace: on the lag
      // alone a sliver of it hung on beside the headline for most of a second.
      if (rewinding && shotAim(a) === 0) c.open = Math.max(0, Math.min(c.open, was - dt * SHUT_PACE));
    });
  };

  /**
   * Coming back up from Works.
   *
   * Services has two phases: the headline (Clients find me for…), then the
   * clusters. Coming down from About the reader gets both. Coming back up from
   * Works the reader gets the headline and goes straight on to About: no
   * sideways run, nothing sinking or closing on the way up. So once the
   * services have gone off the top of the window the hold is folded away —
   * the section is cut to what it draws, everything below it moves up by the
   * run, and the page is scrolled up by the same amount in the same frame, so
   * nothing on the screen moves. Once they have gone off the bottom of the
   * window again (the reader is back in About) the hold is put back, below the
   * window, where nothing on the screen can move either.
   *
   * `passed` is the reader having gone by, off the top: from then until the
   * section has left by the bottom it stands in its default, whatever the
   * scroll says, so a reader who turns back at once never meets the row
   * running backwards (owner, 2026-12-24). The fold may still be waiting for
   * the browser's own scroll to rest at that moment.
   */
  let passed = false;
  let raw = 0;
  let folded = false;
  const mapped = () => (folded || passed ? 0 : raw * SVC_RUN);
  // The sections after ExtraPoster sit in one layer (.afterFlight), so the
  // section's parent is no longer the stage. Shortening that layer instead of
  // the stage left the page a whole Services run taller than its last section:
  // an empty screen and a half under the Footer (owner, 2026-12-19).
  const layer = section.parentElement;
  const stage = section.closest<HTMLElement>(".stage") ?? layer;
  const grid = stage?.querySelector<HTMLElement>(":scope > img.grid") ?? null;
  const below = layer
    ? [...layer.querySelectorAll<HTMLElement>(":scope > [data-section]")].filter((el) => el.offsetTop > section.offsetTop)
    : [];
  const cut = `${SVC_RUN / 16}rem`;
  const touched = [section, stage, grid, ...below].filter((el): el is HTMLElement => !!el);
  // The style each element had before the fold is kept on the element itself,
  // so a board that is rewired while folded can never cut the run twice.
  const shorten = (el: HTMLElement | null | undefined, prop: "top" | "height") => {
    if (!el) return;
    if (!el.dataset.svcKeep) el.dataset.svcKeep = JSON.stringify({ top: el.style.top, height: el.style.height });
    const was = JSON.parse(el.dataset.svcKeep) as { top: string; height: string };
    el.style[prop] = `calc(${was[prop]} - ${cut})`;
  };
  const restore = () => {
    touched.forEach((el) => {
      if (!el.dataset.svcKeep) return;
      const was = JSON.parse(el.dataset.svcKeep) as { top: string; height: string };
      el.style.top = was.top;
      el.style.height = was.height;
      delete el.dataset.svcKeep;
    });
  };
  restore();
  let queued = false;
  let dead = false;
  /** How far the page is through the hold now, in px, and whether cutting it there shows. */
  const spent = () => {
    const pad = parseFloat(stick.style.top) || 0;
    const px = SVC_RUN * unit();
    const gone = Math.max(0, Math.min(px, pad - section.getBoundingClientRect().top));
    // What the next section draws, past its own empty top, must stay under the
    // window's edge when it is brought up to the held layer's foot.
    const air = Number((below[0]?.dataset.focus ?? "").split(",")[0]) || 0;
    const foot = pad + stick.offsetHeight + air * unit();
    return { gone, unseen: gone >= px - 0.5 || foot >= window.innerHeight };
  };
  const fold = (to: boolean) => {
    if (folded === to || queued) return;
    // Never from inside a ScrollTrigger callback: the refresh below re-reads
    // every trigger, this one included.
    queued = true;
    whenMovable(() => {
      queued = false;
      if (dead || folded === to) return;
      // Waited for the scroll to rest: the reader may have turned back meanwhile.
      if (to ? !passed || !spent().unseen : drawn().bottom <= 0) return;
      const px = SVC_RUN * unit();
      const y = window.scrollY; // read before the page gets shorter (shiftBy)
      const back = to ? spent().gone : px;
      folded = to;
      if (to) {
        shorten(section, "height");
        shorten(stage, "height");
        shorten(grid, "height");
        below.forEach((el) => shorten(el, "top"));
        // Up by the run (the part of it gone by), and a smooth-scroll glide
        // under way goes on from there.
        shiftBy(-back, y);
      } else {
        restore();
      }
      reach = mapped();
      moved = true;
      // This sets the scroll too (GSAP measures from 0 and puts it back).
      ScrollTrigger.refresh();
    }, () => !to && drawn().top < window.innerHeight); // coming in again: the hold must be there
  };

  /**
   * Put the hold back as it was, keeping the screen where it is. Also on the
   * way out of the page: the browser remembers the scroll as a number and
   * hands it back to a page laid out in full, so the number it keeps must be
   * the full page's.
   */
  const unfoldInPlace = () => {
    if (!folded) return;
    const px = SVC_RUN * unit();
    const above = drawn().bottom <= 0; // not when the reader is already back over it
    folded = false;
    restore();
    if (above) shiftBy(px);
  };
  window.addEventListener("pagehide", unfoldInPlace);
  window.addEventListener("beforeunload", unfoldInPlace);
  // Back from the browser's page cache, below the services: fold again.
  const back = (e: PageTransitionEvent) => {
    if (e.persisted && section.getBoundingClientRect().bottom <= 0) left(true);
  };
  window.addEventListener("pageshow", back);

  // The hold itself is CSS; see lib/hold.ts. This only reads how far it has run.
  /**
   * Back to the default, in one step, once the section is wholly out of the
   * window: nobody sees it happen, and whichever way and however fast the
   * reader comes back, it is the headline and the first card that they meet.
   * It used to run home on a clock of 1.1 s, which a quick turn back caught
   * in the middle (owner, 2026-12-24).
   */
  const reset = () => {
    if (!armed) return;
    rewinding = false;
    moved = false;
    reach = held = mapped();
    at = stepped(clamp01((held - SVC_OFF) / (SVC_TRAVEL * pace)) * SVC_TRAVEL);
    cols.forEach((c) => {
      c.fill = c.peak = c.keep = arrival(pitchesOut(c.i, at));
      c.head = c.heads.map((_, k) => lineAim(c.fill, k));
      c.copyAt = c.lines.map((_, k) => lineAim(c.fill, c.heads.length + k));
      c.open = shotAim(c.fill);
      c.tall = 0;
    });
    paint(clamp01(held / SVC.lead), 0);
  };

  /** Any of the held layer in the window. */
  const inView = () => {
    const r = stick.getBoundingClientRect();
    return r.height > 0 && r.bottom > 0 && r.top < window.innerHeight;
  };
  /**
   * Scrolled back to within this of the hold's start, the next cards leave.
   * On the desktop that is the row's last pitch home, so that they are gone
   * by the time the headline is back; a phone's go off the board's edge.
   */
  const HOME = SVC_OFF + (G.visible > 1 ? SVC.pitch * pace : 0);

  let mode: HoldState | "" = "";
  const pin = holdSection(section, stick, SVC_RUN, unit, (p, state) => {
    raw = p;
    const was = reach;
    reach = mapped();
    moved = true;
    if (reach > 0) arm();
    // Back at the headline the default state shows the first card only
    // (owner, 2026-12-24), so the others go back behind their edges and the
    // first picture back to its own height. Further in, or on the way down,
    // what has shown stays shown.
    if (reach <= SVC_OFF || (reach < was && reach <= HOME)) rewinding = armed;
    else if (reach !== was) rewinding = false;
    // Turned back before the hold could be folded away: as soon as it can be.
    if (passed && !folded && state !== "before") fold(true);
    if (state === mode) return;
    // Arriving from outside the hold — a jump, a reload — there is nothing to
    // catch up with: the section is simply where the page says it is. In the
    // reader's sight it catches up all the same, never a cut.
    if (state !== "held" && (mode === "" || !inView())) held = reach;
    mode = state;
  });

  gsap.ticker.add(step);

  // Gone from the screen means the services' drawn area is out of the window,
  // not the section's box to the last pixel: the frame keeps empty margins of
  // its own, and with About filling a desktop window a strip of that empty
  // edge can still be in view under it.
  const focus = (section.dataset.focus ?? "").split(",").map(Number);
  /** Wholly gone: off the top (the reader is in Works) or off the bottom (in About). */
  const left = (above: boolean) => {
    if (passed === above && folded === above && held === reach && !rewinding) return;
    passed = above;
    reset();
    fold(above);
  };
  /** Where the services' drawn area stands in the window. */
  const drawn = () => {
    const r = stick.getBoundingClientRect();
    const k = r.height / (stick.offsetHeight || 1);
    const u = unit();
    return focus.length === 2 ? { top: r.top + focus[0] * u * k, bottom: r.top + focus[1] * u * k } : { top: r.top, bottom: r.bottom };
  };
  /**
   * Where the lowest ink of the default state stands in the window: the
   * bio's last lines hang below the drawn area, and they must not come back
   * in the reader's sight. Under them the layer is empty, and that strip can
   * stay in a tall window for as long as Works is held.
   */
  const inkFoot = () => {
    const r = stick.getBoundingClientRect();
    const foot = Math.max(...exits.map((e) => e.el.offsetTop + e.el.offsetHeight)) + 6 * unit();
    return r.top + foot * (r.height / (stick.offsetHeight || 1));
  };
  const gone = () => {
    // A board that is not shown has no boxes to measure.
    if (!stick.getBoundingClientRect().height || !stick.offsetHeight) return;
    const { top, bottom } = drawn();
    const ih = window.innerHeight;
    const seen = Math.max(0, Math.min(ih, bottom) - Math.max(0, top));
    if (seen > 0) return;
    if (bottom > 0) left(false);
    else if (inkFoot() <= 0) left(true);
  };
  const away = ScrollTrigger.create({
    trigger: section,
    start: "top bottom",
    end: "bottom top",
    onUpdate: gone,
    onLeave: () => left(true),
    onLeaveBack: () => left(false),
    // A reload or a jump that lands below the services.
    onRefresh: (self) => { if (self.progress >= 1 && !folded && stick.offsetHeight) left(true); },
  });

  kills.push(() => {
    dead = true;
    gsap.ticker.remove(step);
    away.kill();
    pin.kill();
    unfoldInPlace();
    window.removeEventListener("pagehide", unfoldInPlace);
    window.removeEventListener("beforeunload", unfoldInPlace);
    window.removeEventListener("pageshow", back);
    exits.forEach((e) => e.mask?.done());
    cols.forEach((c) => {
      c.undo.forEach((u) => u());
      if (c.shotIn && !c.shotIn.hasAttribute("data-fig")) gsap.set(c.shotIn, { clipPath: "inset(0% 0% 100% 0%)" });
    });
    gsap.set([track, eyebrow], { clearProps: "transform" });
    cols.forEach((c) => { if (c.card) c.card.style.clipPath = ""; });
    drawnAs.forEach(({ el, css }) => { gsap.killTweensOf(el); gsap.set(el, { clearProps: "all" }); el.style.cssText = css; });
  });
}

/**
 * The photograph tilts towards the pointer.
 *
 * Measured off the Framer site the brief points at: a plane under an 850px
 * perspective, turning about four degrees across and six and a half degrees up
 * and down as the pointer crosses it, and receding a little as it goes — the
 * card leans into whichever corner the hand is in, then springs flat when the
 * hand leaves. Nothing moves at rest, so the frame is still the frame.
 */
const TILT = {
  perspective: M.tilt.perspective,
  degX: M.tilt.x,
  degY: M.tilt.y,
  sink: M.tilt.sink,
  ease: M.tilt.follow,
};

function photoTilt(section: HTMLElement, kills: Kill[]) {
  const plane = section.querySelector<HTMLElement>("[data-tilt]");
  if (!plane) return;

  gsap.set(plane, { transformPerspective: TILT.perspective, transformStyle: "preserve-3d" });
  const to = (p: string) => gsap.quickTo(plane, p, { duration: TILT.ease, ease: M.ease.out });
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

  // A finger is a pointer too, but it never leaves: it lifts, or the page
  // takes it over to scroll. Either way the card goes back to rest.
  const ends = ["pointerleave", "pointerup", "pointercancel"] as const;
  section.addEventListener("pointermove", aim);
  ends.forEach((e) => section.addEventListener(e, rest));
  kills.push(() => {
    section.removeEventListener("pointermove", aim);
    ends.forEach((e) => section.removeEventListener(e, rest));
    gsap.set(plane, { clearProps: "transform,transformPerspective,transformStyle" });
  });
}

export function wireBoard(root: HTMLElement, opts: { reduced?: boolean } = {}): Kill {
  const kills: Kill[] = [];
  readUnit();
  ScrollTrigger.addEventListener("refreshInit", readUnit);
  kills.push(() => ScrollTrigger.removeEventListener("refreshInit", readUnit));

  root.querySelectorAll<HTMLElement>("[data-section]").forEach((section) => {
    // With motion turned down nothing arrives, drifts or leans — but the two
    // sections that hold the page still have to run, because that is the only
    // way to their content: five of the six projects, and every service on a
    // phone. They follow the scroll and nothing else moves.
    if (opts.reduced) {
      reel(section, kills, true);
      serviceTrack(section, () => {}, kills);
      return;
    }
    if (section.dataset.section !== "hero") {
      const ent = entrance(section, kills);
      cardRail(section, kills);
      reel(section, kills);
      serviceTrack(section, ent.finish, kills);
      photoTilt(section, kills);
    }
    depth(section, kills);
    drift(section, kills);
  });

  ScrollTrigger.refresh();

  return () => {
    kills.forEach((k) => k());
  };
}
