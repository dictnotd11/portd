"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { bio, posters } from "@/lib/content";
import { r } from "@/lib/px";
import { capTop } from "@/lib/capline";
import { fontsReady } from "@/lib/fonts";
import { liftOf, maskUp } from "@/lib/maskup";
import { lineSplit } from "@/lib/lines";
import { markArrived } from "@/lib/arrival";
import { pinkyReady } from "@/lib/pinky";
import { tokens } from "@/lib/tokens";
import { BEAT, CLEAR, DUR, EASE, STAGGER } from "@/lib/motion";
import { ART_MID, BODY_D, EYE, GLINT, PUPIL, SHADOW } from "@/lib/pinkyArt";

gsap.registerPlugin(SplitText);

const M = tokens.motion;
const P = M.preloader;

/**
 * The preloader: the home page's first open in a visit, desktop board.
 *
 * Figma Port 2028 › Preloader, scenes 1–7 (the owner's storyboard, with a
 * note on each scene):
 *  1  Pinky rises from beyond the bottom left corner, close up.
 *  2  She rises on to face the reader; the hello copy comes in on the house
 *     entrance (words, eyebrow, caption, body lines).
 *  3  The copy leaves upward behind its masks; she looks down at the corner
 *     she came from and sinks back out.
 *  4  A hole opens in the middle.
 *  5  She peeks up out of it, getting ready to jump. She waits here until the
 *     Rive file has drawn and the type is in.
 *  6  She jumps out; the hole closes behind her.
 *  7  She lands exactly where the Hero draws her. The Rive file is under this
 *     drawing at that moment, so the overlay goes and nothing moves; then the
 *     page's own motion starts (lib/arrival.ts).
 *
 * Every pose below is read off those frames: the centre of Pinky's 163 ×
 * 154.634 asset box on the 1440 × 800 board, the turn and the scale. The
 * close-up scenes (1–3) hug the bottom of the window, as the frames do;
 * scenes 4–7 sit where the Hero is, at the top of the board.
 */

type Pose = { x: number; y: number; turn: number; k: number };

const CLOSE_K = 620.402 / 163; // the frames' close-up: 3.806, turned 13.66°
const CLOSE_TURN = 13.66;
const REST = { x: 639 + ART_MID.x, y: 243 + ART_MID.y }; // = the Hero's Pinky

const close = (x: number, y: number): Pose => ({ x, y, turn: CLOSE_TURN, k: CLOSE_K });
const at = (x: number, y: number): Pose => ({ x, y, turn: 0, k: 1 });
const POSE = {
  enter: close(80, 1150), // bottom left, wholly under the edge
  s1: close(151.93, 759.22),
  s2: close(231.93, 669.22),
  s3: close(231.93, 704.22),
  gone: close(231.93, 1180), // below the bottom edge
  under: at(REST.x, REST.y + 230), // inside the hole
  peek: at(REST.x, REST.y + 60),
  // The frames put her apex 50 above her landing; she goes a little higher
  // (owner, 2026-12-17) so it reads as a jump, not a lift.
  jump: at(REST.x, REST.y - 80),
  rest: at(REST.x, REST.y),
} satisfies Record<string, Pose>;

/** Where the pupil is, against its place at rest (asset units). */
const LOOK = {
  ahead: { x: 2.962, y: -10.413 }, // scenes 1–2: up and at the reader (Figma)
  words: { x: 7, y: -12 }, // a glance up and right, at the copy as it comes in
  down: { x: -1.594, y: 4.214 }, // scene 3: down to the corner (Figma)
  left: { x: -9, y: -3 }, // scene 5: looking about out of the hole
  right: { x: 9, y: -3 },
  front: { x: 0.86, y: -8.42 }, // the pupil in the middle of the eye: at the reader
  rest: { x: 0, y: 0 },
};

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

/** The hole, scene 4: 204 × 34 at (720, 377); 134 × 22 as she leaves it. */
const HOLE = { cx: 720, cy: 377, rx: 102, ry: 17, rxOut: 67, ryOut: 11 };

/** Everything above the hole's middle, and the hole's lower half: a Pinky in
 *  the hole shows above its mouth and over its dark, not under the floor. */
