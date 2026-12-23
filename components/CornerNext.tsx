"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";
import { tornPolygon } from "@/lib/lens";
import { prefersReducedMotion } from "@/lib/motion";
import { r } from "@/lib/px";
import { tokens } from "@/lib/tokens";

const C = tokens.motion.cursor;
const M = tokens.motion.collect;
/** Room round the shape for its torn edge, screen px. */
const PAD = C.jag + 2;

export type CornerNextHandle = { show: (on: boolean) => void };

/** Eased in and out, as the cursor changes shape. */
const smooth = (p: number) => p * p * (3 - 2 * p);

/** A number on its way to a goal, from wherever it is. */
class Run {
  v = 0;
  private from = 0; private to = 0; private t = 1;
  constructor(private dur: number) {}
  aim(to: number) { if (to !== this.to) { this.from = this.v; this.to = to; this.t = 0; } }
  step(dt: number) {
    if (this.t >= 1) return false;
    this.t = Math.min(1, this.t + dt / this.dur);
    this.v = this.from + (this.to - this.from) * smooth(this.t);
    return this.t < 1;
  }
}

/**
 * The Archive's corner button (owner, 2026-12-23; Figma 82:1623, and 82:1527
 * with the cursor on it): the cursor's own pink with its torn edge, a white
 * cross in the middle. It scales in from its centre; with the cursor on it the
 * pink runs out round that same centre, past the window's edges, and the cross
 * keeps its size. What can be pressed is the shape itself, small or spread, so
 * it does not flicker at its edge. The cursor melts into it (data-cursor).
 *
 * `x`, `y`: its centre from the window's right and bottom edges, design px.
 */
export function CornerNext({ handle, size, spread, cross, x, y, onPress }: {
  handle: Ref<CornerNextHandle>;
  size: number; spread: number; cross: number; x: number; y: number;
  onPress: (byKey: boolean) => void;
}) {
  const el = useRef<HTMLButtonElement>(null);
  const sign = useRef<SVGSVGElement>(null);
  const show = useRef<(on: boolean) => void>(() => {});
  useImperativeHandle(handle, () => ({ show: (on) => show.current(on) }), []);

  useEffect(() => {
    const b = el.current, s = sign.current;
    if (!b || !s) return;
    const still = prefersReducedMotion();
    const scale = new Run(M.nextIn), wide = new Run(M.nextSpreadIn);
    let on = false, over = false, raf = 0, last = 0, boil = 0;
    // On the element, not as a prop: React drops the clicks of a button it was told is disabled.
    b.disabled = true;

    const draw = () => {
      const u = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;
      const d = (size + (spread - size) * wide.v) * scale.v * u;
      b.style.visibility = d < 1 ? "hidden" : "visible";
      if (d < 1) return;
      const half = b.offsetWidth / 2;
      const jag = Math.min(C.jag, d * 0.06);
      b.style.clipPath = tornPolygon(half, half, d, d, { pad: half - d / 2, amp: still ? 0 : jag, grain: C.jagScale, boil });
      s.style.transform = `translate(-50%, -50%) scale(${scale.v.toFixed(3)})`;
    };
    const frame = (now: number) => {
      const dt = Math.min(0.25, (now - last) / 1000); // few frames: still on time
      last = now;
      // The edge boils while the pink is moving or held open, and rests with it.
      boil += dt * C.jagSpeed;
      const a = scale.step(dt), c = wide.step(dt);
      draw();
      raf = a || c || over ? requestAnimationFrame(frame) : 0;
    };
    const wake = () => {
      if (still) {
        for (const q of [scale, wide]) q.step(1e3);
        draw();
        return;
      }
      if (raf) return;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const hover = (v: boolean) => {
      over = v && on;
      wide.aim(over ? 1 : 0);
      wake();
    };
    show.current = (v) => {
      if (v === on) return;
      on = v;
      b.disabled = !v;
      scale.aim(v ? 1 : 0);
      if (!v) hover(false);
      wake();
    };
    const enter = () => hover(true), leave = () => hover(false);
    const focus = () => { if (b.matches(":focus-visible")) hover(true); };
    b.addEventListener("pointerenter", enter);
    b.addEventListener("pointerleave", leave);
    b.addEventListener("pointercancel", leave);
    b.addEventListener("focus", focus);
    b.addEventListener("blur", leave);
    window.addEventListener("resize", draw);
    draw();
    return () => {
      cancelAnimationFrame(raf);
      show.current = () => {};
      b.removeEventListener("pointerenter", enter);
      b.removeEventListener("pointerleave", leave);
      b.removeEventListener("pointercancel", leave);
      b.removeEventListener("focus", focus);
      b.removeEventListener("blur", leave);
      window.removeEventListener("resize", draw);
    };
  }, [size, spread]);

  const box = `calc(${r(spread)} + ${2 * PAD}px)`;
  return (
    <button
      ref={el}
      type="button"
      className="cornerNext"
      data-block="next"
      data-cursor="melt"
      data-click="ARCHIVE · NEXT"
      aria-label="Next project, with the menu"
      style={{ width: box, height: box, right: r(x), bottom: `calc(${r(y)} + env(safe-area-inset-bottom, 0px))` }}
      onClick={(e) => onPress(e.detail === 0)}
    >
      <svg ref={sign} viewBox="0 0 28 28" aria-hidden style={{ width: r(cross), height: r(cross) }}>
        <path d="M1.55 1.55 26.45 26.45M26.45 1.55 1.55 26.45" stroke="currentColor" strokeWidth="4.39" fill="none" />
      </svg>
    </button>
  );
}
