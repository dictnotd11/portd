"use client";

import { useEffect, useId, useRef, type CSSProperties } from "react";
import gsap from "gsap";
import { ART, BODY, DESIGN_W, RIVE_BODY, markPinkyReady, pinkyReady } from "@/lib/pinky";
import { ART_BOX, ART_MID, FOOT, HOLE_ART, holeClip, shadowAttr } from "@/lib/pinkyArt";
import { paintTurn, turnWidth } from "@/lib/pinkyMove";
import { r } from "@/lib/px";
import { useShown } from "@/lib/useShown";
import { arrived, jumpAgain, markLanded } from "@/lib/arrival";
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
 * file is simply on screen. Where she makes an entrance of her own (`enter`),
 * it is the preloader's drawing of her that moves, not the file: the file
 * carries her shadow in its picture, and she has none until she has landed.
 * The file takes over in place once she is down.
 *
 *  · "page", the Works page (owner, 2026-12-21: she popped in): once the page
 *    has arrived and the file has drawn, a hole opens under her feet, she
 *    peeks out of it, jumps as it narrows and closes, and lands on a squash.
 *  · "jump", the Hero whenever the preloader does not run: reloaded (owner,
 *    2026-12-24), opened from another page or come back to (2026-12-26). The
 *    preloader's opening without the looking about: the hole opens (CSS), from
 *    the first paint or once the page transition's pink is gone, and she jumps
 *    straight out of it, turning round once, with a quicker way down. The head
 *    script says so (`pinkyJump` on <html>).
 *
 * Otherwise this component only puts the file's artboard where the design
 * puts the character and keeps its drawing surface in step.
 */
