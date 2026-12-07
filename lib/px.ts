/**
 * Design pixels → rem.
 *
 * Every number in this project is a measurement off the Figma frame, and the
 * root font size is set so that 1rem is 16 of those design pixels at any
 * viewport width (see components/RootScale.tsx). Writing a coordinate as rem
 * therefore keeps the composition exactly as drawn while leaving real text to
 * the browser: no transform, no raster scaling, and type that answers to
 * browser zoom.
 */
export const DESIGN_REM = 16;

/** A design-pixel length as a rem string. */
export const r = (px: number) => `${px / DESIGN_REM}rem`;

/** The same, as a bare number of rem, for arithmetic. */
export const rem = (px: number) => px / DESIGN_REM;
