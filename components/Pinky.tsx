"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ART, DESIGN_W, GROUND, type PinkyTuning } from "@/lib/pinky";
import { prefersReducedMotion } from "@/lib/motion";
import { usePinkyTuning } from "./PosterTuning";

type RiveLike = { cleanup?: () => void; resizeDrawingSurfaceToCanvas?: () => void };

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
  const rig = useRef<HTMLDivElement>(null);
  const hole = useRef<HTMLSpanElement>(null);

  // The artboard is larger than the character, so place it by her ink box and
  // she lands exactly where the design draws her.
  const k = width / ART.inkW;
  const s = width / DESIGN_W;
  const holeW = GROUND.rx * 2 * s * tuning.holeScale;
  const holeH = GROUND.ry * 2 * s * tuning.holeScale;

  useEffect(() => {
    let live: RiveLike | null = null;
    let stop = false;

    import("@rive-app/canvas").then(({ Rive, Layout, Fit, Alignment, RuntimeLoader }) => {
      if (stop || !canvas.current) return;
      // Serve the WASM ourselves; the default is a CDN fetch.
      RuntimeLoader.setWasmUrl("/rive/rive.wasm");
      live = new Rive({
        src: "/rive/hero-character.riv",
        canvas: canvas.current,
        artboard: "DICT_Artwork",
        stateMachines: "State Machine 1",
        autoplay: true,
        layout: new Layout({ fit: Fit.Contain, alignment: Alignment.Center }),
        onLoad: () => live?.resizeDrawingSurfaceToCanvas?.(),
      }) as unknown as RiveLike;
    });

    return () => {
      stop = true;
      live?.cleanup?.();
    };
  }, []);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    const rigEl = rig.current;
    const holeEl = hole.current;
    if (!rigEl || !holeEl) return;

    const t = tuning;
    const tl = gsap.timeline({ delay: t.delay });
    tl.fromTo(holeEl, { scale: 0 }, { scale: 1, duration: t.holeOpen, ease: "power3.out" }, 0);
    tl.fromTo(
      rigEl,
      { yPercent: t.riseFrom * 100, scale: t.startScale, autoAlpha: 0 },
      {
        yPercent: 0,
        scale: 1,
        autoAlpha: 1,
        duration: t.rise,
        ease: t.overshoot > 0 ? `back.out(${t.overshoot})` : "power3.out",
      },
      t.holeOpen * 0.55,
    );
    tl.to(holeEl, { scale: 0, duration: t.holeClose, ease: "power2.in" },
      `>-${(t.rise * t.closeOverlap).toFixed(3)}`);

    return () => { tl.kill(); };
  }, [tuning]);

  return (
    <>
      <div
        className="pinky"
        style={{ left: left - ART.inkX * k, top: top - ART.inkY * k, width: ART.w * k, height: ART.h * k }}
        aria-hidden
      >
        <div ref={rig} className="pinkyRig">
          <canvas ref={canvas} width={ART.w} height={ART.h} />
        </div>
      </div>
      <span
        ref={hole}
        className="pinkyHole"
        style={{
          left: left + GROUND.cx * s - holeW / 2,
          top: top + GROUND.cy * s - holeH / 2,
          width: holeW,
          height: holeH,
        }}
        aria-hidden
      />
    </>
  );
}
