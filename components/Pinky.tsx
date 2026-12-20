"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ART, BODY, DESIGN_W, RIVE_BODY, markPinkyReady, pinkyReady } from "@/lib/pinky";
import { ART_MID } from "@/lib/pinkyArt";
import { r } from "@/lib/px";
import { useShown } from "@/lib/useShown";
import { arrived } from "@/lib/arrival";
import { BEAT, EASE, prefersReducedMotion } from "@/lib/motion";
import { tokens } from "@/lib/tokens";

type RiveLike = {
  cleanup?: () => void;
  resizeDrawingSurfaceToCanvas?: () => void;
  play?: () => void;
  pause?: () => void;
};

/**
 * Pinky — the mascot, as the Rive file draws her.
 *
 * On the Hero the preloader lands her (components/Preloader.tsx), so the
 * file is simply on screen. With `enter` (the /works page, owner 2026-12-21:
 * she popped in) she makes the preloader's entrance herself once the page
 * has arrived and the file has drawn: a hole opens under her feet, she comes
 * up out of it, jumps on a stretch as it widens and closes, and lands on a
 * squash. Otherwise this component only puts the file's artboard where the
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
  const holeEl = useRef<HTMLDivElement>(null);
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
          requestAnimationFrame(() => requestAnimationFrame(markPinkyReady));
        },
      }) as unknown as RiveLike;
    });
    return () => {
      stop = true;
      rive.current?.cleanup?.();
      rive.current = null;
    };
  }, [shown]);

  // The entrance (enter): the preloader's hole and jump, scaled to her size.
  // K is her width against the preloader's 163; the hole sits under her feet
  // (204 × 34 at 163 wide), she starts inside it and shows only above its
  // middle line until she is out.
  const K = width / DESIGN_W;
  const REST = { x: left + ART_MID.x * K, y: top + ART_MID.y * K };
  const HOLE = { cx: REST.x - 0.5 * K, cy: REST.y + 56.7 * K, rx: 102 * K, ry: 17 * K, rxOut: 67 * K };
  const boxTop = top - RIVE_BODY.y * ky;
  const boxH = ART.h * ky;
  useEffect(() => {
    const el = canvas.current, hole = holeEl.current;
    if (!enter || !el || !hole) return;
    if (prefersReducedMotion()) { el.setAttribute("data-entered", ""); hole.style.display = "none"; return; }
    const P = tokens.motion.preloader;
    let killed = false;
    const st = { y: 230 * K, sx: 1, sy: 1 };
    const px = (v: number) => parseFloat(r(v)) * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16);
    const paint = () => {
      // Her feet are the origin of the stretch; above the hole's middle only
      // while she is still coming out of it.
      const shown = HOLE.cy - (boxTop + st.y);
      const cut = Math.max(0, boxH - shown);
      el.style.transform = `translateY(${px(st.y)}px) scale(${st.sx}, ${st.sy})`;
      el.style.clipPath = cut > 0 ? `inset(0 0 ${(cut / boxH) * 100}% 0)` : "";
    };
    el.style.transformOrigin = `50% ${((RIVE_BODY.y + RIVE_BODY.h) / ART.h) * 100}%`;
    paint();
    const tl = gsap.timeline({ paused: true, onUpdate: paint, onComplete: () => { el.style.transform = ""; el.style.clipPath = ""; hole.style.display = "none"; } });
    tl.to(hole, { keyframes: [
      { scale: "1.12 1.2", duration: P.hole * 0.6, ease: EASE.out },
      { scale: "1 1", duration: P.hole * 0.4, ease: "sine.inOut" },
    ] }, 0);
    tl.addLabel("peek", P.hole);
    tl.to(st, { keyframes: [
      { y: 55 * K, sx: 0.97, sy: 1.04, duration: 0.24, ease: EASE.out },
      { sx: 1, sy: 1, duration: 0.12, ease: "sine.out" },
    ] }, "peek");
    tl.addLabel("up", `peek+=${0.24 + 0.12 + 0.35}`);
    tl.to(st, { keyframes: [
      { y: -140 * K, sx: 0.97, sy: 1.05, duration: P.jump * 0.75, ease: "power3.out" },
      { sy: 1, duration: P.jump * 0.25, ease: "sine.out" },
    ] }, "up");
    tl.to(hole, { width: px(2 * HOLE.rxOut), left: px(HOLE.cx - HOLE.rxOut), duration: P.jump * 0.6, ease: EASE.settle }, "up");
    tl.to(hole, { scale: "0 0", duration: P.holeClose, ease: "power2.in" }, `up+=${P.jump * 0.6}`);
    tl.addLabel("down", `up+=${P.jump + 0.08}`);
    tl.to(st, { keyframes: [
      { y: 0, sx: 0.97, sy: 1.04, duration: 0.42, ease: "power2.in" },
      { sx: 1.12, sy: 0.88, duration: 0.07, ease: "power2.out" },
      { sx: 1, sy: 1, duration: 0.2, ease: "back.out(2)" },
    ] }, "down");
    // After the page has arrived, a beat into the headings, and once the
    // file has drawn (at most motion.preloader.wait).
    arrived()
      .then(() => Promise.all([
        Promise.race([pinkyReady(), new Promise((res) => setTimeout(res, P.wait * 1000))]),
        new Promise((res) => setTimeout(res, BEAT * tokens.motion.heroCue.pinky * 1000)),
      ]))
      .then(() => {
        if (killed) return;
        el.setAttribute("data-entered", "");
        tl.play();
      });
    return () => {
      killed = true;
      tl.kill();
      el.style.transform = "";
      el.style.clipPath = "";
      el.setAttribute("data-entered", "");
      hole.style.display = "none";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
      ([e]) => (e.isIntersecting ? rive.current?.play?.() : rive.current?.pause?.()),
      { rootMargin: "200px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <>
    {enter && (
      <div
        ref={holeEl}
        className="pinkyHole"
        aria-hidden
        style={{ left: r(HOLE.cx - HOLE.rx), top: r(HOLE.cy - HOLE.ry), width: r(2 * HOLE.rx), height: r(2 * HOLE.ry) }}
      />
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
