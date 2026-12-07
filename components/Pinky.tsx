"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ART, BODY, DESIGN_W, GROUND, RIVE_BODY, type PinkyTuning } from "@/lib/pinky";
import { r } from "@/lib/px";
import { prefersReducedMotion } from "@/lib/motion";
import { usePinkyTuning } from "./PosterTuning";

type RiveLike = {
  cleanup?: () => void;
  resizeDrawingSurfaceToCanvas?: () => void;
  play?: () => void;
};

export default function Pinky({
  left,
  top,
  width = DESIGN_W,
}: {
  left: number;
  top: number;
  width?: number;
}) {
  const tuning: PinkyTuning = usePinkyTuning();
  const canvas = useRef<HTMLCanvasElement>(null);
  const body = useRef<HTMLImageElement>(null);
  const shadow = useRef<HTMLSpanElement>(null);
  const hole = useRef<HTMLSpanElement>(null);
  const rive = useRef<RiveLike | null>(null);

  const s = width / DESIGN_W;

  // The body in the Rive artboard and the body in the standalone SVG are the
  // same drawing, so matching their boxes puts the two renders on top of each
  // other. The two axes differ by a few per cent; scaling them apart is
  // invisible and leaves nothing to jump at the handover.
  const kx = (BODY.w * s) / RIVE_BODY.w;
  const ky = (BODY.h * s) / RIVE_BODY.h;

  const holeW = GROUND.rx * 2 * s * tuning.holeScale;
  const holeH = GROUND.ry * 2 * s * tuning.holeScale;

  useEffect(() => {
    let stop = false;
    import("@rive-app/canvas").then(({ Rive, Layout, Fit, Alignment, RuntimeLoader }) => {
      if (stop || !canvas.current) return;
      // Serve the WASM ourselves; the default is a CDN fetch.
      RuntimeLoader.setWasmUrl("/rive/rive.wasm");
      rive.current = new Rive({
        src: "/rive/hero-character.riv",
        canvas: canvas.current,
        artboard: "DICT_Artwork",
        stateMachines: "State Machine 1",
        // The file drives its pointer interaction through data binding, not
        // through state-machine inputs: ViewModel1 carries the isTouch and
        // openMouth triggers its listeners fire. Without an instance bound,
        // those listeners fire into nothing and Pinky never answers the
        // pointer, which is what was happening.
        autoBind: true,
        // Held on its rest pose until she has landed, so the swap lands on the
        // frame the drawn arrival ends on.
        autoplay: false,
        // The canvas box is deliberately not the artboard's aspect ratio — it
        // is sized so the body inside it lands exactly on the drawn arrival.
        // Contain would letterbox that back to a uniform fit, drawing Pinky 4%
        // small and 3px off, and taking her hit areas with her.
        layout: new Layout({ fit: Fit.Fill, alignment: Alignment.Center }),
        onLoad: () => rive.current?.resizeDrawingSurfaceToCanvas?.(),
      }) as unknown as RiveLike;
    });
    return () => {
      stop = true;
      rive.current?.cleanup?.();
    };
  }, []);

  // The board is laid out in rem, so a resize changes the canvas box without
  // touching the drawing surface behind it.
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const ro = new ResizeObserver(() => rive.current?.resizeDrawingSurfaceToCanvas?.());
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const bodyEl = body.current;
    const holeEl = hole.current;
    const shadowEl = shadow.current;
    const canvasEl = canvas.current;
    if (!bodyEl || !holeEl || !shadowEl || !canvasEl) return;

    // Nothing arrives: Pinky is simply there, and the file drives her.
    if (prefersReducedMotion()) {
      gsap.set([bodyEl, shadowEl, holeEl], { autoAlpha: 0 });
      gsap.set(canvasEl, { autoAlpha: 1 });
      rive.current?.play?.();
      return;
    }

    const t = tuning;
    const tl = gsap.timeline({ delay: t.delay });

    tl.fromTo(holeEl, { scale: 0 }, { scale: 1, duration: t.holeOpen, ease: "power3.out" }, 0);

    const jumpAt = t.holeOpen * 0.55;
    tl.fromTo(
      bodyEl,
      { yPercent: t.riseFrom * 100, scale: t.startScale, autoAlpha: 0 },
      {
        yPercent: 0,
        scale: 1,
        autoAlpha: 1,
        duration: t.rise,
        ease: t.overshoot > 0 ? `back.out(${t.overshoot})` : "power3.out",
      },
      jumpAt,
    );
    // A shadow belongs to the ground, not to her, so it stays small while she
    // is still on the way up and spreads as she arrives.
    tl.fromTo(
      shadowEl,
      { scale: 0.25, autoAlpha: 0 },
      { scale: 1, autoAlpha: 1, duration: t.rise * 0.9, ease: "power2.out" },
      jumpAt + t.rise * 0.1,
    );

    tl.to(holeEl, { scale: 0, duration: t.holeClose, ease: "power2.in" },
      `>-${(t.rise * t.closeOverlap).toFixed(3)}`);

    if (t.squash > 0) {
      tl.to(bodyEl, {
        scaleX: 1 + t.squash, scaleY: 1 - t.squash,
        duration: 0.11, ease: "power2.out",
      }, jumpAt + t.rise * 0.82);
      tl.to(bodyEl, { scaleX: 1, scaleY: 1, duration: 0.3, ease: "elastic.out(1, 0.5)" });
    }

    // Hand over to the file.
    tl.to([bodyEl, shadowEl], { autoAlpha: 0, duration: t.handoff, ease: "none" }, ">")
      .to(canvasEl, { autoAlpha: 1, duration: t.handoff, ease: "none" }, "<")
      .add(() => rive.current?.play?.(), "<");

    return () => { tl.kill(); };
  }, [tuning]);

  return (
    <>
      <span
        ref={shadow}
        className="pinkyShadow"
        style={{
          left: r(left + (GROUND.cx - GROUND.rx) * s),
          top: r(top + (GROUND.cy - GROUND.ry) * s),
          width: r(GROUND.rx * 2 * s),
          height: r(GROUND.ry * 2 * s),
          opacity: 0,
        }}
        aria-hidden
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={body}
        className="pinkyBody"
        src="/figma/pinky-body.svg"
        alt=""
        aria-hidden
        style={{ left: r(left), top: r(top), width: r(BODY.w * s), height: r(BODY.h * s), opacity: 0 }}
      />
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
          opacity: 0,
        }}
        aria-hidden
      />
      <span
        ref={hole}
        className="pinkyHole"
        style={{
          left: r(left + GROUND.cx * s - holeW / 2),
          top: r(top + GROUND.cy * s - holeH / 2),
          width: r(holeW),
          height: r(holeH),
        }}
        aria-hidden
      />
    </>
  );
}
