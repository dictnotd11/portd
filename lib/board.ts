/**
 * The two boards and where one hands over to the other.
 *
 * Both are drawn at a fixed size and scaled to the window, so the question
 * at any width is which drawing, and how big.
 *
 * The desktop board is 1440 wide. Scaled down to a tablet in portrait its
 * captions were six pixels tall, so it is not used below 1024.
 *
 * The phone board is 390 wide. It scales up with the window to 520 and stops:
 * past that the type is poster-sized and a section no longer fits a screen.
 * On anything wider — a tablet in portrait — it stays 520 wide in the middle
 * of the page.
 *
 * The numbers are design tokens (design/tokens.json); the stylesheet's copy
 * of them is generated from the same file.
 */
import { tokens } from "./tokens";

export const BREAKPOINT = tokens.board.breakpoint;
export const DESKTOP_W = tokens.board.desktop.width;
export const PHONE_W = tokens.board.phone.width;
export const PHONE_MAX = tokens.board.phone.maxWidth;
const REM = tokens.board.rem;

/** Root font size, in CSS pixels, for a window this wide: 1rem is 16 design px. */
export const rootSize = (w: number) =>
  w < BREAKPOINT ? (Math.min(w, PHONE_MAX) / PHONE_W) * REM : (w / DESKTOP_W) * REM;

/** The same thing as a script for the document head, before first paint. */
export const ROOT_SIZE_JS =
  `(w<${BREAKPOINT}?Math.min(w,${PHONE_MAX})/${PHONE_W}:w/${DESKTOP_W})*${REM}`;
