import { srcSetOf } from "@/lib/pictures";

/**
 * An uploaded picture. `sizes` is how wide it is drawn (wider than its frame
 * when a frame crops it); the browser takes the smallest copy that is sharp
 * there. A browser without AVIF takes the upload. The <picture> has no box of
 * its own: the <img> is laid out as if it stood alone. The <source> must be
 * hidden: browsers draw it as an empty box, which in a flex column takes a
 * place and a gap of its own (J11: every picture of a project 80 px lower).
 */
export function Picture({ src, sizes, alt, ...img }: Omit<React.ComponentProps<"img">, "src" | "srcSet"> & { src: string; sizes: string }) {
  const set = srcSetOf(src);
  // eslint-disable-next-line @next/next/no-img-element
  const own = <img alt={alt} decoding="async" {...img} src={src} />;
  if (!set) return own;
  return (
    <picture style={{ display: "contents" }}>
      <source type="image/avif" srcSet={set} sizes={sizes} style={{ display: "none" }} />
      {own}
    </picture>
  );
}
