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
/**
 * On each board, in its own px: the middle of the lens and the furthest right it
 * may reach, the box it is drawn in (room for the longest name and the torn
 * edge), and the name's size and the room round it.
 */
const BOARDS = {
  phone: {
    board: 390, at: { x: 294, y: 456, right: 386 }, box: { left: 180, top: 380, width: 210, height: 152 },
    tracking: -0.02, size: C.phoneLabelSize, max: C.phoneLabelMaxWidth, padX: C.phoneLabelPadX, padY: C.phoneLabelPadY,
  },
  // A tablet, or a phone on its side: the cursor's own sizes, for a finger only.
  desk: {
    board: 1440, at: { x: 1006, y: 636, right: 1190 }, box: { left: 868, top: 550, width: 330, height: 172 },
    tracking: -0.05, size: C.labelSize, max: C.labelMaxWidth, padX: C.labelPadX, padY: C.labelPadY,
  },
} as const;

/**
 * The cursor's name lens on the Works page under a finger (owner, 2026-12-26: *đưa
 * phần cursor hover xuống mobile nhưng không trigger khi hover mà sẽ cứ ở
 * đó*). A finger has no cursor, so the lens does not follow anything: on the
 * phone it stands on the middle poster's lower right corner (Figma 117:1742).
 * While the strip is on the move it is a small circle, the size of the
 * cursor's head; once a poster has come to the middle it opens round that
 * project's name (owner, 2026-12-26: *cursor sẽ thu nhỏ lại thành 1 shape
 * tròn cho đến khi một thumbnail đã focus ở center thì mới expand ra lại*).
 * The old name goes up behind its masks as the circle closes, the new one
 * comes from below as it opens.
 *
 * It lies over the strip's canvas, on a layer laid out as the board is, and
 * lets the finger through to the poster.
 */
export default function RailName({ name, on }: { name: string; on: keyof typeof BOARDS }) {
  const { board, at: AT, box: BOX, tracking, size, max, padX, padY } = BOARDS[on];
  const host = useRef<HTMLDivElement>(null);
  const want = useRef(name);
  want.current = name;
  const crossed = useCrossed();

  useEffect(() => {
    const el = host.current;
    const sec = el?.closest<HTMLElement>("[data-section]");
    if (!el || !sec || el.offsetParent === null) return;
    // With a mouse the desktop board names the poster on the cursor.
    if (on === "desk" && !window.matchMedia("(hover: none)").matches) return;
    const still = prefersReducedMotion();
    const w = new Glide(), h = new Glide(), x = new Glide();
    const leaving = new Set<HTMLElement>();
    const goal = { w: 0, h: 0, x: 0 };
    let node: HTMLElement | null = null;
    let shown = "";
    let state: "none" | "circle" | "name" = "none";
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
      state = "none";
    };
    const aim = (gw: number, gh: number) => {
      goal.w = gw;
      goal.h = gh;
      // Centred on its place, a wide one kept inside the board.
      goal.x = Math.min(AT.x * unit, AT.right * unit - gw / 2) - BOX.left * unit;
      // It opens where it stands, out of its own middle.
      if (w.v === 0) x.set(goal.x);
      if (still) { w.set(goal.w); h.set(goal.h); x.set(goal.x); }
      else { w.start(C.shapeIn); h.start(C.shapeIn); x.start(C.shapeIn); }
    };
    /** The strip is on the move: the name leaves and the pink closes to a circle. */
    const close = () => {
      if (node) sendOff(node, leaving);
      node = null;
      shown = "";
      state = "circle";
      aim(C.size * unit, C.size * unit);
    };
    const open = (text: string) => {
      node?.remove();
      node = buildName(text, { size: size * unit, maxWidth: max * unit, tracking });
      el.appendChild(node);
      shown = text;
      state = "name";
      const nw = node.offsetWidth, nh = node.offsetHeight;
      aim(nw + 2 * padX * unit, nh + 2 * padY * unit);
      node.style.transform = `translate(${goal.x - nw / 2}px, ${(AT.y - BOX.top) * unit - nh / 2}px)`;
      maskLines(node, el.getBoundingClientRect().width / el.offsetWidth || 1);
      // The pink is part open by the time the name comes.
      if (!still) riseName(node, C.shapeIn * 0.4);
    };
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (el.offsetParent === null) return;
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      const u = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;
      if (u !== unit) { unit = u; clear(); w.set(0); h.set(0); }
      // Not before the strip has run in (lib/useRail.ts); then a circle until a poster is in place.
      const centred = sec.hasAttribute("data-rail-centred");
      if (state === "none" && !sec.hasAttribute("data-rail-home")) return;
      if (centred ? want.current !== shown : state !== "circle") {
        if (still || centred) open(want.current);
        else close();
      }
      w.step(goal.w, dt); h.step(goal.h, dt); x.step(goal.x, dt);
      if (still) { w.set(goal.w); h.set(goal.h); x.set(goal.x); }
      else boil += dt * C.jagSpeed;
      if (w.v < 1 || h.v < 1) { el.style.visibility = "hidden"; return; }
      // Round while it is small, as the cursor's lens is.
      const amp = (still ? 0 : C.jag * unit) * Math.min(1, Math.max(0, Math.min(w.v, h.v) - C.size * unit) / (24 * unit));
      el.style.visibility = "visible";
      el.style.clipPath = tornPolygon(x.v, (AT.y - BOX.top) * unit, w.v, h.v, { pad: 0, amp, grain: C.jagScale / unit, boil, screen: true });
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
      clear();
      el.style.visibility = "hidden";
    };
  }, [crossed, on, AT, BOX, tracking, size, max, padX, padY]);

  return (
    <div className="galleryOver" aria-hidden style={{ width: r(board) }}>
      <div
        ref={host}
        className="railName"
        data-pad={`${padX},${padY}`}
        style={{ left: r(BOX.left), top: r(BOX.top), width: r(BOX.width), height: r(BOX.height) }}
      />
    </div>
  );
}
