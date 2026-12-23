"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ART, BODY, DESIGN_W, RIVE_BODY, markPinkyReady, pinkyReady } from "@/lib/pinky";
import { ART_BOX, ART_MID, FOOT, HOLE_ART, eyeToFile, holeClip, shadowAttr } from "@/lib/pinkyArt";
import { r } from "@/lib/px";
import { useShown } from "@/lib/useShown";
import { arrived } from "@/lib/arrival";
import { BEAT, EASE, prefersReducedMotion } from "@/lib/motion";
import { tokens } from "@/lib/tokens";
import PinkyDrawing from "./PinkyDrawing";

type RiveLike = {
  cleanup?: () => void;
  resizeDrawingSurfaceToCanvas?: () => void;
  play?: () => void;
  pause?: () => void;
};

/** The hole of her own entrance, in her asset's units. */
const HOLE = { ...HOLE_ART, cx: ART_MID.x + HOLE_ART.dx, cy: ART_MID.y + HOLE_ART.dy };

/**
 * Pinky — the mascot, as the Rive file draws her.
 *
 * On the Hero the preloader lands her (components/Preloader.tsx), so the
 * file is simply on screen. With `enter` (the /works page, owner 2026-12-21:
 * she popped in) she makes the preloader's entrance herself once the page
 * has arrived and the file has drawn: a hole opens under her feet, she comes
 * up out of it, jumps on a stretch as it narrows and closes, and lands on a
 * squash. That move is the preloader's drawing of her, not the file: the file
 * carries her shadow in its picture, and she has none until she has landed.
 * The file takes over in place once she is down. Otherwise this component only puts the file's artboard where the
 * design puts the character and keeps its drawing surface in step.
 */
