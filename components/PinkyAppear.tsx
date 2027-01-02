"use client";

import { play } from "@/lib/sound";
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
 * PinkyAppear — the mascot and the one way she appears (owner, 2026-12-26:
 * one component, the same mechanism wherever it is used). Put
 * `<PinkyAppear left top width />` where the design has her; there is nothing
 * to switch on and no variant to choose.
 *
 *  1. The hole opens under her (CSS): from the first paint, or once the page
 *     transition's pink is gone.
 *  2. She jumps straight out of it, turning round once, cut by its front rim
 *     only while she comes out; the hole closes under her.
 *  3. She lands on a squash, and only then has a shadow. The page's posters
 *     come on at that moment (`markLanded()`, lib/arrival.ts).
 *  4. The Rive file takes over in place. It carries her shadow in its picture,
 *     so until then it is the preloader's drawing of her that moves.
 *
 * It runs each time a page opens: by a link, on a reload, on the way back.
 * The head script says so (`pinkyJump` on <html>). Only where the preloader
 * plays, it lands her itself (components/Preloader.tsx, with the same jump:
 * lib/pinkyMove.ts). With motion turned down she is simply there.
 */
export default function PinkyAppear({
  left,
  top,
  width = DESIGN_W,
}: {
  left: number;
  top: number;
  width?: number;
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
  const held = useRef(false);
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

  // How she appears: the preloader's hole and jump, in her asset's units
  // (the SVG below is her 163-wide box, laid where the design puts her).
  useEffect(() => {
    const el = canvas.current, svg = stage.current;
    if (!el || !svg) return;
    const html = document.documentElement;
    let stopRun = () => {};
    const run = () => {
      // Both boards are in the page; only the one on screen makes the jump.
      if (!html.classList.contains("pinkyJump")) return;
      if (!el.getClientRects().length) {
        // This board has no Pinky at all (Works on the phone): nothing to wait for.
        if (![...document.querySelectorAll(".pinkyRive")].some((c) => c.getClientRects().length)) html.classList.remove("pinkyJump", "pinkyWait");
        return;
      }
      stopRun();
      let over = false;
      held.current = true;
      // As it was before the first jump, for a second one.
      svg.style.display = "";
      hole.current?.setAttribute("rx", String(HOLE.rx));
      hole.current?.setAttribute("ry", String(HOLE.ry));
      // The file stands in for the drawing, in place.
      const handOver = () => {
        svg.style.display = "none";
        html.classList.remove("pinkyJump", "pinkyWait");
        clearTimeout((html as HTMLElement & { pinkyTimer?: number }).pinkyTimer);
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
      // The hole is open already (CSS): straight out of it, with the turn.
      tl.addLabel("up", 0);
      tl.add(() => play("pinky"), 0);
      tl.to(st, { spin: 1, duration: P.spin, ease: "power2.inOut" }, `up+=${P.jump * 0.1}`);
      tl.to(st, { streak: 1, duration: P.spin * 0.8, ease: "sine.inOut" }, `up+=${P.jump * 0.1 + P.spin * 0.1}`);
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
      tl.addLabel("down", `up+=${P.jump}`);
      tl.to(st, { keyframes: [
        { y: 0, sx: 0.97, sy: 1.04, duration: fall, ease: "power2.in" },
        { sx: 1.12, sy: 0.88, duration: 0.07, ease: "power2.out" },
        { sx: 1, sy: 1, duration: 0.2, ease: "back.out(2)" },
      ] }, "down");
      // No shadow in the air: it spreads from under her as she touches down.
      tl.to(st, { shadow: 1, duration: P.shadow, ease: EASE.out }, `down+=${fall}`);
      tl.to(st, { file: 1, duration: 0.2, ease: "sine.inOut" }, `down+=${fall + 0.07}`);
      // Down: the page's posters come on now.
      tl.add(markLanded, `down+=${fall}`);
      // Nothing holds the jump but the pink, if the page came under it,
      // and the hole's opening.
      const opened = async () => {
        await arrived();
        html.classList.remove("pinkyWait");
        const opening = hole.current?.getAnimations?.()[0];
        if (opening) await opening.finished.catch(() => {});
      };
      opened().then(() => {
        if (!over) tl.play();
      });
      stopRun = () => {
        over = true;
        tl.kill();
      };
    };
    run();
    // Back, and the browser hands the page over as it was left: she
    // jumps again if she is in the window (owner, 2026-12-26: the same however
    // the page is opened).
    const back = (e: PageTransitionEvent) => {
      if (!e.persisted || prefersReducedMotion() || html.classList.contains("preloading")) return;
      const b = el.getBoundingClientRect();
      if (!b.height || b.bottom <= 0 || b.top >= window.innerHeight) return;
      rive.current?.pause?.();
      jumpAgain();
      run();
    };
    window.addEventListener("pageshow", back);
    return () => {
      window.removeEventListener("pageshow", back);
      stopRun();
    };
  }, [id]);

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
      <svg
        ref={stage}
        className="pinkyStage"
                aria-hidden
        viewBox={`0 0 ${ART_BOX.w} ${ART_BOX.h}`}
        style={{ left: r(left), top: r(top), width: r(ART_BOX.w * s), height: r(ART_BOX.h * s), "--pl-hole": `${tokens.motion.preloader.hole}s` } as CSSProperties}
      >
        <defs>
          <clipPath id={`${id}-hole`} clipPathUnits="userSpaceOnUse">
            <path d={holeClip(HOLE, 2000)} />
          </clipPath>
        </defs>
        <ellipse ref={hole} className="pinkyHole" cx={HOLE.cx} cy={HOLE.cy} rx={HOLE.rx} ry={HOLE.ry} />
        <g ref={inHole} clipPath={`url(#${id}-hole)`}>
          <g ref={body} transform="translate(0 230)">
            <PinkyDrawing id={id} shadow={shadow} eye={eye} swoosh={swoosh} />
          </g>
        </g>
      </svg>
    <canvas
      ref={canvas}
      className="pinkyRive"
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
