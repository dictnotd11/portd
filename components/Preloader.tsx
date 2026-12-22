"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import gsap from "gsap";
import { posters } from "@/lib/content";
import { flyTrains } from "@/lib/trains";
import { loadArt } from "@/lib/art";
import { markArrived } from "@/lib/arrival";
import { pinkyReady } from "@/lib/pinky";
import { PHONE_PATH, type PosterPath } from "@/lib/posters";
import { fontsReady } from "@/lib/fonts";
import { liftOf, maskUp } from "@/lib/maskup";
import { r } from "@/lib/px";
import { BREAKPOINT } from "@/lib/board";
import { tokens } from "@/lib/tokens";
import { DUR, EASE } from "@/lib/motion";
import { ART_MID, BODY_D, EYE, GLINT, PUPIL, SHADOW } from "@/lib/pinkyArt";
import { jumpTo } from "@/lib/smoothScroll";

const M = tokens.motion;
const P = M.preloader;

/**
 * The preloader: the home page's first open in a visit, desktop board.
 *
 * Figma Port 2028 › Preloader, scenes 4–7 (the owner's storyboard). Scenes
 * 1–3, the close-up rise and the hello copy, were cut (owner, 2026-12-18).
 *  4  A hole opens on the Hero.
 *  5  She waits in it until the Rive file has drawn.
 *  6  She jumps out, turning round once; two trains of posters follow her
 *     out and fly into a gathering point under the bottom edge.
 *  7  She lands exactly where the Hero draws her, as the last poster goes
 *     under. The Rive file is under this drawing at that moment, so the
 *     overlay goes and nothing moves; the page's own motion starts
 *     (lib/arrival.ts) and the Hero's posters burst out.
 *
 * Every pose below is the centre of Pinky's 163 × 154.634 asset box on the
 * board (see Geo below), the turn and the scale.
 */

type Pose = { x: number; y: number; turn: number; k: number };

const at = (x: number, y: number, k = 1): Pose => ({ x, y, turn: 0, k });
/**
 * The two boards (owner, 2026-12-19: the preloader on the phone too). Every
 * place below is on that board's own design pixels, written as rem like the
 * rest of the site, so it scales with the board. The phone has no frame of
 * its own: the desktop scenes fitted round the phone Hero's Pinky (127, 278,
 * 138.2 wide), its (dict) and its posters' arc.
 */
type Pt = [number, number];
type Geo = {
  board: { w: number; h: number };
  K: number; // her scale on this board
  REST: { x: number; y: number }; // = the Hero's Pinky
  POSE: { under: Pose; peek: Pose; jump: Pose; rest: Pose };
  HOLE: { cx: number; cy: number; rx: number; ry: number; rxOut: number; ryOut: number };
  HOLE_CLIP: string;
  LEFT: Pt[];
  RIGHT: Pt[];
  /** The trains' sheets against the desktop's, and the lens they are seen through. */
  sheet: number;
  focal: number;
  /** The count's box: right and top, measured so the figures' tops meet the
   *  (dict)'s and the last swash ends on the margin; its type class. */
  count: { right: number; top: number; cls: string };
  /** (dict), exactly as the Hero sets it on this board. */
  dict: { left: number; top: number; cls: string; color: string };
};
const geoOf = (pinky: { left: number; top: number; width: number }, rest: Omit<Geo, "K" | "REST" | "POSE" | "HOLE" | "HOLE_CLIP">): Geo => {
  const K = pinky.width / 163;
  const REST = { x: pinky.left + ART_MID.x * K, y: pinky.top + ART_MID.y * K };
  // The hole sits under her feet: 204 × 34 for the desktop's 163-wide Pinky.
  const HOLE = { cx: REST.x - 0.5 * K, cy: REST.y + 56.7 * K, rx: 102 * K, ry: 17 * K, rxOut: 67 * K, ryOut: 11 * K };
  return {
    ...rest,
    K,
    REST,
    POSE: {
      under: at(REST.x, REST.y + 230 * K, K), // inside the hole
      // Up out of the hole just far enough for her whole eye to show over its mouth.
      peek: at(REST.x, REST.y + 55 * K, K),
      // Her apex: 140 above her landing on the desktop (owner, 2026-12-18).
      jump: at(REST.x, REST.y - 140 * K, K),
      rest: at(REST.x, REST.y, K),
    },
    HOLE,
    // Everything above the hole's middle, and the hole's lower half: a Pinky in
    // the hole shows above its mouth and over its dark, not under the floor.
    HOLE_CLIP: `M-2000 -2000H${rest.board.w + 2000}V${HOLE.cy}H${HOLE.cx + HOLE.rx}A${HOLE.rx} ${HOLE.ry} 0 0 1 ${HOLE.cx - HOLE.rx} ${HOLE.cy}H-2000Z`,
  };
};
/** Where a deck's laps start under the board: its arc at 6% (Posters.tsx, the burst). */
const gatherOf = (path: PosterPath): Pt => {
  const { cx, cy, r: rad, from, to } = path.arc;
  const t = ((from + (to - from) * 0.06) * Math.PI) / 180;
  return [cx + rad * Math.cos(t), cy + rad * Math.sin(t)];
};
/**
 * The two trains (owner, 2026-12-18; canvas A2). As she leaves the hole,
 * three sheets follow her out on each side, nose to tail on one path: up
 * round past her head, out in front of the screen, and down into one
 * gathering point under the bottom edge, on the Hero deck's own arc, so on
 * her landing the Hero's posters shoot out of the same place.
 */
