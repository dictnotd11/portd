/**
 * Captions that sit beside a line of text are hung from its cap line: the top
 * of the caption's capitals meets the top of the text's capitals, whatever the
 * two sizes and line heights are. (Owner, 2026-12-16: the small word on the
 * left aligns to the top-left corner of the text, never to its baseline.)
 *
 * The browser places a glyph inside its line box by the font's own metrics,
 * so the distance from a box's top to its cap line is, in em,
 *   lineHeight / 2 + (ascent − descent) / 2 − capHeight.
 * Moraic's numbers below are read from public/fonts/moraic-regular.woff2
 * (hhea ascent 948, descent 329, OS/2 capHeight 704, per 1000 units).
 *
 * The caption's own share is written in em, not rem, so it stays right when a
 * caption's size is clamped (cap12 never goes under 10.5px).
 */
import tokens from "@/design/tokens.json";
import { DESIGN_REM, r } from "./px";

const ASCENT = 0.948;
const DESCENT = 0.329;
const CAP = 0.704;

/** Box top → cap line, in em, for a line height. */
const capDrop = (lineHeight: number) => lineHeight / 2 + (ASCENT - DESCENT) / 2 - CAP;

type Board = "desktop" | "phone";
type Style = { $value: { fontSize: { value: number }; lineHeight: number } };
const scale = tokens.type as unknown as Record<Board, Record<string, Style>>;

const style = (board: Board, name: string) => {
  const s = scale[board][name];
  if (!s) throw new Error(`capline: no type style ${board}.${name} in design/tokens.json`);
  return { px: s.$value.fontSize.value * DESIGN_REM, lh: s.$value.lineHeight };
};

/**
 * The `top` for a caption of style `caption` whose capitals line up with the
 * first line of a text of style `text` whose box starts at `textTop` (design
 * px). Returns a CSS length.
 *
 * `.t` and `.mt` already trim their boxes to the cap line where the engine
 * has `text-box` (globals.css); there both tops are cap lines and the two
 * drops are zero. `--untrimmed` is 1 only in engines without it (Firefox), so
 * the drops apply there alone. `textTrimmed: false` is for a text that is not
 * a `.t`/`.mt` box, whose drop always applies.
 */
export function capTop(board: Board, textTop: number, text: string, caption: string, textTrimmed = true) {
  const t = style(board, text);
  const c = style(board, caption);
  const textDrop = r(+(t.px * capDrop(t.lh)).toFixed(3));
  const textPart = textTrimmed ? `var(--untrimmed) * ${textDrop}` : textDrop;
  return `calc(${r(textTop)} + ${textPart} - var(--untrimmed) * ${capDrop(c.lh).toFixed(4)}em)`;
}

/** The same with a vertical shift applied to `textTop` first (the phone sections' `y`). */
export const capTopAt = (board: Board, textTop: number, shift: number, text: string, caption: string) =>
  capTop(board, textTop - shift, text, caption);