export default function Pinky({
  left,
  top,
  width = DESIGN_W,
  enter = false,
}: {
  left: number;
  top: number;
  width?: number;
  enter?: boolean;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<SVGSVGElement>(null);
  const hole = useRef<SVGEllipseElement>(null);
  const inHole = useRef<SVGGElement>(null);
  const body = useRef<SVGGElement>(null);
  const shadow = useRef<SVGGElement>(null);
  const eye = useRef<SVGGElement>(null);
  // While her entrance runs the file waits on its first pose, so it cannot
  // take over in the middle of a blink.
  const held = useRef(enter);
  const rive = useRef<RiveLike | null>(null);

  const s = width / DESIGN_W;

  // `left` and `top` are where the design puts the body. The artboard is
  // larger than the body and carries it off-centre, so the canvas is sized and
  // offset to land the body inside it exactly on those coordinates. The two
  // axes differ by a few per cent, which is why they are scaled apart.
  const kx = (BODY.w * s) / RIVE_BODY.w;
  const ky = (BODY.h * s) / RIVE_BODY.h;

  const shown = useShown(canvas);

  useEffect(() => {
    if (!shown) return;
    let stop = false;
    import("@rive-app/canvas").then(({ Rive, Layout, Fit, Alignment, RuntimeLoader }) => {
      if (stop || !canvas.current) return;
      // Serve the WASM ourselves; the default is a CDN fetch.
      RuntimeLoader.setWasmUrl("/rive/rive.wasm");
      rive.current = new Rive({
        src: "/rive/hero-character.riv",
        canvas: canvas.current,
        artboard: "DICT_Artwork",
        stateMachine: "State Machine 1",
        // The file drives its pointer interaction through data binding, not
        // through state-machine inputs: ViewModel1 carries the isTouch and
        // openMouth triggers its listeners fire. Without an instance bound,
        // those listeners fire into nothing and Pinky never answers the
        // pointer. The listeners are also attached only for a state machine
        // that is already running, so autoplay has to be on from the start.
        autoBind: true,
        autoplay: true,
        // The canvas box is deliberately not the artboard's aspect ratio — it
        // is sized so the body inside it lands on the design's coordinates.
        // Contain would letterbox that back to a uniform fit, drawing Pinky 4%
        // small and 3px off, and taking her hit areas with her.
        layout: new Layout({ fit: Fit.Fill, alignment: Alignment.Center }),
        onLoad: () => {
          rive.current?.resizeDrawingSurfaceToCanvas?.();
          // Two frames: the first draw lands on the one after the load.
          requestAnimationFrame(() => requestAnimationFrame(() => {
            markPinkyReady();
            if (held.current) rive.current?.pause?.();
          }));
        },
      }) as unknown as RiveLike;
    });
    return () => {
      stop = true;
      rive.current?.cleanup?.();
      rive.current = null;
    };
  }, [shown]);

  // The entrance (enter): the preloader's hole and jump, in her asset's units
  // (the SVG below is her 163-wide box, laid where the design puts her).
  useEffect(() => {
    const el = canvas.current, svg = stage.current;
    if (!enter || !el || !svg) return;
    // The file stands in for the drawing, in place.
    const handOver = () => {
      el.setAttribute("data-entered", "");
      svg.style.display = "none";
      held.current = false;
      rive.current?.play?.();
    };
    if (prefersReducedMotion()) return handOver();
    const P = tokens.motion.preloader;
    let killed = false;
    const st = { y: 230, sx: 1, sy: 1, shadow: 0, file: 0 };
    const paint = () => {
      // Her feet are the origin of the stretch.
      body.current?.setAttribute(
        "transform",
        `translate(${FOOT.x} ${FOOT.y + st.y}) scale(${st.sx} ${st.sy}) translate(${-FOOT.x} ${-FOOT.y})`,
      );
      shadow.current?.setAttribute("transform", shadowAttr(st.shadow));
      eye.current?.setAttribute("transform", eyeToFile(st.file));
    };
    inHole.current?.setAttribute("clip-path", "url(#plHoleClip-works)");
    paint();
    const tl = gsap.timeline({
      paused: true,
      onUpdate: paint,
      // The drawing stays until the file has drawn, however late.
      onComplete: () => void pinkyReady().then(() => { if (!killed) handOver(); }),
    });
    tl.to(hole.current, { keyframes: [
      { attr: { rx: HOLE.rx * 1.12, ry: HOLE.ry * 1.2 }, duration: P.hole * 0.6, ease: EASE.out },
      { attr: { rx: HOLE.rx, ry: HOLE.ry }, duration: P.hole * 0.4, ease: "sine.inOut" },
    ] }, 0);
    tl.addLabel("peek", P.hole);
    tl.to(st, { keyframes: [
      { y: 55, sx: 0.97, sy: 1.04, duration: 0.24, ease: EASE.out },
      { sx: 1, sy: 1, duration: 0.12, ease: "sine.out" },
    ] }, "peek");
    tl.addLabel("up", `peek+=${0.24 + 0.12 + 0.35}`);
    tl.to(st, { keyframes: [
      { y: -140, sx: 0.97, sy: 1.05, duration: P.jump * 0.75, ease: "power3.out" },
      { sy: 1, duration: P.jump * 0.25, ease: "sine.out" },
    ] }, "up");
    tl.to(hole.current, { attr: { rx: HOLE.rxOut, ry: HOLE.ryOut }, duration: P.jump * 0.6, ease: EASE.settle }, "up");
    tl.to(hole.current, { attr: { rx: 0, ry: 0 }, duration: P.holeClose, ease: "power2.in" }, `up+=${P.jump * 0.6}`);
    // Out of the hole: nothing cuts her on the way down.
    tl.add(() => inHole.current?.removeAttribute("clip-path"), `up+=${P.jump}`);
    tl.addLabel("down", `up+=${P.jump + 0.08}`);
    tl.to(st, { keyframes: [
      { y: 0, sx: 0.97, sy: 1.04, duration: 0.42, ease: "power2.in" },
      { sx: 1.12, sy: 0.88, duration: 0.07, ease: "power2.out" },
      { sx: 1, sy: 1, duration: 0.2, ease: "back.out(2)" },
    ] }, "down");
    // No shadow in the air: it spreads from under her as she touches down.
    tl.to(st, { shadow: 1, duration: P.shadow, ease: EASE.out }, "down+=0.42");
    tl.to(st, { file: 1, duration: 0.2, ease: "sine.inOut" }, "down+=0.49");
    // After the page has arrived, a beat into the headings, and once the
    // file has drawn (at most motion.preloader.wait).
    arrived()
      .then(() => Promise.all([
        Promise.race([pinkyReady(), new Promise((res) => setTimeout(res, P.wait * 1000))]),
        new Promise((res) => setTimeout(res, BEAT * tokens.motion.heroCue.pinky * 1000)),
      ]))
      .then(() => {
        if (killed) return;
        tl.play();
      });
    return () => {
      killed = true;
      tl.kill();
    };
  }, [enter]);

  // The board is laid out in rem, so a resize changes the canvas box without
  // touching the drawing surface behind it.
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ro = new ResizeObserver(() => rive.current?.resizeDrawingSurfaceToCanvas?.());
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // She idles and blinks on her own, which is work worth doing only while she
  // is on screen. The state machine keeps its pose across the pause, so she
  // picks up where she left off rather than restarting.
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => (e.isIntersecting && !held.current ? rive.current?.play?.() : rive.current?.pause?.()),
      { rootMargin: "200px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <>
    {enter && (
      <svg
        ref={stage}
        className="pinkyStage"
        aria-hidden
        viewBox={`0 0 ${ART_BOX.w} ${ART_BOX.h}`}
        style={{ left: r(left), top: r(top), width: r(ART_BOX.w * s), height: r(ART_BOX.h * s) }}
      >
        <defs>
          <clipPath id="plHoleClip-works" clipPathUnits="userSpaceOnUse">
            <path d={holeClip(HOLE, 2000)} />
          </clipPath>
        </defs>
        <ellipse ref={hole} className="pinkyHole" cx={HOLE.cx} cy={HOLE.cy} rx={0} ry={0} />
        <g ref={inHole} clipPath="url(#plHoleClip-works)">
          <g ref={body} transform="translate(0 230)">
            <PinkyDrawing id="works" shadow={shadow} eye={eye} />
          </g>
        </g>
      </svg>
    )}
    <canvas
      ref={canvas}
      className="pinkyRive"
      data-enter={enter ? "" : undefined}
      width={ART.w}
      height={ART.h}
      style={{
        left: r(left - RIVE_BODY.x * kx),
        top: r(top - RIVE_BODY.y * ky),
        width: r(ART.w * kx),
        height: r(ART.h * ky),
      }}
      aria-hidden
    />
    </>
  );
}