const HOLE_CLIP = `M-2000 -2000H3440V${HOLE.cy}H${HOLE.cx + HOLE.rx}A${HOLE.rx} ${HOLE.ry} 0 0 1 ${HOLE.cx - HOLE.rx} ${HOLE.cy}H-2000Z`;

/**
 * The two trains (owner, 2026-12-18; canvas A2). As she leaves the hole,
 * three sheets follow her out on each side, nose to tail on one path: up
 * round past her head, out in front of the screen, and down into one
 * gathering point under the bottom edge. The point sits on the Hero deck's
 * own arc where it runs under the edge, so on her landing the Hero's posters
 * shoot out of the same place (components/Posters.tsx, the burst).
 * Paths are cubic Béziers on the board, the right one the left mirrored.
 */
const GATHER = { x: 672, y: 925 };
type Pt = [number, number];
const LEFT_PATH: Pt[] = [[HOLE.cx, HOLE.cy], [300, -330], [-330, 560], [GATHER.x, GATHER.y]];
const RIGHT_PATH: Pt[] = [[HOLE.cx, HOLE.cy], [1140, -330], [1770, 560], [GATHER.x, GATHER.y]];
const TRAIN = 3;
const bez = (P: Pt[], t: number): Pt => {
  const m = 1 - t;
  const a = m * m * m, b = 3 * m * m * t, c = 3 * m * t * t, d = t * t * t;
  return [a * P[0][0] + b * P[1][0] + c * P[2][0] + d * P[3][0], a * P[0][1] + b * P[1][1] + c * P[2][1] + d * P[3][1]];
};
/** A sheet's size along its flight: small out of the hole, biggest as it
 *  swings in front of the screen, a little smaller going under. */
const trainScale = (u: number) =>
  0.62 * (0.2 + 1.5 * Math.sin((Math.PI / 2) * Math.min(u / 0.62, 1)) ** 2 - 0.55 * Math.max(0, (u - 0.62) / 0.38) ** 2);
/** Sheet k of side s: the lead of each train is drawn last, over the rest. */
const SHEETS = [2, 1, 0].flatMap((k) => [{ k, side: -1 }, { k, side: 1 }]);
const SHEET_W = 357;
const SHEET_H = 231;

type State = Pose & { dy: number; sx: number; sy: number; skew: number; wide?: number };
const poseAttr = (p: State) =>
  `translate(${p.x} ${p.y + p.dy}) rotate(${p.turn}) scale(${p.k}) translate(${-ART_MID.x} ${-ART_MID.y}) ` +
  `translate(${FOOT.x} ${FOOT.y}) skewX(${p.skew}) scale(${p.sx * (p.wide ?? 1)} ${p.sy}) translate(${-FOOT.x} ${-FOOT.y})`;
const START: State = { ...POSE.enter, dy: 0, sx: 0.97, sy: 1.04, skew: 0 };

