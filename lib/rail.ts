/**
 * The rail on the Works page: the poster deck of the hero, run as a picker.
 *
 * WHAT THE DESIGN DRAWS
 * The three green sheets on each Works frame are the hero's own sheet, the
 * silhouette in lib/posters.ts, standing in three places. Fitted to them
 * (scripted, IoU 0.82–0.94 on both boards) all three come out at the same
 * turn, 61 degrees, and differ only in where they are and how big: one sheet
 * caught at three moments of one flight. The big one in the middle is the
 * project being looked at. The one it came from (where the next project
 * waits) and the one it goes to (where the last one went) are the two beside
 * it, smaller, running off the board:
 *
 *   desktop  next below the middle one, previous above it: the deck rises
 *            up the right of the board, as the hero's does.
 *   phone    next lower left, previous upper right and far smaller: the deck
 *            rises across the board and away.
 *
 * WHAT THIS MODULE DOES WITH IT
 * A sheet's position on the rail is a number u: 0 is the middle slot, +1 the
 * next, -1 the previous. Past ±1 the rail carries on along the same line to a
 * place off the board, found by walking, so a sheet arrives and leaves by
 * crossing the screen's edge at full strength, never by fading.
 * Between slots the centre follows a Catmull-Rom curve through all five
 * places, the size changes geometrically and the turn linearly.
 */
import { DEFAULT_TUNING } from "./posterTuning";
import { type Place, sheetAt } from "./posters";
import { tokens } from "./tokens";

export type RailPath = {
  /** The board, in its own design pixels. */
  board: { w: number; h: number };
  /** Next (+1), current (0), previous (-1), as fitted to the frame. */
  slots: { next: Place; current: Place; prev: Place };
  /**
   * How far round the board the screen can show beyond it, in board pixels:
   * a window wider or taller than the board's own proportions. A sheet is off
   * stage only once it is past this.
   */
  margin: { x: number; y: number };
  /**
   * How the board meets a window too short for it while the page is held.
   * scale: shrunk about its middle until it fits (the desktop, as the home
   * page's held sections are). pin: kept at full size, the page scrolls down
   * to the board's bottom edge and holds there (the phone: shrunk, its
   * captions came out eight pixels tall on an iPhone with Safari's bars up).
   */
  fit: "scale" | "pin";
};

// Fitted to Works frame 39:140 (Vector 5629, 5630, 5631).
export const DESK_RAIL: RailPath = {
  board: { w: 1440, h: 800 },
  slots: {
    next: { x: 1202.9, y: 824.21, spin: 1.0561, scale: 1.1829 },
    current: { x: 1091.19, y: 441.18, spin: 1.0656, scale: 1.5065 },
    prev: { x: 847.28, y: 41.29, spin: 1.1135, scale: 1.0879 },
  },
  margin: { x: 0, y: tokens.motion.rail.desktopMargin },
  fit: "scale",
};

// Fitted to Works – Mobile frame 39:416 (Group 2147203215).
export const PHONE_RAIL: RailPath = {
  board: { w: 390, h: 839 },
  slots: {
    next: { x: -54.48, y: 445.59, spin: 1.1061, scale: 0.6545 },
    current: { x: 215.92, y: 407.78, spin: 1.0657, scale: 0.7447 },
    prev: { x: 386.92, y: 305.22, spin: 0.851, scale: 0.3099 },
  },
  margin: { x: tokens.motion.rail.phoneMarginX, y: tokens.motion.rail.phoneMarginY },
  fit: "pin",
};

/** Is a sheet at this place wholly outside everything the screen can show? */
function offStage(at: Place, path: RailPath) {
  const s = sheetAt(at, 0, 0, 0, DEFAULT_TUNING);
  const { w, h } = path.board;
  const { x: mx, y: my } = path.margin;
  return s.x > w + mx || s.x + s.w < -mx || s.y > h + my || s.y + s.h < -my;
}

/** A place carried on past `edge`, away from `from`, by k slot-lengths. */
function beyond(from: Place, edge: Place, k: number): Place {
  return {
    x: edge.x + (edge.x - from.x) * k,
    y: edge.y + (edge.y - from.y) * k,
    spin: edge.spin + (edge.spin - from.spin) * k,
    // Size keeps its ratio from slot to slot, so it never runs through zero.
    scale: edge.scale * Math.pow(edge.scale / from.scale, k),
  };
}

const ENDS = new WeakMap<RailPath, Place[]>();
/** The five places of the rail, u = -2 … +2. */
export function placesOf(path: RailPath): Place[] {
  const hit = ENDS.get(path);
  if (hit) return hit;
  const { next, current, prev } = path.slots;
  const walk = (edge: Place) => {
    let k = 0.25;
    while (k < 6 && !offStage(beyond(current, edge, k), path)) k += 0.05;
    // A little further, for the flutter and the bob, which reach past the
    // sheet's resting outline.
    return beyond(current, edge, k + 0.15);
  };
  const places = [walk(prev), prev, current, next, walk(next)];
  ENDS.set(path, places);
  return places;
}

const cr = (p0: number, p1: number, p2: number, p3: number, t: number) =>
  0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (-p0 + 3 * p1 - 3 * p2 + p3) * t * t * t);

/** Where a sheet is at rail position u (clamped to -2 … +2). */
export function placeAt(u: number, path: RailPath): Place {
  const P = placesOf(path);
  const v = Math.max(-2, Math.min(2, u)) + 2; // 0 … 4
  const i = Math.min(3, Math.floor(v));
  const t = v - i;
  const at = (j: number) => P[Math.max(0, Math.min(4, j))];
  // Phantom points past the ends continue the end segments.
  const p0 = i === 0 ? beyond(P[1], P[0], 1) : at(i - 1);
  const p1 = at(i), p2 = at(i + 1);
  const p3 = i + 2 > 4 ? beyond(P[3], P[4], 1) : at(i + 2);
  return {
    x: cr(p0.x, p1.x, p2.x, p3.x, t),
    y: cr(p0.y, p1.y, p2.y, p3.y, t),
    spin: p1.spin + (p2.spin - p1.spin) * t,
    scale: p1.scale * Math.pow(p2.scale / p1.scale, t),
  };
}

/** How much scroll the page holds for a deck of `count`, in board pixels. */
export const runOf = (run: { lead: number; step: number; tail: number }, count: number) =>
  run.lead + run.step * Math.max(0, count - 1) + run.tail;

/** The project the scroll asks for: whole numbers only, a push per step. */
export function aimAt(scrolled: number, run: { lead: number; step: number }, count: number) {
  return Math.max(0, Math.min(count - 1, Math.round((scrolled - run.lead) / run.step)));
}