const DESK: Geo = (() => {
  const g = geoOf({ left: 639, top: 243, width: 163 }, {
    board: { w: 1440, h: 800 },
    LEFT: [], RIGHT: [],
    sheet: 1, focal: 1800,
    // Figma 48:3215: the 1's top at 42, the last figure's swash ending at 1376.
    count: { right: 71, top: -3, cls: "t d237" },
    dict: { left: 64, top: 41, cls: "t d60 d60i", color: "var(--color-purple)" },
  });
  const G: Pt = [672, 925];
  g.LEFT = [[g.HOLE.cx, g.HOLE.cy], [300, -330], [-330, 560], G];
  g.RIGHT = [[g.HOLE.cx, g.HOLE.cy], [1140, -330], [1770, 560], G];
  return g;
})();
const PHONE: Geo = (() => {
  const g = geoOf({ left: 127, top: 278, width: 138.2 }, {
    board: { w: 390, h: PHONE_PATH.board.h },
    LEFT: [], RIGHT: [],
    sheet: 0.5, focal: 900,
    // m120's figures: tops meet the (dict)'s at 24, the swash ends on the 24 margin.
    count: { right: 27.5, top: 24 - 0.19 * 120, cls: "mt m120" },
    dict: { left: 24, top: 24, cls: "mt mi37", color: "var(--color-plum)" },
  });
  const G = gatherOf(PHONE_PATH);
  const { cx, cy } = g.HOLE;
  // The desktop's paths narrowed to the phone: out past the sides, up over her
  // head, and down to the gathering point at the bottom left.
  g.LEFT = [[cx, cy], [cx - 115, cy - 425], [cx - 285, cy + 110], G];
  g.RIGHT = [[cx, cy], [cx + 115, cy - 425], [cx + 285, cy + 110], G];
  return g;
})();
/**
 * Her feet, in asset units: squash and stretch happen about them, so she
 * flattens onto the ground and grows up from it instead of shrinking into her
 * middle. Volume is kept roughly: wider means shorter.
 */
const FOOT = { x: 79, y: 144 };
const EYE_MID = { x: EYE.cx, y: EYE.cy };

/**
 * The turnaround (owner, 2026-12-18): as she jumps out of the hole she spins
 * once about her upright axis. Drawn flat, a turn is told by the eye: it
 * slides across her face and narrows towards the edge, goes round the back
 * (hidden) and comes in from the other side, while she slims a touch side on.
 * Two streaks sweep across her front with the turn, for the swoosh.
 */
