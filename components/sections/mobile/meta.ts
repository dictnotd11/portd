/**
 * The mobile board.
 *
 * Its own composition, measured off frame 17:178 — 390 wide — and not a
 * reflow of the desktop one. The heights are the frame's own, so the stage
 * is exactly as tall as the design and every section sits where it is drawn.
 */
import { fromContent } from "@/lib/contentNow";
import { HEIGHT as M_HERO_H } from "../HeroMobile";
import { M_ABOUT_H } from "./AboutMobile";
import { M_WORKS_H, M_REEL_RUN } from "./WorksMobile";
import { M_SERVICES_H, M_SVC_RUN } from "./ServicesMobile";
import { M_FLIGHT_RUN } from "@/lib/flightRun";
import { PHONE_FLIGHT_H } from "@/lib/flight";

/**
 * Two of these are taller than the frame draws them, and on purpose: the
 * frame stops at a headline where the desktop board carries a list — six
 * projects, three services — so those two sections are as tall as the
 * headline plus what the list under it needs. Every section below simply
 * moves down, because the layout is cumulative.
 *
 * One of the frame's sections is not here at all. It drew a Showcase between
 * Projects and Skill — a headline, a billboard, and the line about her — and
 * the desktop board has no such section. The two boards say the same things
 * in the same order, so the phone does not carry a section the desktop never
 * had; the ones below it move up by its height, as the sum does on its own.
 */
export const M_HEIGHTS = {
  hero: M_HERO_H,
  // PHONE_FLIGHT_H in lib/flight.ts (Intro, the posters' band, Skills), plus the scroll it holds for.
  get flight() { return PHONE_FLIGHT_H + M_FLIGHT_RUN; },
  // The frame's 780, opened up (owner, 2026-12-22; components/sections/mobile/AboutMobile.tsx).
  about: M_ABOUT_H,
  // The two that hold the page are as tall as what they draw plus the scroll
  // they hold it for; see components/sections/index.ts.
  get services() { return M_SERVICES_H + M_SVC_RUN; },
  get works() { return M_WORKS_H + M_REEL_RUN; },
  lively: 680, // 800 until MoreWorks › Bio was taken out (2026-12-16); the notes end at ~600.
  contact: 800,
} as const;

export type MSectionId = keyof typeof M_HEIGHTS;

export const M_ACTIVE: MSectionId[] = [
  "hero",
  "flight",
  "about",
  "works",
  "services",
  "lively",
  "contact",
];

export const M_WIDTH = 390;
export let mStageHeight: number = fromContent(() => M_ACTIVE.reduce((h, id) => h + M_HEIGHTS[id], 0), (x) => (mStageHeight = x));

/** Where each section starts on the board. */
export function mLayout(): { id: MSectionId; top: number }[] {
  let top = 0;
  return M_ACTIVE.map((id) => {
    const at = top;
    top += M_HEIGHTS[id];
    return { id, top: at };
  });
}
