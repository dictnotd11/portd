"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { SplitText } from "gsap/SplitText";
import { bio } from "@/lib/content";
import { r } from "@/lib/px";
import { capTop } from "@/lib/capline";
import { fontsReady } from "@/lib/fonts";
import { maskUp } from "@/lib/maskup";
import { lineSplit } from "@/lib/lines";
import { markArrived } from "@/lib/arrival";
import { pinkyReady } from "@/lib/pinky";
import { tokens } from "@/lib/tokens";
import { BEAT, CLEAR, CLEAR_LIFT, DUR, EASE, STAGGER } from "@/lib/motion";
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

type Pose = { x: number; y: number; turn: number; k: number; sx: number };

const CLOSE_K = 620.402 / 163; // the frames' close-up: 3.806, turned 13.66°
const CLOSE_TURN = 13.66;
const REST = { x: 639 + ART_MID.x, y: 243 + ART_MID.y }; // = the Hero's Pinky

const close = (x: number, y: number): Pose => ({ x, y, turn: CLOSE_TURN, k: CLOSE_K, sx: 1 });
const POSE = {
  enter: close(-300, 1250), // beyond the corner
  s1: close(151.93, 759.22),
  s2: close(231.93, 669.22),
  s3: close(231.93, 704.22),
  gone: close(231.93, 1180), // below the bottom edge
  under: { x: REST.x, y: REST.y + 230, turn: 0, k: 1, sx: 1 }, // inside the hole
  peek: { x: REST.x, y: REST.y + 60, turn: 0, k: 1, sx: 1 },
  jump: { x: REST.x, y: REST.y - 50, turn: 0, k: 1, sx: 0.924 },
  rest: { x: REST.x, y: REST.y, turn: 0, k: 1, sx: 1 },
} satisfies Record<string, Pose>;

/** Where the pupil is, against its place at rest (asset units). */
const LOOK = {
  ahead: { x: 2.962, y: -10.413 }, // scenes 1–2: up and at the reader
  down: { x: -1.594, y: 4.214 }, // scene 3: down to the corner
  rest: { x: 0, y: 0 },
};

/** The hole, scene 4: 204 × 34 at (720, 377); 134 × 22 as she leaves it. */
const HOLE = { cx: 720, cy: 377, rx: 102, ry: 17, rxOut: 67, ryOut: 11 };

/** Everything above the hole's middle, and the hole's lower half: a Pinky in
 *  the hole shows above its mouth and over its dark, not under the floor. */
const HOLE_CLIP = `M-2000 -2000H3440V${HOLE.cy}H${HOLE.cx + HOLE.rx}A${HOLE.rx} ${HOLE.ry} 0 0 1 ${HOLE.cx - HOLE.rx} ${HOLE.cy}H-2000Z`;

const poseAttr = (p: Pose, dy = 0) =>
  `translate(${p.x} ${p.y + dy}) rotate(${p.turn}) scale(${p.k * p.sx} ${p.k}) translate(${-ART_MID.x} ${-ART_MID.y})`;