const SPIN_R = 58; // how far the eye slides from her middle, side on (asset units)
const SWOOSH = [
  { d: "M-22 108 A103.5 20 0 0 0 185 108", len: 330 },
  { d: "M2 62 A79.5 15 0 0 0 161 62", len: 254 },
];

const TRAIN = 3;
/** Sheet k of side s: the lead of each train is drawn last, over the rest. */
const SHEETS = [2, 1, 0].flatMap((k) => [{ k, side: -1 }, { k, side: 1 }]);

/** Where the pupil looks while she peeks (asset units, from its place at rest). */
const LOOK = { left: { x: -9, y: -3 }, right: { x: 9, y: -3 } };

type State = Pose & { dy: number; sx: number; sy: number; skew: number; wide?: number };
const poseAttr = (p: State) =>
  `translate(${p.x} ${p.y + p.dy}) rotate(${p.turn}) scale(${p.k}) translate(${-ART_MID.x} ${-ART_MID.y}) ` +
  `translate(${FOOT.x} ${FOOT.y}) skewX(${p.skew}) scale(${p.sx * (p.wide ?? 1)} ${p.sy}) translate(${-FOOT.x} ${-FOOT.y})`;

/**
 * The loading count (owner, 2026-12-18; Figma 44:2790), top right. It marks
 * how much of the home page has really loaded (owner, 2026-12-18): 00 from
 * the first paint, then the true share of what the page needs (the type, the
 * Rive Pinky, every poster picture, the page's own load), and the page waits
 * for 100. The count goes into its mask the moment it reads 100.
 *
 * Each digit is its own column behind its own mask, exactly as tall as the
 * line. When the number goes up, a column whose digit changes pushes it up
 * and out while the next comes up from just under the mask, each column a
 * little after the one on its left, on a quintic ease out. Steady:
 *   · a column is as wide as its digit, and its width eases from the old
 *     digit's to the new one's with the same ease, so nothing beside it
 *     jumps when a narrow 1 and a wide 0 trade places;
 *   · a change never starts before the last one has finished, so a column is
 *     never sent two ways at once.
 */
const COUNT_EASE = "power4.out"; // quintic, out: no creep before a digit leaves (owner: no bounce)
/** How far a digit travels, in em: from just under the mask to its place.
 *  The figures' ink sits between 0.19 and 0.81 em of the line, and the mask
 *  is cut to that (globals.css), so 0.68 em takes a digit just out of it. */
const TRAVEL = 0.68;