export default function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<SVGGElement>(null);
  const pupil = useRef<SVGGElement>(null);
  const eye = useRef<SVGGElement>(null);
  const shadow = useRef<SVGGElement>(null);
  const hole = useRef<SVGEllipseElement>(null);
  const holeGroup = useRef<SVGGElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const trains = useRef<SVGGElement>(null);
  const swoosh = useRef<SVGGElement>(null);

  useEffect(() => {
    const el = root.current;
    const html = document.documentElement;
    if (!el || !html.classList.contains("preloading")) return;
    el.classList.add("live");
    window.scrollTo(0, 0);

    let killed = false;
    const tweens: gsap.core.Animation[] = [];
    const undo: (() => void)[] = [];

    // The close-up hugs the bottom of the window, as in the frames.
    const remPx = parseFloat(getComputedStyle(html).fontSize) || 16;
    const closeDy = (window.innerHeight * 16) / remPx - 800;

    // One state the tweens move; the SVG is written from it every frame.
    const st = { ...START, dy: closeDy, lx: LOOK.ahead.x, ly: LOOK.ahead.y, shadow: 0, blink: 1, spin: 0, streak: 0 };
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
    /** Moving somewhere and settling there: a stretch along the way, a small
     *  overshoot, then a squash and a rebound that come to rest at 1 × 1. */
    const travel = (p: Pose, d: number, over = { x: 0, y: 0 }, ease: string = EASE.out) =>
      v({
        keyframes: [
          { x: p.x + over.x, y: p.y + over.y, turn: p.turn, k: p.k, sx: 0.97, sy: 1.04, duration: d, ease },
          { x: p.x, y: p.y, sx: 1.03, sy: 0.97, duration: P.settle * 0.3, ease: "sine.inOut" },
          { sx: 1, sy: 1, duration: P.settle * 0.5, ease: "back.out(2)" },
        ],
      });
    /** A blink: the eye shuts and opens again. */
    const blink = () =>
      v({ keyframes: [{ blink: 0.08, duration: 0.07, ease: "power2.in" }, { blink: 1, duration: 0.12, ease: "power2.out" }] });
    /** Breathing while she stands: up a little, back down. */
    const breathe = (times: number) =>
      v({ sy: 1.03, sx: 0.985, duration: 0.6, ease: "sine.inOut", yoyo: true, repeat: times * 2 - 1 });
    draw();

    /** The landing: the overlay's ground goes and the page's motion starts at
     *  once, while her drawing finishes its squash over the Rive Pinky (kept
     *  hidden under it until then). */
    let landed = false;
    const land = () => {
      if (landed) return;
      landed = true;
      el.classList.add("landed");
      html.classList.add("pinkyHandover");
      html.classList.remove("preloading");
      markArrived();
    };
    const finish = () => {
      if (killed) return;
      killed = true;
      land();
      undo.forEach((u) => u());
      el.classList.remove("live", "landed");
      html.classList.remove("pinkyHandover");
    };

    /**
     * While she greets (scenes 1–2) her eye follows the reader's pointer
     * (owner, 2026-12-17): the pointer is read in her own drawing's
     * coordinates, so her turn and squash are taken into account, and the
     * pupil leans towards it from the middle of the eye, a little further the
     * further away it is.
     */
    let following = true;
    let stopGlances = () => {};
    const PUPIL_MID = { x: EYE.cx - PUPIL.cx, y: EYE.cy - PUPIL.cy }; // pupil centred in the eye
    const REACH = 6; // how far the pupil leans, asset units
    const lookX = gsap.quickTo(st, "lx", { duration: 0.3, ease: "power3.out", onUpdate: draw });
    const lookY = gsap.quickTo(st, "ly", { duration: 0.3, ease: "power3.out", onUpdate: draw });
    const onPointer = (e: PointerEvent) => {
      const g = body.current;
      if (!following || !g) return;
      const m = g.getScreenCTM();
      if (!m) return;
      stopGlances();
      // The eye's middle in her (undeformed) asset units; the pointer brought there.
      const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      const dx = p.x - EYE.cx;
      const dy = p.y - EYE.cy;
      const d = Math.hypot(dx, dy) || 1;
      const lean = Math.min(REACH, d / 10);
      lookX(PUPIL_MID.x + (dx / d) * lean);
      lookY(PUPIL_MID.y + (dy / d) * lean);
    };
    window.addEventListener("pointermove", onPointer, { passive: true });
    undo.push(() => window.removeEventListener("pointermove", onPointer));

    const calm = () =>
      new Promise<void>((resolve) => {
        const t0 = performance.now();
        let last = t0;
        let quiet = 0;
        const tick = (now: number) => {
          quiet = now - last < 24 ? quiet + 1 : 0;
          last = now;
          if (quiet >= 3 || now - t0 > 700) resolve();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      });

    const run = async () => {
      // Scenes 1–2: she pops straight up at once, before anything else is
      // ready: a fast stretch up from under the edge, a small overshoot,
      // settled. The copy joins her when the type is in.
      await fontsReady();
      if (killed) return;

      // ---- the hello copy, behind its masks, as the Hero's entrance does it ----
      const c = copy.current!;
      const hi = SplitText.create([...c.querySelectorAll<HTMLElement>('[data-pl="hi"]')], {
        type: "words",
        mask: "words",
        wordsClass: "revealWord",
      });
      undo.push(() => hi.revert());
      const words = SplitText.create([...c.querySelectorAll<HTMLElement>('[data-pl="display"]')], {
        type: "words",
        mask: "words",
        wordsClass: "revealWord",
      });
      undo.push(() => words.revert());
      const lifts = [...c.querySelectorAll<HTMLElement>('[data-pl="lift"]')].map((e) => maskUp(e, M.mask.bleed));
      undo.push(() => lifts.forEach((m) => m.done()));
      const lines = lineSplit([...c.querySelectorAll<HTMLElement>('[data-pl="body"]')]);
      undo.push(lines.revert);
      gsap.set([...hi.words, ...words.words], { yPercent: CLEAR });
      gsap.set(lifts.map((m) => m.shift), { yPercent: (_: number, el: Element) => liftOf(el) });
      gsap.set(lines.lines, { yPercent: CLEAR });

      // The page is still waking (hydration, the Rive file, the posters), and
      // splitting the copy above is heavy too: the rise waits for all that and
      // then for two quiet frames in a row (at most half a second), or it runs
      // while nothing is drawn and she seems to appear already up.
      await calm();
      if (killed) return;
      const popAt = performance.now();
      // The rise reads as a reach (owner, 2026-12-17: "rướn lên"): she starts
      // slowly enough to be seen leaving the edge, stretches tall as she
      // speeds up, overshoots a touch and squashes as she stops.
      // One smooth rise from nowhere to her mark (owner, 2026-12-17): no
      // overshoot, no squash on arrival, just a reach that stretches her a
      // little on the way and lets go as she stops. The copy waits for it.
      const pop = gsap.timeline();
      pop.to(st, v({ x: POSE.s2.x, y: POSE.s2.y, duration: P.rise, ease: "power2.inOut" }), 0);
      pop.to(st, v({ keyframes: [
        { sx: 0.95, sy: 1.06, duration: P.rise * 0.5, ease: "sine.out" },
        { sx: 1, sy: 1, duration: P.rise * 0.5, ease: "sine.inOut" },
      ] }), 0);
      tweens.push(pop);
      const late = 0;
      const tl = gsap.timeline({ defaults: { ease: EASE.out } });
      tweens.push(tl);

      tl.addLabel("s2", Math.max(0, P.rise + 0.1 - late));
      // The copy starts with her; she glances up at it, then back at the reader.
      tl.call(() => c.setAttribute("data-armed", ""), [], "s2");
      // Hi, alone first, then the rest of the hello a beat later.
      tl.to(hi.words, { yPercent: 0, duration: DUR.display, stagger: STAGGER.word }, "s2");
      tl.to(words.words, { yPercent: 0, duration: DUR.display, stagger: STAGGER.word }, `s2+=${P.hiGap}`);
      tl.to(lifts.map((m) => m.shift), { yPercent: 0, duration: DUR.text, stagger: STAGGER.group }, `s2+=${P.hiGap + BEAT * M.heroCue.eyebrow}`);
      tl.to(lines.lines, { yPercent: 0, duration: DUR.text, stagger: STAGGER.line }, `s2+=${P.hiGap + BEAT * M.heroCue.body}`);
      // Her own glances, unless the reader's pointer has her attention.
      const glances = [
        gsap.to(st, v({ lx: LOOK.words.x, ly: LOOK.words.y, duration: 0.3, ease: EASE.settle })),
        gsap.to(st, v({ lx: LOOK.ahead.x, ly: LOOK.ahead.y, duration: 0.35, ease: EASE.settle })),
      ];
      tl.add(glances[0], "s2+=0.15");
      tl.add(glances[1], "s2+=1.15");
      stopGlances = () => glances.forEach((g) => g.kill());
      const settled = P.settle;
      const textIn = P.hiGap + BEAT * M.heroCue.body + DUR.text + STAGGER.line * Math.max(0, lines.lines.length - 1);
      // Standing while the reader reads: she breathes and blinks.
      tl.to(st, breathe(1), `s2+=${settled}`);
      tl.to(st, blink(), "s2+=1.6");
      // Held whole for reading.
      tl.addLabel("s3", `s2+=${Math.max(settled, textIn) + P.textHold}`);
      // Scene 3: the copy leaves upward; she looks down, crouches and sinks.
      const out = { duration: M.transition.nameOut, ease: EASE.settle, stagger: M.transition.nameOutStagger };
      tl.call(() => (following = false), [], "s3");
      // Leaving upward, each piece is cut at the top of its own line: the masks
      // are open above for ascenders, and a word on its way out showed above
      // its line for a few frames, like a hop.
      tl.call(() => {
        gsap.set([...c.querySelectorAll<HTMLElement>("[data-pl]")], { clipPath: "inset(-0.12em -0.5em -0.6em -0.5em)" });
      }, [], "s3");
      tl.to([...hi.words, ...words.words], { yPercent: -CLEAR, ...out }, "s3");
      tl.to(lifts.map((m) => m.shift), { yPercent: (_: number, el: Element) => -liftOf(el), ...out }, "s3");
      tl.to(lines.lines, { yPercent: -CLEAR, ...out }, "s3");
      // Gone from view the moment the last piece is behind its mask: parked
      // there, descender tails reach under the next edge.
      const pieces = Math.max(hi.words.length + words.words.length, lifts.length, lines.lines.length);
      tl.call(() => c.removeAttribute("data-armed"), [], `s3+=${M.transition.nameOut * 0.8 + M.transition.nameOutStagger * (pieces - 1)}`);
      tl.to(st, v({ lx: LOOK.down.x, ly: LOOK.down.y, duration: P.look, ease: EASE.settle }), "s3");
      tl.to(st, v({ x: POSE.s3.x, y: POSE.s3.y, duration: P.look, ease: EASE.settle }), "s3");
      // Down she goes; her body narrows a touch with the pull, no more.
      tl.to(st, v({ y: POSE.gone.y, sx: 0.96, sy: 1.04, duration: P.sink, ease: "power4.in" }), `s3+=${P.look * 0.6}`);
      // Scene 4: the hole, from a flat line, a touch too wide and back. The
      // close-up is gone; the rest sits on the Hero, at the top of the board.
      tl.add(() => {
        Object.assign(st, POSE.under, { dy: 0, sx: 1, sy: 1, lx: LOOK.rest.x, ly: LOOK.rest.y });
        holeGroup.current?.setAttribute("clip-path", "url(#plHoleClip)");
        draw();
      });
      tl.to(hole.current!, {
        keyframes: [
          { attr: { rx: HOLE.rx * 1.12, ry: HOLE.ry * 1.2 }, duration: P.hole * 0.6, ease: EASE.out },
          { attr: { rx: HOLE.rx, ry: HOLE.ry }, duration: P.hole * 0.4, ease: "sine.inOut" },
        ],
      });
      await tl.then();
      if (killed) return;

      // The hole is open. If the Rive Pinky has not drawn yet, the hole waits
      // for it (at most motion.preloader.wait); then she comes straight out.
      await Promise.race([pinkyReady(), new Promise((r) => setTimeout(r, P.wait * 1000))]);
      if (killed) return;

      // Scenes 5–6 in one move (owner, 2026-12-17): out of the hole and up in
      // a single jump on a stretch, the hole closing behind her.
      const tl2 = gsap.timeline();
      tweens.push(tl2);
      tl2.addLabel("up", 0);
      tl2.to(st, v({ keyframes: [
        { x: POSE.jump.x, y: POSE.jump.y, sx: 0.97, sy: 1.05, duration: P.jump * 0.75, ease: "power3.out" },
        { sy: 1, duration: P.jump * 0.25, ease: "sine.out" },
      ] }), "up");
      tl2.to(st, v({ lx: LOOK.rest.x, ly: LOOK.rest.y, duration: P.jump * 0.6, ease: EASE.settle }), "up");
      // The turnaround: one turn on the way up and into the hang.
      tl2.to(st, v({ spin: 1, duration: P.spin, ease: "power2.inOut" }), `up+=${P.jump * 0.1}`);
      tl2.to(st, v({ streak: 1, duration: P.spin * 0.8, ease: "sine.inOut" }), `up+=${P.jump * 0.1 + P.spin * 0.1}`);
      tl2.to(hole.current!, { attr: { rx: HOLE.rxOut, ry: HOLE.ryOut }, duration: P.jump * 0.6, ease: EASE.settle }, "up");
      tl2.to(hole.current!, { attr: { rx: 0, ry: 0 }, duration: P.holeClose, ease: "power2.in" }, `up+=${P.jump * 0.6}`);
      tl2.add(() => holeGroup.current?.removeAttribute("clip-path"), `up+=${P.jump}`);
      // The trains: each sheet from the hole to the gathering point, as a
      // swoosh with a fading trail; the last one goes under on her stomp.
      const sheets = [...(trains.current?.querySelectorAll<SVGGElement>("[data-sheet]") ?? [])];
      const TRAIL = [0, 0.03, 0.06]; // how far behind each layer of a sheet flies
      const PEAK = 2 / P.trainFly; // power2.in's top speed (at the end), in u per second
      sheets.forEach((g, i) => {
        const { k, side } = SHEETS[i];
        const path = side < 0 ? LEFT_PATH : RIGHT_PATH;
        const layers = [...g.querySelectorAll<SVGGElement>("[data-layer]")].reverse(); // the sheet, then its trail
        const f = { u: 0 };
        let lastU = 0;
        let lastT = 0;
        const put = () => {
          const u = f.u;
          const now = performance.now() / 1000;
          const speed = lastT ? Math.min(1, Math.abs(u - lastU) / Math.max(1e-3, now - lastT) / PEAK) : 0;
          lastU = u;
          lastT = now;
          layers.forEach((layer, j) => {
            const w = u - TRAIL[j] * speed;
            if (w <= 0 || w >= 1 || (j > 0 && speed < 0.25)) { layer.setAttribute("visibility", "hidden"); return; }
            layer.setAttribute("visibility", "visible");
            if (j > 0) layer.setAttribute("opacity", String((j === 1 ? 0.35 : 0.15) * speed));
            // Coming out of the hole it shows above the hole's mouth only.
            if (w < 0.15) layer.setAttribute("clip-path", "url(#plHoleClip)");
            else layer.removeAttribute("clip-path");
            const [x, y] = bez(path, w);
            (layer.firstElementChild as SVGGElement).setAttribute(
              "transform",
              `translate(${x} ${y}) rotate(${side * 12 * Math.sin(w * Math.PI * 2)}) scale(${trainScale(w)})`,
            );
          });
        };
        tl2.to(f, { u: 1, duration: P.trainFly, ease: "power2.in", onUpdate: put, onComplete: put }, `up+=${P.trainDelay + k * P.trainLag}`);
      });
      const STOMP = P.trainDelay + (TRAIN - 1) * P.trainLag + P.trainFly;
      // Scene 7: a hang at the top, down on a light stretch, a small squash
      // as she lands, a rebound, rest. Her shadow grows as she comes down.
      tl2.addLabel("down", `up+=${P.jump}`);
      tl2.to(st, v({ keyframes: [
        { y: POSE.rest.y, sx: 0.97, sy: 1.04, duration: P.fall, ease: "power2.in" },
        { sx: 1.06, sy: 0.94, duration: 0.07, ease: "power2.out" },
        { sx: 1, sy: 1, duration: 0.18, ease: "back.out(2)" },
      ] }), "down");
      tl2.to(st, v({ shadow: 1, duration: P.fall, ease: "power2.in" }), "down");
      // The stomp, as the trains' last sheets go under: up on a stretch, down
      // hard. That is what sends the Hero's posters out, so the page is hers
      // from that frame (lib/arrival.ts, components/Posters.tsx).
      const stompAt = Math.max(STOMP, P.jump + P.fall + 0.25 + P.stomp + 0.06);
      tl2.to(st, v({ keyframes: [
        { dy: -10, sx: 0.95, sy: 1.07, duration: P.stomp, ease: "power2.out" },
        { dy: 0, sx: 1, sy: 1, duration: 0.06, ease: "power3.in" },
        { sx: 1.14, sy: 0.86, duration: 0.06, ease: "power2.out" },
        { sx: 1, sy: 1, duration: 0.22, ease: "back.out(2)" },
      ] }), `up+=${stompAt - P.stomp - 0.06}`);
      tl2.add(land, `up+=${stompAt}`);
      await tl2.then();
      finish();
    };

    run().catch(finish);

    return () => {
      tweens.forEach((t) => t.kill());
      finish();
    };
  }, []);

  return (
    <div ref={root} className="preloader" aria-hidden>
      <div className="preloader__board">
        <svg className="preloader__art" viewBox="0 0 1440 800" preserveAspectRatio="xMinYMin meet">
          <defs>
            <clipPath id="plHoleClip" clipPathUnits="userSpaceOnUse">
              <path d={HOLE_CLIP} />
            </clipPath>
            <clipPath id="plSheet" clipPathUnits="userSpaceOnUse">
              <rect x={-SHEET_W / 2} y={-SHEET_H / 2} width={SHEET_W} height={SHEET_H} rx="6" />
            </clipPath>
            <clipPath id="plBody" clipPathUnits="userSpaceOnUse">
              <path d={BODY_D} />
            </clipPath>
            <mask id="plEye" style={{ maskType: "luminance" }} maskUnits="userSpaceOnUse" x="43" y="10" width="72" height="71">
              <circle cx={EYE.cx} cy={EYE.cy} r={EYE.r} fill="#FFFFFF" />
            </mask>
          </defs>
          <ellipse ref={hole} cx={HOLE.cx} cy={HOLE.cy} rx="0" ry="0" fill="#3E3E3E" />
          <g ref={trains}>
            {SHEETS.map(({ k, side }, i) => {
              const art = posters[(side < 0 ? 0 : TRAIN) + k]?.image ?? posters[0]?.image;
              return (
                <g key={i} data-sheet="">
                  {[2, 1, 0].map((j) => (
                    <g key={j} data-layer="" visibility="hidden">
                      <g>
                        <rect x={-SHEET_W / 2} y={-SHEET_H / 2} width={SHEET_W} height={SHEET_H} rx="6" fill="#E8E4DC" />
                        {art ? (
                          <image
                            href={art}
                            x={-SHEET_W / 2}
                            y={-SHEET_H / 2}
                            width={SHEET_W}
                            height={SHEET_H}
                            preserveAspectRatio="xMidYMid slice"
                            clipPath="url(#plSheet)"
                          />
                        ) : null}
                      </g>
                    </g>
                  ))}
                </g>
              );
            })}
          </g>
          <g ref={holeGroup}>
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
              <g clipPath="url(#plBody)">
              <g ref={eye} mask="url(#plEye)">
                <circle cx={EYE.cx} cy={EYE.cy} r={EYE.r} fill="#FFFFFF" />
                <g ref={pupil} transform={`translate(${LOOK.ahead.x} ${LOOK.ahead.y})`}>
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
              <g ref={swoosh} fill="none" stroke="#F27BAA" strokeWidth="9" strokeLinecap="round">
                {SWOOSH.map(({ d, len }, k) => (
                  <path key={k} d={d} strokeDasharray={`${len * 0.35} ${len * 3}`} strokeDashoffset={len * 0.35} opacity="0" />
                ))}
              </g>
            </g>
          </g>
        </svg>

        {/* Scene 2's copy, as the frame sets it. */}
        <div ref={copy} className="preloader__copy">
          <p className="t d60 d60i" data-pl="lift" style={{ left: r(64), top: r(41) }}>(dict)</p>
          <p className="t d140" data-pl="hi" style={{ left: r(392), top: r(41) }}>Hi,</p>
          <p className="t d160" data-pl="display" style={{ left: r(713), top: r(44) }}>Visitors</p>
          <p className="t d140" data-pl="display" style={{ left: r(737), top: r(159) }}>Glad that</p>
          <p className="t d140" data-pl="display" style={{ left: r(737), top: r(277) }}>you’re</p>
          <p className="t d160" data-pl="display" style={{ left: r(1073), top: r(280) }}>here</p>
          <p className="t cap12" data-pl="lift" style={{ left: r(737), top: capTop("desktop", 632, "b20", "cap12") }}>Currently,</p>
          <p className="t b20 wrapText indent" data-pl="body" style={{ left: r(737), top: r(632), width: r(357) }}>{bio}</p>
        </div>
      </div>
    </div>
  );
}