export default function Preloader() {
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<SVGGElement>(null);
  const pupil = useRef<SVGGElement>(null);
  const shadow = useRef<SVGGElement>(null);
  const hole = useRef<SVGEllipseElement>(null);
  const holeGroup = useRef<SVGGElement>(null);
  const copy = useRef<HTMLDivElement>(null);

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
    const st = { ...POSE.enter, dy: closeDy, lx: LOOK.ahead.x, ly: LOOK.ahead.y, shadow: 0 };
    const draw = () => {
      body.current?.setAttribute("transform", poseAttr(st, st.dy));
      pupil.current?.setAttribute("transform", `translate(${st.lx} ${st.ly})`);
      shadow.current?.setAttribute(
        "transform",
        `translate(${SHADOW.cx} ${SHADOW.cy}) scale(${st.shadow}) translate(${-SHADOW.cx} ${-SHADOW.cy})`,
      );
    };
    const to = (p: Pose, extra: gsap.TweenVars) => ({ x: p.x, y: p.y, turn: p.turn, k: p.k, sx: p.sx, onUpdate: draw, ...extra });
    draw();

    const finish = () => {
      if (killed) return;
      killed = true;
      undo.forEach((u) => u());
      el.classList.remove("live");
      html.classList.remove("preloading");
      // One frame after the overlay is gone, the page's motion starts.
      requestAnimationFrame(() => markArrived());
    };

    const run = async () => {
      await fontsReady();
      if (killed) return;

      // ---- the hello copy, behind its masks, as the Hero's entrance does it ----
      const c = copy.current!;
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
      gsap.set(words.words, { yPercent: CLEAR });
      gsap.set(lifts.map((m) => m.shift), { yPercent: CLEAR_LIFT });
      gsap.set(lines.lines, { yPercent: CLEAR });

      const tl = gsap.timeline({ defaults: { ease: EASE.out } });
      tweens.push(tl);

      // Scene 1
      tl.to(st, to(POSE.s1, { duration: P.rise }), 0);
      // Scene 2: on to face the reader; the copy starts with her.
      tl.to(st, to(POSE.s2, { duration: P.greet, ease: "power2.inOut" }), "s2");
      // The copy is painted only while it moves or stands: parked behind its
      // masks, the tails of the swash and the descenders reach past them.
      tl.call(() => c.setAttribute("data-armed", ""), [], "s2");
      tl.to(words.words, { yPercent: 0, duration: DUR.display, stagger: STAGGER.word }, "s2");
      tl.to(lifts.map((m) => m.shift), { yPercent: 0, duration: DUR.text, stagger: STAGGER.group }, `s2+=${BEAT * M.heroCue.eyebrow}`);
      tl.to(lines.lines, { yPercent: 0, duration: DUR.text, stagger: STAGGER.line }, `s2+=${BEAT * M.heroCue.body}`);
      // Held whole for reading.
      tl.addLabel("s3", `+=${P.textHold}`);
      // Scene 3: the copy leaves upward; she looks down and sinks.
      const out = { duration: M.transition.nameOut, ease: EASE.settle, stagger: M.transition.nameOutStagger };
      tl.to(words.words, { yPercent: -CLEAR, ...out }, "s3");
      tl.to(lifts.map((m) => m.shift), { yPercent: -CLEAR_LIFT, ...out }, "s3");
      tl.to(lines.lines, { yPercent: -CLEAR, ...out }, "s3");
      tl.call(() => c.removeAttribute("data-armed"));
      tl.to(st, { lx: LOOK.down.x, ly: LOOK.down.y, duration: P.look, ease: EASE.settle, onUpdate: draw }, "s3");
      tl.to(st, to(POSE.s3, { duration: P.look, ease: EASE.settle }), "s3");
      tl.to(st, to(POSE.gone, { duration: P.sink, ease: "power2.in" }), `s3+=${P.look}`);
      // Scene 4: the hole, from a flat line. The close-up is gone; the rest
      // of the story sits on the Hero, at the top of the board.
      tl.add(() => {
        Object.assign(st, POSE.under, { dy: 0, lx: LOOK.rest.x, ly: LOOK.rest.y });
        holeGroup.current?.setAttribute("clip-path", "url(#plHoleClip)");
        draw();
      });
      tl.fromTo(hole.current!, { attr: { rx: 0, ry: 0 } }, { attr: { rx: HOLE.rx, ry: HOLE.ry }, duration: P.hole });
      // Scene 5: peeking up out of it.
      tl.to(st, to(POSE.peek, { duration: P.peek }));
      await tl.then();
      if (killed) return;

      // She waits, looking up, until the Rive Pinky has drawn.
      await Promise.race([pinkyReady(), new Promise((r) => setTimeout(r, P.wait * 1000))]);
      if (killed) return;

      // Scene 6: the jump; the hole closes behind her.
      const tl2 = gsap.timeline();
      tweens.push(tl2);
      tl2.to(st, to(POSE.jump, { duration: P.jump, ease: "power2.out" }), 0);
      tl2.add(() => holeGroup.current?.removeAttribute("clip-path"), P.jump * 0.6);
      tl2.to(hole.current!, { attr: { rx: HOLE.rxOut, ry: HOLE.ryOut }, duration: P.jump * 0.6, ease: EASE.settle }, 0);
      tl2.to(hole.current!, { attr: { rx: 0, ry: 0 }, duration: P.holeClose, ease: "power2.in" }, P.jump * 0.6);
      // Scene 7: onto her place in the Hero; her shadow grows under her.
      tl2.to(st, to(POSE.rest, { duration: P.fall, ease: "power2.in" }), P.jump);
      tl2.to(st, { shadow: 1, duration: P.fall, ease: EASE.settle, onUpdate: draw }, P.jump);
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
            <mask id="plEye" style={{ maskType: "luminance" }} maskUnits="userSpaceOnUse" x="43" y="10" width="72" height="71">
              <circle cx={EYE.cx} cy={EYE.cy} r={EYE.r} fill="#FFFFFF" />
            </mask>
          </defs>
          <ellipse ref={hole} cx={HOLE.cx} cy={HOLE.cy} rx="0" ry="0" fill="#3E3E3E" />
          <g ref={holeGroup}>
            <g ref={body} transform={poseAttr(POSE.enter)}>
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
              <g mask="url(#plEye)">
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
          </g>
        </svg>

        {/* Scene 2's copy, as the frame sets it. */}
        <div ref={copy} className="preloader__copy">
          <p className="t d60 d60i" data-pl="lift" style={{ left: r(64), top: r(41) }}>(dict)</p>
          <p className="t d140" data-pl="display" style={{ left: r(392), top: r(41) }}>Hi,</p>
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
