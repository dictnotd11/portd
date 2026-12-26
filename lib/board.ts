/**
 * The two boards and where one hands over to the other.
 *
 * Both are drawn at a fixed size and scaled to the window, so the question
 * at any width is which drawing, and how big.
 *
 * The desktop board is 1440 wide. Scaled down to a tablet in portrait its
 * captions were six pixels tall, so it is used from 1024 up, only in a window
 * wider than tall, and for a phone on its side (DESK_MEDIA).
 *
 * The phone board is 390 wide. It scales up with the window to 520 and stops:
 * past that the type is poster-sized and a section no longer fits a screen.
 * On anything wider — a tablet in portrait — it stays 520 wide in the middle
 * of the page, until the window is larger both ways than an 820 × 1180 tablet:
 * a larger tablet is that one scaled whole (owner, 2026-12-26).
 *
 * The numbers are design tokens (design/tokens.json); the stylesheet's copy
 * of them is generated from the same file.
 */
import { tokens } from "./tokens";

export const BREAKPOINT = tokens.board.breakpoint;
export const DESKTOP_W = tokens.board.desktop.width;
export const PHONE_W = tokens.board.phone.width;
export const PHONE_MAX = tokens.board.phone.maxWidth;
const { width: TAB_W, height: TAB_H } = tokens.board.phone.tablet;
const REM = tokens.board.rem;
const { maxHeight: SIDE_H, minWidth: SIDE_W } = tokens.board.sideways;

/**
 * The windows that get the desktop board, all of them wider than tall: from
 * the breakpoint up, and a phone on its side, which is a small tablet on its side (owner, 2026-12-26). The
 * type keeps the tablet's proportions and scales with the window. The
 * stylesheet's other half of it is PHONE_MEDIA (scripts/tokens.mjs, globals.css).
 */
export const DESK_MEDIA = `(min-width: ${BREAKPOINT}px) and (orientation: landscape), (min-width: ${SIDE_W}px) and (max-height: ${SIDE_H}px) and (orientation: landscape)`;
/** The same, for a page `w` wide in a window `h` tall. */
export const isDesk = (w: number, h: number) => w > h && (w >= BREAKPOINT || (w >= SIDE_W && h <= SIDE_H));

/** Root font size, in CSS pixels, for a window this wide: 1rem is 16 design px. */
export const rootSize = (w: number, h: number) =>
  isDesk(w, h) ? (w / DESKTOP_W) * REM : (Math.max(Math.min(w, PHONE_MAX), PHONE_MAX * Math.min(w / TAB_W, h / TAB_H)) / PHONE_W) * REM;

/** The same thing as a script for the document head, before first paint. */
export const ROOT_SIZE_JS =
  `(w>innerHeight&&(w>=${BREAKPOINT}||w>=${SIDE_W}&&innerHeight<=${SIDE_H})?w/${DESKTOP_W}:Math.max(Math.min(w,${PHONE_MAX}),${PHONE_MAX}*Math.min(w/${TAB_W},innerHeight/${TAB_H}))/${PHONE_W})*${REM}`;
