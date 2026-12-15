"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion";
import { tokens } from "@/lib/tokens";

/**
 * The cursor: a short trail of pink blobs that runs after the pointer and
 * melts into one shape as it goes.
 *
 * It is the cursor from the Framer version of this site (its "Circle Cursor"
 * component), measured off the live page: five circles in the button pink,
 * 36 px at the head down to 20 at the tail, each chasing the pointer on its
 * own time constant so the trail stretches when the hand moves and gathers
 * into one round blob when it stops. A blur-and-threshold filter is what
 * makes them read as one liquid shape instead of five dots.
 *
 * Added here: over anything you can click, the head swells, standing in for
 * the pointing hand the native cursor would have shown.
 *
 * Only for a mouse or trackpad — a finger has no cursor — and with motion
 * turned down the trail is dropped and the head simply sits on the pointer.
 */
const C = tokens.motion.cursor;
const HOT = "a, button, [role='button'], label, summary, [data-cursor='hot'], [data-tilt], [data-cardrail]";

export default function Cursor() {
  const layer = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = layer.current;
    if (!host) return;
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    let stop: (() => void) | null = null;

    const start = () => {
      stop?.();
      stop = null;
      if (!fine.matches) return;
      const still = prefersReducedMotion();
      const count = still ? 1 : C.count;
      const blobs = Array.from({ length: count }, (_, i) => {
        const el = document.createElement("div");
        const size = count < 2 ? C.size : C.size + ((C.tailSize - C.size) * i) / (count - 1);
        el.className = "cursorBlob";
        el.style.width = el.style.height = `${size}px`;
        el.style.margin = `${-size / 2}px 0 0 ${-size / 2}px`;
        host.appendChild(el);
        // Head fastest, tail slowest: the time constants run evenly between.
        const lag = count < 2 ? C.lead : C.lead + ((C.trail - C.lead) * i) / (count - 1);
        return { el, x: -999, y: -999, lag, scale: 1 };
      });

      const aim = { x: -999, y: -999 };
      let inside = false;
      let hot = false;
      let frame = 0;
      let last = performance.now();
      document.documentElement.classList.add("cursorOn");

      const loop = (now: number) => {
        const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
        last = now;
        let moving = false;
        blobs.forEach((b, i) => {
          const k = still ? 1 : 1 - Math.exp(-dt / b.lag);
          b.x += (aim.x - b.x) * k;
          b.y += (aim.y - b.y) * k;
          const want = i === 0 && hot ? C.hotScale : 1;
          b.scale += (want - b.scale) * (still ? 1 : 1 - Math.exp(-dt / C.hotLag));
          if (Math.abs(aim.x - b.x) > 0.05 || Math.abs(aim.y - b.y) > 0.05 || Math.abs(want - b.scale) > 0.002) moving = true;
          b.el.style.transform = `translate3d(${b.x}px, ${b.y}px, 0) scale(${b.scale})`;
        });
        // At rest the loop stops; the next movement starts it again.
        frame = moving ? requestAnimationFrame(loop) : 0;
      };
      const wake = () => {
        if (!frame) {
          last = performance.now();
          frame = requestAnimationFrame(loop);
        }
      };

      const move = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        aim.x = e.clientX;
        aim.y = e.clientY;
        if (!inside) {
          // Coming in from outside: the trail starts where the pointer is,
          // not wherever it was flung to on the way out.
          inside = true;
          blobs.forEach((b) => { b.x = aim.x; b.y = aim.y; });
          host.style.opacity = "1";
        }
        const t = e.target as Element | null;
        hot = !!t?.closest?.(HOT);
        wake();
      };
      // Leaving the window, the trail is thrown on in the direction it was
      // going and fades as it goes, rather than freezing at the edge.
      const leave = (e: PointerEvent) => {
        if (e.relatedTarget) return;
        inside = false;
        const head = blobs[0];
        const dx = e.clientX - head.x;
        const dy = e.clientY - head.y;
        const len = Math.hypot(dx, dy) || 1;
        aim.x = e.clientX + (dx / len) * C.fling;
        aim.y = e.clientY + (dy / len) * C.fling;
        host.style.opacity = "0";
        wake();
      };
      const down = () => { blobs[0].scale *= C.pressScale; wake(); };

      window.addEventListener("pointermove", move, { passive: true });
      document.documentElement.addEventListener("pointerleave", leave);
      window.addEventListener("pointerdown", down, { passive: true });
      stop = () => {
        cancelAnimationFrame(frame);
        window.removeEventListener("pointermove", move);
        document.documentElement.removeEventListener("pointerleave", leave);
        window.removeEventListener("pointerdown", down);
        blobs.forEach((b) => b.el.remove());
        host.style.opacity = "0";
        document.documentElement.classList.remove("cursorOn");
      };
    };

    start();
    fine.addEventListener("change", start);
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
    rm.addEventListener("change", start);
    return () => {
      fine.removeEventListener("change", start);
      rm.removeEventListener("change", start);
      stop?.();
    };
  }, []);

  return (
    <div className="cursor" aria-hidden>
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <filter id="cursor-goo">
          <feGaussianBlur in="SourceGraphic" stdDeviation={tokens.motion.cursor.goo} result="blur" />
          <feColorMatrix in="blur" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 35 -10" />
        </filter>
      </svg>
      <div ref={layer} className="cursorBlobs" />
    </div>
  );
}