export default function Pinky({
  left,
  top,
  width = DESIGN_W,
  enter,
}: {
  left: number;
  top: number;
  width?: number;
  enter?: "page" | "jump";
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<SVGSVGElement>(null);
  const hole = useRef<SVGEllipseElement>(null);
  const inHole = useRef<SVGGElement>(null);
  const body = useRef<SVGGElement>(null);
  const shadow = useRef<SVGGElement>(null);
  const eye = useRef<SVGGElement>(null);
  const swoosh = useRef<SVGGElement>(null);
  const id = `pinky${useId().replace(/\W/g, "")}`;
  // While her entrance runs the file waits on its first pose, so it cannot
  // take over in the middle of a blink.
  const held = useRef(enter === "page");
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
    const html = document.documentElement;
    const jump = enter === "jump";
    let stopRun = () => {};
    const run = () => {
      // Both boards are in the page; only the one on screen makes the jump.
      if (jump && (!html.classList.contains("pinkyJump") || !el.getClientRects().length)) return;
      stopRun();
      let over = false;
      held.current = true;
      if (jump) {
        // As it was before the first jump, for a second one.
        svg.style.display = "";
        hole.current?.setAttribute("rx", String(HOLE.rx));
        hole.current?.setAttribute("ry", String(HOLE.ry));
      }
      // The file stands in for the drawing, in place.
      const handOver = () => {
        el.setAttribute("data-entered", "");
        svg.style.display = "none";
        if (jump) {
          html.classList.remove("pinkyJump", "pinkyWait");
          clearTimeout((html as HTMLElement & { pinkyTimer?: number }).pinkyTimer);
        }
        held.current = false;
        rive.current?.play?.();
      };
      if (prefersReducedMotion()) return handOver();
      const P = tokens.motion.preloader;
      const st = { y: 230, sx: 1, sy: 1, shadow: 0, file: 0, spin: 0, streak: 0 };
      const paint = () => {
        // Her feet are the origin of the stretch.
        body.current?.setAttribute(
          "transform",
          `translate(${FOOT.x} ${FOOT.y + st.y}) scale(${st.sx * turnWidth(st.spin)} ${st.sy}) translate(${-FOOT.x} ${-FOOT.y})`,
        );
        shadow.current?.setAttribute("transform", shadowAttr(st.shadow));
        paintTurn(eye.current, swoosh.current, st);
      };
      inHole.current?.setAttribute("clip-path", `url(#${id}-hole)`);
      paint();
      const tl = gsap.timeline({
        paused: true,
        onUpdate: paint,
        // The drawing stays until the file has drawn, however late.
        onComplete: () => void pinkyReady().then(() => { if (!over) handOver(); }),
      });
      if (jump) {
        // The hole is open already (CSS): straight out of it, with the turn.
        tl.addLabel("up", 0);
        tl.to(st, { spin: 1, duration: P.spin, ease: "power2.inOut" }, `up+=${P.jump * 0.1}`);
        tl.to(st, { streak: 1, duration: P.spin * 0.8, ease: "sine.inOut" }, `up+=${P.jump * 0.1 + P.spin * 0.1}`);
      } else {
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
      }
      tl.to(st, { keyframes: [
        { y: -140, sx: 0.97, sy: 1.05, duration: P.jump * 0.75, ease: "power3.out" },
        { sy: 1, duration: P.jump * 0.25, ease: "sine.out" },
      ] }, "up");
      tl.to(hole.current, { attr: { rx: HOLE.rxOut, ry: HOLE.ryOut }, duration: P.jump * 0.6, ease: EASE.settle }, "up");
      tl.to(hole.current, { attr: { rx: 0, ry: 0 }, duration: P.holeClose, ease: "power2.in" }, `up+=${P.jump * 0.6}`);
      // Out of the hole: nothing cuts her on the way down.
      tl.add(() => inHole.current?.removeAttribute("clip-path"), `up+=${P.jump}`);
      // The preloader's fall is long because the posters' trains fly under it.
      // With none here it read as slow (owner, 2026-12-24).
      const fall = 0.42;
      tl.addLabel("down", `up+=${P.jump + (jump ? 0 : 0.08)}`);
      tl.to(st, { keyframes: [
        { y: 0, sx: 0.97, sy: 1.04, duration: fall, ease: "power2.in" },
        { sx: 1.12, sy: 0.88, duration: 0.07, ease: "power2.out" },
        { sx: 1, sy: 1, duration: 0.2, ease: "back.out(2)" },
      ] }, "down");
      // No shadow in the air: it spreads from under her as she touches down.
      tl.to(st, { shadow: 1, duration: P.shadow, ease: EASE.out }, `down+=${fall}`);
      tl.to(st, { file: 1, duration: 0.2, ease: "sine.inOut" }, `down+=${fall + 0.07}`);
      // Down: the Hero's posters shoot out now.
      if (jump) tl.add(markLanded, `down+=${fall}`);
      // Nothing holds the Hero's jump but the pink, if the page came under it,
      // and the hole's opening.
      const opened = async () => {
        await arrived();
        html.classList.remove("pinkyWait");
        const opening = hole.current?.getAnimations?.()[0];
        if (opening) await opening.finished.catch(() => {});
      };
      // After the page has arrived, a beat into the headings, and once the
      // file has drawn (at most motion.preloader.wait).
      const cue = () =>
        Promise.all([
          Promise.race([pinkyReady(), new Promise((res) => setTimeout(res, P.wait * 1000))]),
          new Promise((res) => setTimeout(res, BEAT * tokens.motion.heroCue.pinky * 1000)),
        ]);
      (jump ? opened() : arrived().then(cue)).then(() => {
        if (!over) tl.play();
      });
      stopRun = () => {
        over = true;
        tl.kill();
      };
    };
    run();
    // Back to Home, and the browser hands the page over as it was left: she
    // jumps again if she is in the window (owner, 2026-12-26: the same however
    // Home is opened).
    const back = (e: PageTransitionEvent) => {
      if (!e.persisted || prefersReducedMotion() || html.classList.contains("preloading")) return;
      const b = el.getBoundingClientRect();
      if (!b.height || b.bottom <= 0 || b.top >= window.innerHeight) return;
      rive.current?.pause?.();
      jumpAgain();
      run();
    };
    if (jump) window.addEventListener("pageshow", back);
    return () => {
      window.removeEventListener("pageshow", back);
      stopRun();
    };
  }, [enter, id]);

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
        data-enter={enter}
        aria-hidden
        viewBox={`0 0 ${ART_BOX.w} ${ART_BOX.h}`}
        style={{ left: r(left), top: r(top), width: r(ART_BOX.w * s), height: r(ART_BOX.h * s), "--pl-hole": `${tokens.motion.preloader.hole}s` } as CSSProperties}
      >
        <defs>
          <clipPath id={`${id}-hole`} clipPathUnits="userSpaceOnUse">
            <path d={holeClip(HOLE, 2000)} />
          </clipPath>
        </defs>
        <ellipse ref={hole} className="pinkyHole" cx={HOLE.cx} cy={HOLE.cy} rx={enter === "jump" ? HOLE.rx : 0} ry={enter === "jump" ? HOLE.ry : 0} />
        <g ref={inHole} clipPath={`url(#${id}-hole)`}>
          <g ref={body} transform="translate(0 230)">
            <PinkyDrawing id={id} shadow={shadow} eye={eye} swoosh={enter === "jump" ? swoosh : undefined} />
          </g>
        </g>
      </svg>
    )}
    <canvas
      ref={canvas}
      className="pinkyRive"
      data-enter={enter}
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
