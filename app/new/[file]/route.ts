import { newPicture } from "@/lib/contentServer";

/**
 * A picture saved in the CMS after this build, by its git id: shown from
 * GitHub through the site's own address, so canvases may draw it, until the
 * build that makes its light copies is up (about a minute). The id is the
 * picture's content, so the browser and Vercel keep it for good.
 */
const TYPES: Record<string, string> = { webp: "image/webp", avif: "image/avif", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", svg: "image/svg+xml" };

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const [, id, ext] = (await params).file.match(/^([0-9a-f]{40})\.(\w+)$/) ?? [];
  const type = TYPES[ext?.toLowerCase()];
  const res = type ? await newPicture(id).catch(() => null) : null;
  if (!res?.ok) return new Response(null, { status: 404 });
  return new Response(res.body, {
    headers: {
      "content-type": type,
      "cache-control": "public, max-age=31536000, s-maxage=31536000, immutable",
      // An SVG opened by itself runs nothing.
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
    },
  });
}
