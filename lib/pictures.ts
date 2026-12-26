import list from "./pictureSizes.json";

/**
 * The copies the build makes of every uploaded picture (scripts/content-versions.mjs),
 * found by the hash in the picture's address (`v` in lib/content.ts).
 */
type Copies = { wide: number; high?: number; made: number[]; canvas?: number };
const copiesOf = (src: string): Copies | undefined =>
  (list.pictures as Record<string, Copies>)[src.split("?v=")[1] ?? ""];
const at = (src: string, width: number, format: string) =>
  `/sized/${src.split("?v=")[1]}-${width}${list.recipe}.${format}`;

/** `srcset` of the copies, the upload itself where it is the lightest at its width. */
export const srcSetOf = (src: string): string | undefined => {
  const c = copiesOf(src);
  if (!c?.made.length) return undefined;
  const set = c.made.map((w) => `${at(src, w, "avif")} ${w}w`);
  // The full width was not worth a copy: the upload serves it.
  if (c.wide <= 2880 && !c.made.includes(c.wide)) set.push(`${src} ${c.wide}w`);
  return set.join(", ");
};

/** A picture's own shape, wide by high; `other` where the build could not read it. */
export const ratioOf = (src: string, other: number): number => {
  const c = copiesOf(src);
  return c?.high ? c.wide / c.high : other;
};

/** The one file a canvas draws: the upload, or a copy when it is far too big. */
export const canvasOf = (src: string): string => {
  const c = copiesOf(src);
  return c?.canvas ? at(src, c.canvas, "webp") : src;
};
