"use client";

import { useEffect, useRef } from "react";
import { buildName, maskLines, riseName, sendOff } from "@/lib/cursorName";
import { Glide } from "@/lib/glide";
import { tornPolygon } from "@/lib/lens";
import { prefersReducedMotion } from "@/lib/motion";
import { r } from "@/lib/px";
import { tokens } from "@/lib/tokens";
import { useCrossed } from "@/lib/useCrossed";

const C = tokens.motion.cursor;
/** Where the lens stands on the 390 board: its left edge and its middle. */
const AT = { left: 40, middle: 474 } as const;
/** The box it is drawn in: room for the longest name and the torn edge. */
const BOX = { left: 28, top: 412, width: 260, height: 124 } as const;

/**
 * The cursor's name lens on the phone's Works page (owner, 2026-12-26: *đưa
 * phần cursor hover xuống mobile nhưng không trigger khi hover mà sẽ cứ ở
 * đó*). A finger has no cursor, so the lens does not follow anything: it
 * stands at the middle poster's lower left corner, a little under it, opens
 * once the strip has run in, and stays. Another project in the middle changes
 * the name as it changes on the cursor: the old one up behind its masks, the
 * new one from below, the pink easing to the new size.
 *
 * It lies over the strip's canvas, on a layer laid out as the board is, and
 * lets the finger through to the poster.
 */
export default function RailName({ name }: { name: string }) {
  const host = useRef<HTMLDivElement>(null);
  const want = useRef(name);
  want.current = name;
  const crossed = useCrossed();

  useEffect(() => {
    const el = host.current;
    const sec = el?.closest<HTMLElement>("[data-section]");
    if (!el || !sec || el.offsetParent === null) return;
    const still = prefersReducedMotion();
    const w = new Glide(), h = new Glide(), x = new Glide();
    const leaving = new Set<HTMLElement>();
    const goal = { w: 0, h: 0, x: 0 };
    let node: HTMLElement | null = null;
    let shown = "";
    let unit = 0;
    let boil = 0;
    let last = performance.now();
    let frame = 0;

    const clear = () => {
      leaving.forEach((n) => n.remove());
      leaving.clear();
      node?.remove();
      node = null;
      shown = "";
    };
    const set = (text: string) => {
      const replacing = !!node && !still;
      if (node) {
        if (replacing) sendOff(node, leaving);
        else node.remove();
      }
      node = buildName(text, { size: C.phoneLabelSize * unit, maxWidth: C.phoneLabelMaxWidth * unit });
      el.appendChild(node);
      shown = text;
      const nw = node.offsetWidth, nh = node.offsetHeight;
      goal.w = nw + 2 * C.phoneLabelPadX * unit;
      goal.h = nh + 2 * C.phoneLabelPadY * unit;
      goal.x = (AT.left - BOX.left) * unit + goal.w / 2;
      node.style.transform = `translate(${goal.x - nw / 2}px, ${(AT.middle - BOX.top) * unit - nh / 2}px)`;
      maskLines(node, el.getBoundingClientRect().width / el.offsetWidth || 1);
      if (replacing) riseName(node);
      // It opens where it stands, out of its own middle.
      if (still) { w.set(goal.w); h.set(goal.h); x.set(goal.x); }
      else {
        if (!replacing && w.v === 0) x.set(goal.x);
        w.start(C.shapeIn); h.start(C.shapeIn); x.start(C.shapeIn);
      }
    };
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (el.offsetParent === null) return;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const u = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;
      if (u !== unit) { unit = u; clear(); w.set(0); h.set(0); }
      // Not before the strip has run in and the named project is the one in the middle (lib/useRail.ts).
      if (!shown && !sec.hasAttribute("data-rail-home")) return;
      if (want.current !== shown) set(want.current);
      w.step(goal.w, dt); h.step(goal.h, dt); x.step(goal.x, dt);
      if (still) { w.set(goal.w); h.set(goal.h); x.set(goal.x); }
      else boil += dt * C.jagSpeed;
      if (w.v < 1 || h.v < 1) { el.style.visibility = "hidden"; return; }
      // Round while it is small, as the cursor's lens is.
      const amp = (still ? 0 : C.jag * unit) * Math.min(1, Math.max(0, Math.min(w.v, h.v) - C.size * unit) / (24 * unit));
      el.style.visibility = "visible";
      el.style.clipPath = tornPolygon(x.v, (AT.middle - BOX.top) * unit, w.v, h.v, { pad: 0, amp, grain: C.jagScale / unit, boil, screen: true });
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      clear();
      el.style.visibility = "hidden";
    };
  }, [crossed]);

  return (
    <div className="galleryOver" aria-hidden>
      <div
        ref={host}
        className="railName"
        style={{ left: r(BOX.left), top: r(BOX.top), width: r(BOX.width), height: r(BOX.height) }}
      />
    </div>
  );
}
