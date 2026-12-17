"use client";

import { useEffect, useRef } from "react";
import { ART, BODY, DESIGN_W, RIVE_BODY, markPinkyReady } from "@/lib/pinky";
import { r } from "@/lib/px";
import { useShown } from "@/lib/useShown";

type RiveLike = {
  cleanup?: () => void;
  resizeDrawingSurfaceToCanvas?: () => void;
  play?: () => void;
  pause?: () => void;
};

/**
 * Pinky — the mascot, as the Rive file draws her.
 *
 * There is no arrival and no hand-animated anything: the file is on screen
 * from the first frame, running its own idle and answering the pointer. All
 * this component does is put the file's artboard where the design puts the
 * character, and keep its drawing surface in step with the board.
 */
export default function Pinky({
  left,
  top,
  width = DESIGN_W,
}: {
  left: number;
  top: number;
  width?: number;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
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
  );
}