function countOf(box: HTMLElement, tweens: gsap.core.Animation[]) {
  const widths = new Map<string, number>();
  const widthOf = (d: string) => {
    let w = widths.get(d);
    if (w === undefined) {
      const probe = document.createElement("span");
      probe.className = "preloader__digit";
      probe.style.visibility = "hidden";
      probe.textContent = d;
      box.append(probe);
      w = probe.getBoundingClientRect().width;
      probe.remove();
      widths.set(d, w);
    }
    return w;
  };
  type Col = { el: HTMLSpanElement; cur: HTMLSpanElement | null; d: string };
  // The first paint's columns (00, from the markup): sized from their digit,
  // which is then placed like any other.
  const cols: Col[] = [...box.querySelectorAll<HTMLSpanElement>(".preloader__col")].map((el) => {
    const cur = el.querySelector<HTMLSpanElement>(".preloader__digit");
    const d = cur?.textContent ?? "";
    el.style.width = `${widthOf(d)}px`;
    cur?.classList.remove("is-flow");
    return { el, cur, d };
  });
  let busy = 0; // when the last change ends, performance.now() seconds
  const now = () => performance.now() / 1000;
  const schedule = (span: number) => {
    const start = Math.max(now(), busy);
    busy = start + span;
    return start - now();
  };

  /** Pushes the count to `text`; resolves when it stands there. */
  const to = (text: string) =>
    new Promise<void>((done) => {
      while (cols.length < text.length) {
        const el = document.createElement("span");
        el.className = "preloader__col";
        el.style.width = "0px";
        box.prepend(el);
        cols.unshift({ el, cur: null, d: "" });
      }
      const padded = text.padStart(cols.length, " ");
      const span = P.count + P.countStagger * Math.max(0, cols.length - 1);
      const delay = schedule(span);
      const tl = gsap.timeline({ delay, onComplete: () => done() });
      tweens.push(tl);
      // Every column moves on every change, the same move each time (owner,
      // 2026-12-19: a change that moved only some columns read as uneven); a
      // digit that stays is pushed out and comes back up like any other.
      cols.forEach((c, i) => {
        const d = padded[i].trim();
        if (!d && !c.d) return;
        const t = i * P.countStagger;
        const prev = c.cur;
        const next = d ? document.createElement("span") : null;
        if (next) {
          next.className = "preloader__digit";
          next.textContent = d;
          tl.call(() => { gsap.set(next, { y: `${TRAVEL}em` }); c.el.append(next); }, [], t);
          tl.to(next, { y: 0, duration: P.count, ease: COUNT_EASE }, t);
        }
        if (prev) tl.to(prev, { y: `-${TRAVEL}em`, duration: P.count, ease: COUNT_EASE, onComplete: () => prev.remove() }, t);
        tl.to(c.el, { width: d ? widthOf(d) : 0, duration: P.count, ease: COUNT_EASE }, t);
        c.cur = next;
        c.d = d;
      });
      tl.to({}, { duration: 0 });
    });

  /** Pushes every digit up and out; resolves the moment the last one is out
   *  of sight behind its mask (half way through its move on the quintic ease
   *  out it has gone 94%, past the mask), not when the move ends. */
  const out = () =>
    new Promise<void>((done) => {
      const last = P.countStagger * Math.max(0, cols.length - 1);
      const delay = schedule(P.count + last);
      const tl = gsap.timeline({ delay });
      tweens.push(tl);
      cols.forEach((c, i) => {
        if (c.cur) tl.to(c.cur, { y: `-${TRAVEL}em`, duration: P.count, ease: COUNT_EASE }, i * P.countStagger);
      });
      tl.call(() => done(), [], last + P.count * 0.5);
    });
  /** Follows a changing value: each change waits for the one before, and
   *  only the newest value is pushed (no queue of stale numbers). */
  let shown = "00";
  let wanted = "00";
  let running = false;
  const pump = () => {
    if (running || wanted === shown) return;
    running = true;
    const next = wanted;
    void to(next).then(() => {
      shown = next;
      running = false;
      pump();
    });
  };
  const show = (text: string) => {
    wanted = text;
    pump();
  };
  /** Resolves once the count stands on the last value asked for. */
  const settled = () =>
    new Promise<void>((done) => {
      const check = () => (!running && shown === wanted ? done() : window.setTimeout(check, 30));
      check();
    });
  return { to, out, show, settled };
}

