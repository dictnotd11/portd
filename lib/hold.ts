"use client";

import { ScrollTrigger } from "gsap/ScrollTrigger";
import { tokens } from "./tokens";
import { BREAKPOINT } from "./board";

/**
 * A section that holds the page while something runs inside it.
 *
 * The holding itself is CSS. The section is taller than what it draws by the
 * length of its run, and the layer it draws on is `position: sticky`, so the
 * browser keeps that layer still for exactly that stretch of scroll — on the
 * compositor, with no script in the way. That matters most on a phone, where
 * scrolling happens on another thread: a layer switched to `fixed` from a
 * scroll handler is always a frame or two late at both ends of the hold.
 * It also means the page is its full height in the markup, so the browser can
 * put a reloaded page back where it was.
 *
 * What is left for script is to say where the layer stops, and how far
 * through the run the page is.
 *
 * Where it stops: with the part of the layer that matters (`data-focus`, top
 * and bottom in design pixels) in the middle of the window. If that part is
 * taller than the window — a laptop with a short screen, a phone with its
 * toolbars up — the layer is scaled down about that middle until it fits.
 */
export type HoldState = "before" | "held" | "after";

/** The least a held layer is ever scaled to; below this the type is unreadable. */
const SMALLEST = tokens.motion.hold.smallest;

export function holdSection(
  section: HTMLElement,
  stick: HTMLElement,
  /** the run, in design pixels */
  run: number,
  unit: () => number,
  on: (progress: number, state: HoldState) => void,
): { kill: () => void; range: () => { start: number; end: number } } {
  const said = (section.dataset.focus ?? "").split(",").map(Number);
  const focus = said.length === 2 && said.every(Number.isFinite) ? said : null;
  let pad = 0;

  const measure = () => {
    const u = unit();
    const vh = window.innerHeight;
    const top = focus ? focus[0] * u : 0;
    const bottom = focus ? focus[1] * u : stick.offsetHeight;
    const mid = (top + bottom) / 2;
    const room = vh - 2 * Math.min(24, vh * 0.03);
    // A phone on its side is the one window the floor cannot serve: the
    // phone board is drawn for a tall screen, and even at the floor the held
    // layer is taller than 390px of landscape. There a smaller layer beats a
    // cut one, so it is scaled to fit.
    const sideways = window.innerWidth > vh && window.innerWidth < BREAKPOINT;
    const k = Math.max(sideways ? 0 : SMALLEST, Math.min(1, room / Math.max(1, bottom - top)));
    pad = vh / 2 - mid;
    stick.style.top = `${pad}px`;
    stick.style.transformOrigin = `50% ${mid}px`;
    stick.style.transform = k < 0.999 ? `scale(${k.toFixed(4)})` : "";
  };

  const state = (self: ScrollTrigger): HoldState =>
    self.isActive ? "held" : self.progress >= 1 ? "after" : "before";
  const tell = (self: ScrollTrigger) => on(self.progress, state(self));

  measure();
  const st = ScrollTrigger.create({
    trigger: section,
    start: () => `top top+=${pad}`,
    end: () => `+=${run * unit()}`,
    invalidateOnRefresh: true,
    onRefreshInit: measure,
    onUpdate: tell,
    onRefresh: tell,
    onToggle: tell,
  });

  return {
    /** The page scroll the hold starts and ends at. */
    range: () => ({ start: st.start, end: st.end }),
    kill: () => {
      st.kill();
      stick.style.top = "";
      stick.style.transform = "";
      stick.style.transformOrigin = "";
    },
  };
}
