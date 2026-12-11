"use client";

import gsap from "gsap";
import { maskUp, type Unmask } from "./maskup";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { BEAT, DUR, EASE, STAGGER } from "./motion";
import { PITCH, SMALL } from "@/components/sections/Works";
import { RAIL_PERIOD } from "@/components/sections/Lively";
import { SVC, SVC_RUN, SVC_TRAVEL, arrival, pitchesOut, shotHeight, shotShut, shotZoom } from "@/components/sections/Services";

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
    scrollTrigger: { trigger: section, start: ENTER, once: true },
    onComplete: settle,
  });

  /**
   * Everything the reel owns is the reel's business, and the rail's repeat
   * copies are not read by anyone, so the entrance leaves both alone.
   */
  const pick = (sel: string) =>
    [...section.querySelectorAll<HTMLElement>(sel)].filter(
      (el) =>
        !el.closest("[data-rowitem]") &&
        !el.closest("[data-queue]") &&
        !el.closest('[data-cardslot][aria-hidden="true"]'),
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
    settle();
  });

  /** Put the entrance to bed now, wherever it had got to. */
  return () => {
    tl.progress(1);
    settle();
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
const SVC_LAG = { track: 0.12, fill: 0.44, spread: 0.1 } as const;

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

function serviceTrack(section: HTMLElement, finishEntrance: () => void, kills: Kill[]) {
  const stick = section.querySelector<HTMLElement>("[data-stick]");
  const track = section.querySelector<HTMLElement>("[data-track]");
  const eyebrow = section.querySelector<HTMLElement>("[data-eyebrow]");
  if (!stick || !track || !eyebrow) return;

  const cols = [...section.querySelectorAll<HTMLElement>("[data-col]")].map((el) => {
    const i = Number(el.dataset.col);
    return {
      i,
      lag: SVC_LAG.fill + (i % 3) * SVC_LAG.spread,
      rule: el.querySelector<HTMLElement>("[data-rule]"),
      title: el.querySelector<HTMLElement>("[data-title]"),
      shot: el.querySelector<HTMLElement>("[data-shot]"),
      img: el.querySelector<HTMLElement>("[data-img]"),
      body: el.querySelector<HTMLElement>("[data-body]"),
      mask: null as { shift: HTMLElement; done: Unmask } | null,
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

  /** Where the run is read from: how far the section has been held. */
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
      if (!c.body) return;
      c.body.style.clipPath = "";
      c.mask = maskUp(c.body, SVC_BLEED);
      gsap.set(c.mask.shift, { yPercent: (1 - c.fill) * SVC_SINK });
    });
  };

  const paint = (intro: number) => {
    gsap.set(track, { x: -at * rem() / 16 });
    gsap.set(eyebrow, { x: Math.max(0, at - (SVC.x0 - SVC.home)) * rem() / 16 });

    exits.forEach((e) => {
      if (!e.mask) return;
      gsap.set(e.mask.shift, { yPercent: SVC_SINK * (leave(clamp01((intro - e.at) / (1 - e.at))) as number) });
    });

    cols.forEach((c) => {
      const u = pitchesOut(c.i, at);
      if (c.title) gsap.set(c.title, { opacity: 0.2 + 0.8 * c.fill });
      if (c.mask) gsap.set(c.mask.shift, { yPercent: (1 - c.fill) * SVC_SINK });
      // Below a pixel and a half a picture is not a picture and a rule is not
      // a rule — it is one row of grey the frame does not have. The chase can
      // take a second to give back its last thousandth, so anything thinner
      // than that is closed now rather than then.
      const h = hairless(shotHeight(u, c.fill));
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
    const want = clamp01((held - SVC.lead) / SVC_TRAVEL) * SVC_TRAVEL;
    const done = clamp01((held - SVC.lead - SVC_TRAVEL) / SVC.tail);

    // A chase that is asked to stop short of its mark leaves a thousandth of
    // a column behind, and a thousandth of a picture is still a line of
    // pixels. Inside the last thousandth the value is simply given its mark,
    // which is what lets the section come to a complete standstill.
    let chasing = false;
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
    paint(clamp01(held / SVC.lead));
    if (!chasing) return;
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
    pad = Math.max(0, (window.innerHeight - section.offsetHeight) / 2);
    lead = section.getBoundingClientRect().left;
  };
  const latch = () => {
    gsap.set(stick, { clearProps: "transform" });
    stick.style.position = "fixed";
    stick.style.left = `${lead}px`;
    stick.style.top = `${pad}px`;
    stick.style.width = "90rem";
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
    held = want === "after" ? SVC_RUN : 0;
    moved = true;
    park(want === "after" ? 1 : 0);
  };

  const hold = (p: number) => {
    held = p * SVC_RUN;
    moved = true;
    if (held > 0) arm();
  };

  measure();
  pin = ScrollTrigger.create({
    trigger: section,
    // Short viewports take the section from the top; tall ones centre it, so
    // the next section never looks in over the bottom edge while it runs.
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
    cols.forEach((c) => c.mask?.done());
    mode = "";
    park(0);
    gsap.set([stick, track, eyebrow], { clearProps: "transform" });
  });
}

/**
 * The room Services holds on to.
 *
 * The board is laid out in rem, so the stretch is written in rem too and
 * survives a resize without being recomputed.
 */
function makeRoom(root: HTMLElement, run: number): Kill {
  const stage = root.querySelector<HTMLElement>(".stage");
  const section = root.querySelector<HTMLElement>('[data-section="services"]');
  if (!stage || !section || run <= 0) return () => {};

  const all = [...root.querySelectorAll<HTMLElement>("[data-section]")];
  const after = all.slice(all.indexOf(section) + 1);
  const grid = root.querySelector<HTMLElement>(".grid");
  const wasStage = stage.style.height;
  const wasGrid = grid?.style.height ?? "";
  const tall = `${(parseFloat(wasStage) || 0) + run / 16}rem`;

  stage.style.height = tall;
  if (grid) grid.style.height = tall;
  gsap.set(after, { y: `${run / 16}rem` });

  return () => {
    stage.style.height = wasStage;
    if (grid) grid.style.height = wasGrid;
    gsap.set(after, { clearProps: "transform" });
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

  // The board grows before anything is measured, so every trigger below is
  // built against the layout the page will actually have.
  kills.push(makeRoom(root, SVC_RUN));

  root.querySelectorAll<HTMLElement>("[data-section]").forEach((section) => {
    if (section.dataset.section !== "hero") {
      const finishEntrance = entrance(section, kills);
      cardRail(section, kills);
      reel(section, kills);
      serviceTrack(section, finishEntrance, kills);
      photoTilt(section, kills);
    }
    depth(section, kills);
  });

  ScrollTrigger.refresh();

  return () => {
    kills.forEach((k) => k());
  };
}