export default function Preloader({ board = "desk" }: { board?: "desk" | "phone" }) {
  const G = board === "phone" ? PHONE : DESK;
  const { POSE, HOLE } = G;
  const START: State = { ...POSE.under, dy: 0, sx: 1, sy: 1, skew: 0 };
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<SVGGElement>(null);
  const pupil = useRef<SVGGElement>(null);
  const eye = useRef<SVGGElement>(null);
  const shadow = useRef<SVGGElement>(null);
  const hole = useRef<SVGEllipseElement>(null);
  const holeGroup = useRef<SVGGElement>(null);
  const sheetsCanvas = useRef<HTMLCanvasElement>(null);
  const countEl = useRef<HTMLDivElement>(null);
  const holeOpen = useRef<SVGGElement>(null);
  const dictEl = useRef<HTMLParagraphElement>(null);
  const boardEl = useRef<HTMLDivElement>(null);
  const occluder = useRef<SVGRectElement>(null);
  const swoosh = useRef<SVGGElement>(null);

  useEffect(() => {
    // Both boards are in the page; only the one on screen runs (globals.css
    // shows one of them by the breakpoint).
    if (window.matchMedia(`(min-width: ${BREAKPOINT}px)`).matches !== (board === "desk")) return;
    const el = root.current;
    const html = document.documentElement;
    if (!el || !html.classList.contains("preloading")) return;
    el.classList.add("live");
    jumpTo(0);

    let killed = false;
    const tweens: gsap.core.Animation[] = [];
    const undo: (() => void)[] = [];


    // One state the tweens move; the SVG is written from it every frame.
    const st = { ...START, lx: 0, ly: 0, shadow: 0, blink: 1, spin: 0, streak: 0 };
    const draw = () => {
      body.current?.setAttribute("transform", poseAttr(st));
      pupil.current?.setAttribute("transform", `translate(${st.lx} ${st.ly})`);
      const a = st.spin * Math.PI * 2;
      const face = Math.cos(a);
      st.wide = 0.93 + 0.07 * Math.abs(face);
      body.current?.setAttribute("transform", poseAttr(st));
      eye.current?.setAttribute("visibility", face > 0.03 ? "visible" : "hidden");
      eye.current?.setAttribute(
        "transform",
        `translate(${EYE_MID.x + SPIN_R * Math.sin(a)} ${EYE_MID.y}) scale(${Math.max(0.03, face)} ${st.blink}) translate(${-EYE_MID.x} ${-EYE_MID.y})`,
      );
      swoosh.current?.querySelectorAll("path").forEach((el, i) => {
        const { len } = SWOOSH[i];
        const t = Math.min(1, Math.max(0, st.streak * 1.15 - i * 0.15));
        el.setAttribute("opacity", String(0.85 * Math.sin(Math.PI * t)));
        // The streak runs along her front with the turn, left to right.
        el.setAttribute("stroke-dashoffset", String(len * (0.35 - 1.35 * t)));
      });
      shadow.current?.setAttribute(
        "transform",
        `translate(${SHADOW.cx} ${SHADOW.cy}) scale(${st.shadow}) translate(${-SHADOW.cx} ${-SHADOW.cy})`,
      );
    };
    /** A tween of the state that redraws as it goes. */
    const v = (vars: gsap.TweenVars): gsap.TweenVars => ({ onUpdate: draw, ...vars });
    draw();

    /** The landing: the overlay's ground goes and the page's motion starts at
     *  once, while her drawing finishes its squash over the Rive Pinky (kept
     *  hidden under it until then). */
    /** Touchdown: the overlay's ground goes, her drawing stands over the
     *  Rive Pinky (kept hidden under it). The page is shown but still waits. */
    let touched = false;
    const touchdown = () => {
      if (touched) return;
      touched = true;
      el.classList.add("landed");
      html.classList.add("pinkyHandover");
    };
    /** The page's own motion starts: the Hero's type, and its posters burst
     *  out of the gathering point (owner, 2026-12-18: only once the count has
     *  gone, motion.preloader.handoff later). */
    let landed = false;
    const land = () => {
      touchdown();
      if (landed) return;
      landed = true;
      html.classList.remove("preloading");
      markArrived();
    };
    let stopTrains = () => {};
    const finish = () => {
      if (killed) return;
      killed = true;
      stopTrains();
      land();
      undo.forEach((u) => u());
      el.classList.remove("live", "landed");
      html.classList.remove("pinkyHandover");
    };

    const run = async () => {
      // Scenes 1–3 are cut (owner, 2026-12-18: the rise and the hello were
      // more than the preloader needs). It opens on the Hero with the hole and
      // the count at 00, both from the very first paint (CSS, globals.css), so
      // nothing waits for the script (owner, 2026-12-18: no second of nothing
      // first); she comes out of the hole as soon as she can.
      Object.assign(st, POSE.under, { dy: 0, sx: 1, sy: 1, lx: 0, ly: 0 });
      draw();
      const count = countOf(countEl.current!, tweens);
      // What the home page needs before it is shown, each with a weight: the
      // type, the Rive Pinky, every poster picture, and the page's own load
      // (scripts, styles, the pictures in it). The count shows the true share
      // done; the Hero waits for all of it.
      let done = 0;
      let total = 0;
      const report = () => count.show(done >= total ? "100" : String(Math.min(99, Math.floor((100 * done) / total))).padStart(2, "0"));
      const capped = <T,>(p: Promise<T>) => Promise.race([p, new Promise((r) => setTimeout(r, P.wait * 1000))]);
      const track = (p: Promise<unknown>, weight = 1) => {
        total += weight;
        return capped(p).catch(() => {}).finally(() => { done += weight; if (!killed) report(); });
      };
      const pageLoaded = new Promise<void>((r) => (document.readyState === "complete" ? r() : window.addEventListener("load", () => r(), { once: true })));
      const loading = Promise.all([
        track(fontsReady()),
        track(pinkyReady(), 2),
        ...posters.filter((p) => p.image).map((p) => track(loadArt(p.image).img.decode())),
        track(pageLoaded, 2),
      ]);
      // The moment the count reads 100 it goes into its mask (owner,
      // 2026-12-19), even while she is still in the air.
      const gone = loading.then(() => count.settled()).then(() => (killed ? undefined : count.out()));
      // (dict) is type: it is set behind its mask once the fonts are in, which
      // nothing else waits for.
      const dictReady = fontsReady().then(() => {
        if (killed) return null;
        const dict = maskUp(dictEl.current!, M.mask.bleed);
        undo.push(() => dict.done());
        gsap.set(dict.shift, { yPercent: liftOf(dict.shift) });
        dictEl.current!.style.visibility = "";
        return dict;
      });

      // Once the hole has opened (its CSS animation) she comes up. The Rive
      // Pinky is only needed where she lands, so nothing waits for it here:
      // the overlay waits for it at the very end instead.
      const opening = holeOpen.current?.getAnimations?.()[0];
      if (opening) await opening.finished.catch(() => {});
      if (killed) return;

      // Scene 5 (owner, 2026-12-18): she comes up a little, looks left, then
      // right, then at the reader, and jumps. All of it takes motion.preloader.peek.
      const peek = gsap.timeline();
      tweens.push(peek);
      // Up quickly, then the looks take their time: left, right, front.
      peek.to(st, v({ keyframes: [
        { y: POSE.peek.y, sx: 0.97, sy: 1.04, duration: P.peek * 0.12, ease: EASE.out },
        { sx: 1, sy: 1, duration: P.peek * 0.06, ease: "sine.out" },
      ] }), 0);
      peek.to(st, v({ lx: LOOK.left.x, ly: LOOK.left.y, duration: 0.25, ease: EASE.settle }), P.peek * 0.175);
      peek.to(st, v({ lx: LOOK.right.x, ly: LOOK.right.y, duration: 0.3, ease: EASE.settle }), P.peek * 0.525);
      peek.to(st, v({ lx: 0, ly: 0, duration: 0.25, ease: EASE.settle }), P.peek * 0.86);
      await peek.then();
      if (killed) return;

      // Scenes 5–6 in one move (owner, 2026-12-17): out of the hole and up in
      // a single jump on a stretch, the hole widening as she leaves it. The
      // count is pushed up and out, and (dict) comes up at the top left, where
      // the Hero has it: it stays there for the Hero.
      const tl2 = gsap.timeline();
      tl2.call(() => void dictReady.then((dict) => dict && tweens.push(gsap.to(dict.shift, { yPercent: 0, duration: DUR.text, ease: EASE.out }))), [], 0);
      tweens.push(tl2);
      tl2.addLabel("up", 0);
      tl2.to(st, v({ keyframes: [
        { x: POSE.jump.x, y: POSE.jump.y, sx: 0.97, sy: 1.05, duration: P.jump * 0.75, ease: "power3.out" },
        { sy: 1, duration: P.jump * 0.25, ease: "sine.out" },
      ] }), "up");
      tl2.to(st, v({ lx: 0, ly: 0, duration: P.jump * 0.6, ease: EASE.settle }), "up");
      // The turnaround: one turn on the way up and into the hang.
      tl2.to(st, v({ spin: 1, duration: P.spin, ease: "power2.inOut" }), `up+=${P.jump * 0.1}`);
      tl2.to(st, v({ streak: 1, duration: P.spin * 0.8, ease: "sine.inOut" }), `up+=${P.jump * 0.1 + P.spin * 0.1}`);
      tl2.to(hole.current!, { attr: { rx: HOLE.rxOut, ry: HOLE.ryOut }, duration: P.jump * 0.6, ease: EASE.settle }, "up");
      tl2.to(hole.current!, { attr: { rx: 0, ry: 0 }, duration: P.holeClose, ease: "power2.in" }, `up+=${Math.max(P.jump * 0.6, P.trainDelay + (TRAIN - 1) * P.trainLag + P.trainFly * Math.sqrt(0.2))}`);
      tl2.add(() => holeGroup.current?.removeAttribute("clip-path"), `up+=${P.jump}`);
      // The trains: each sheet from the hole to the gathering point, drawn as
      // real paper that tips, turns and bows with its speed (lib/trains.ts).
      const flights = SHEETS.map(() => ({ u: 0 }));
      SHEETS.forEach(({ k }, i) =>
        tl2.to(flights[i], { u: 1, duration: P.trainFly, ease: "power2.in" }, `up+=${P.trainDelay + k * P.trainLag}`),
      );
      tl2.add(() => {
        if (!sheetsCanvas.current || !boardEl.current) return;
        stopTrains = flyTrains(
          sheetsCanvas.current,
          boardEl.current,
          SHEETS.map(({ k, side }, i) => ({
            path: side < 0 ? G.LEFT : G.RIGHT,
            side,
            image: posters[(side < 0 ? 0 : TRAIN) + k]?.image ?? posters[0]?.image ?? "",
            flight: flights[i],
          })).filter((t) => t.image),
          { boardW: G.board.w, size: G.sheet, focal: G.focal },
        );
      }, "up");
      // Coming out of the hole a sheet shows above its mouth only: the floor
      // under the hole is painted over it until the last sheet is out, and
      // the hole stays open until then.
      const outAt = P.trainDelay + (TRAIN - 1) * P.trainLag + P.trainFly * Math.sqrt(0.2);
      tl2.set(occluder.current, { attr: { visibility: "visible" } }, "up");
      tl2.set(occluder.current, { attr: { visibility: "hidden" } }, `up+=${outAt}`);
      // She lands as the last sheet goes under the edge: the trains are in,
      // and her landing sends the Hero's posters out (the burst).
      const LAND = P.trainDelay + (TRAIN - 1) * P.trainLag + P.trainFly;
      const fall = LAND - P.jump;
      // Scene 7: a hang at the top, down on a light stretch, a squash as she
      // lands, a rebound, rest. Her shadow grows as she comes down.
      tl2.addLabel("down", `up+=${P.jump}`);
      tl2.to(st, v({ keyframes: [
        { y: POSE.rest.y, sx: 0.97, sy: 1.04, duration: fall, ease: "power2.in" },
        { sx: 1.12, sy: 0.88, duration: 0.07, ease: "power2.out" },
        { sx: 1, sy: 1, duration: 0.2, ease: "back.out(2)" },
      ] }), "down");
      tl2.to(st, v({ shadow: 1, duration: fall, ease: "power2.in" }), "down");
      let touched!: () => void;
      const down = new Promise<void>((r) => (touched = r));
      tl2.add(() => { touchdown(); touched(); }, `up+=${LAND}`);
      // From the touchdown itself, not the end of her squash.
      await down;
      if (killed) return;
      // After the touchdown the page waits until the count has gone (it goes
      // the moment it reads 100, see above).
      await gone;
      if (killed) return;
      // The count gone and she down, a beat, and then the Hero: its posters
      // burst out.
      await new Promise((r) => setTimeout(r, P.handoff * 1000));
      if (killed) return;
      land();
      await tl2.then();
      if (killed) return;
      // Her drawing stays over the Hero until the Rive Pinky under it has
      // drawn (at most motion.preloader.wait from here).
      await Promise.race([pinkyReady(), new Promise((r) => setTimeout(r, P.wait * 1000))]);
      finish();
    };

    run().catch(finish);

    return () => {
      tweens.forEach((t) => t.kill());
      finish();
    };
  }, [board]);

  return (
    <div ref={root} className={`preloader preloader--${board}`} aria-hidden style={{ "--pl-hole": `${P.hole}s`, "--pl-count": `${P.count}s` } as CSSProperties}>
      {/* The count sits under the posters (owner, 2026-12-18). */}
      <div className="preloader__board preloader__under">
        <div ref={countEl} className={`preloader__count ${G.count.cls}`} style={{ right: r(G.count.right), top: r(G.count.top) }}>
          {["0", "0"].map((d, i) => (
            <span key={i} className="preloader__col">
              <span className="preloader__digit preloader__digit--first is-flow" style={{ animationDelay: `${i * P.countStagger}s` }}>{d}</span>
            </span>
          ))}
        </div>
      </div>
      <canvas ref={sheetsCanvas} className="preloader__sheets" />
      <div ref={boardEl} className="preloader__board">
        <svg className="preloader__art" viewBox={`0 0 ${G.board.w} ${G.board.h}`} preserveAspectRatio="xMinYMin meet">
          <defs>
            <clipPath id={`plHoleClip-${board}`} clipPathUnits="userSpaceOnUse">
              <path d={G.HOLE_CLIP} />
            </clipPath>
            <clipPath id={`plBody-${board}`} clipPathUnits="userSpaceOnUse">
              <path d={BODY_D} />
            </clipPath>
            <mask id={`plEye-${board}`} style={{ maskType: "luminance" }} maskUnits="userSpaceOnUse" x="43" y="10" width="72" height="71">
              <circle cx={EYE.cx} cy={EYE.cy} r={EYE.r} fill="#FFFFFF" />
            </mask>
          </defs>
          <rect ref={occluder} x={HOLE.cx - 160 * G.K} y={HOLE.cy} width={320 * G.K} height={300 * G.K} style={{ fill: "var(--color-bg)" }} visibility="hidden" />
          <g ref={holeOpen} className="preloader__holeOpen">
            <ellipse ref={hole} cx={HOLE.cx} cy={HOLE.cy} rx={HOLE.rx} ry={HOLE.ry} fill="#3E3E3E" />
          </g>
          <g ref={holeGroup} clipPath={`url(#plHoleClip-${board})`}>
            <g ref={body} transform={poseAttr(START)}>
              <g ref={shadow} transform="scale(0)">
                <ellipse
                  cx={SHADOW.cx}
                  cy={SHADOW.cy}
                  rx={SHADOW.rx}
                  ry={SHADOW.ry}
                  transform={`rotate(${SHADOW.turn} ${SHADOW.cx} ${SHADOW.cy})`}
                  fill="#C6B7BD"
                />
              </g>
              <path d={BODY_D} fill="#E11768" />
              <g clipPath={`url(#plBody-${board})`}>
              <g ref={eye} mask={`url(#plEye-${board})`}>
                <circle cx={EYE.cx} cy={EYE.cy} r={EYE.r} fill="#FFFFFF" />
                <g ref={pupil}>
                  <circle cx={PUPIL.cx} cy={PUPIL.cy} r={PUPIL.r} fill="#000000" />
                  <ellipse
                    cx={GLINT.cx}
                    cy={GLINT.cy}
                    rx={GLINT.rx}
                    ry={GLINT.ry}
                    transform={`rotate(${GLINT.turn} ${GLINT.cx} ${GLINT.cy})`}
                    fill="#FFFFFF"
                  />
                </g>
              </g>
              </g>
              <g ref={swoosh} fill="none" stroke="var(--color-purple)" strokeWidth="9" strokeLinecap="round">
                {SWOOSH.map(({ d, len }, k) => (
                  <path key={k} d={d} strokeDasharray={`${len * 0.35} ${len * 3}`} strokeDashoffset={len * 0.35} opacity="0" />
                ))}
              </g>
            </g>
          </g>
        </svg>
        <p ref={dictEl} className={G.dict.cls} style={{ left: r(G.dict.left), top: r(G.dict.top), color: G.dict.color, visibility: "hidden" }}>(dict)</p>

      </div>
    </div>
  );
}
