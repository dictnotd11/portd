// Writes lib/contentVersions.json: a short hash of every picture under
// public/content, so lib/content.ts can ask for `image.webp?v=<hash>`.
//
// Keystatic saves a new picture under the same name (items/<n>/image.webp),
// so the plain path cannot be cached: it was served max-age=0 and every visit
// asked the network for every picture again before the hero could draw them.
// With the hash in the URL a changed picture is a new URL, and next.config.ts
// lets the browser keep a versioned one for a year. Runs before dev and build;
// the output is gitignored, it is always rebuilt from the files.
//
// And the copies the site shows (2026-12-22): a phone was sent 6.5 MB of
// 1600-2400 px pictures for frames 160-450 px wide. The rules:
// - Every copy is made from the file the owner uploaded, never from a copy, so
//   a picture he has compressed already is compressed once more at most.
// - AVIF with full colour (4:4:4). WebP keeps a quarter of the colour, and the
//   site's reds and pinks bled at the edges of type and icons (measured: the
//   worst 1% of pixels off by up to 16 of 255 in WebP at 90, 7 in this).
// - Each copy is compared with its picture (`near`), and made again at a higher
//   quality until nobody can tell them apart.
// - A copy that is not clearly lighter than the upload is thrown away and the
//   upload itself is sent, byte for byte.
// - The colour profile stays (a Mac's Display P3 pictures keep their colours).
// Copies: public/sized/<hash>-<width>.avif; for canvases, which need one plain
// file, a WebP of a picture that is far too big for them. lib/pictureSizes.json
// lists them (lib/pictures.ts). Both gitignored; the work is kept in
// .next/cache, which Vercel brings back, so only a new picture costs time.
// Without sharp the uploads are sent.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const base = join(root, "public");
const out = {};
/** Git's own id of a file, to know a picture again wherever the CMS has moved it (lib/contentServer.ts). */
const gitId = (bytes) => createHash("sha1").update(`blob ${bytes.length}\0`).update(bytes).digest("hex");
const ids = {};
const walk = (dir) => {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(webp|avif|png|jpe?g|gif|svg)$/i.test(n)) {
      const bytes = readFileSync(p), path = "/" + relative(base, p).split(sep).join("/");
      out[path] = createHash("sha256").update(bytes).digest("hex").slice(0, 10);
      ids[gitId(bytes)] ??= `${path}?v=${out[path]}`;
    }
  }
};
walk(join(base, "content"));
writeFileSync(join(root, "lib/contentVersions.json"), JSON.stringify(out, null, 2) + "\n");
writeFileSync(join(root, "lib/builtFiles.json"), JSON.stringify({ spec: gitId(readFileSync(join(root, "design/site.yaml"))), pictures: ids }, null, 2) + "\n");
console.log(`content: ${Object.keys(out).length} pictures versioned.`);

const STEPS = [480, 960, 1440, 1920];
/** Wider than any screen this site is drawn for at 2x. */
const WIDEST = 2880;
const QUALITIES = [85, 90, 95];
/** What a canvas can show of a poster: its widest at 2x. */
const CANVAS = 1600;
/** Raise it when the settings above change: the copies are cached for good. */
const RECIPE = "a";

/** Light and two colour planes of raw RGB. */
const planes = (rgb) => {
  const n = rgb.length / 3;
  const y = new Float32Array(n), u = new Float32Array(n), v = new Float32Array(n);
  for (let i = 0, k = 0; i < n; i++) {
    const r = rgb[k++], g = rgb[k++], b = rgb[k++];
    y[i] = 0.299 * r + 0.587 * g + 0.114 * b;
    u[i] = -0.169 * r - 0.331 * g + 0.5 * b;
    v[i] = 0.5 * r - 0.419 * g - 0.081 * b;
  }
  return [y, u, v];
};

/**
 * Whether two raw pictures read as the same one: the structure of every 8 px
 * block (SSIM) on the whole and in the worst 1% of blocks, and the colour of
 * the worst 1% of pixels, where thin red type and icons sit.
 */
const near = (a, b, width, height) => {
  const [ya, ua, va] = planes(a), [yb, ub, vb] = planes(b);
  const blocks = [];
  for (let y = 0; y + 8 <= height; y += 8) for (let x = 0; x + 8 <= width; x += 8) {
    let ma = 0, mb = 0, aa = 0, bb = 0, ab = 0;
    for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
      const k = (y + j) * width + x + i, p = ya[k], q = yb[k];
      ma += p; mb += q; aa += p * p; bb += q * q; ab += p * q;
    }
    ma /= 64; mb /= 64;
    aa = aa / 64 - ma * ma; bb = bb / 64 - mb * mb; ab = ab / 64 - ma * mb;
    blocks.push(((2 * ma * mb + 6.5) * (2 * ab + 58.5)) / ((ma * ma + mb * mb + 6.5) * (aa + bb + 58.5)));
  }
  if (!blocks.length) return true;
  blocks.sort((p, q) => p - q);
  const off = [];
  for (let k = 0; k < ua.length; k += 5) off.push(Math.hypot(ua[k] - ub[k], va[k] - vb[k]));
  off.sort((p, q) => p - q);
  const mean = blocks.reduce((p, q) => p + q, 0) / blocks.length;
  return mean >= 0.985 && blocks[Math.floor(blocks.length * 0.01)] >= 0.95 && off[Math.floor(off.length * 0.99)] <= 8;
};

const sizes = {};
try {
  const { default: sharp } = await import("sharp");
  const dir = join(base, "sized"), kept = join(root, ".next/cache/sized");
  mkdirSync(dir, { recursive: true });
  mkdirSync(kept, { recursive: true });
  // One entry per picture, however many projects carry the same file.
  const pictures = new Map(Object.entries(out).filter(([p]) => /\.(webp|avif|png|jpe?g)$/i.test(p)).map(([p, h]) => [h, p]));

  /** The picture `width` wide in `format`, or null when the upload is as light. */
  const copy = async (file, hash, width, wide, format) => {
    const name = `${hash}-${width}${RECIPE}.${format}`;
    const at = join(kept, name), none = `${at}.none`;
    if (!existsSync(at) && !existsSync(none)) {
      const drawn = () => sharp(file).rotate().resize({ width }).keepIccProfile();
      const raw = (from) => from.flatten({ background: "#fff" }).toColourspace("srgb").raw().toBuffer({ resolveWithObject: true });
      const want = await raw(sharp(await drawn().png({ compressionLevel: 1 }).toBuffer()));
      let made;
      for (const quality of QUALITIES) {
        made = await (format === "avif"
          ? drawn().avif({ quality, chromaSubsampling: "4:4:4", effort: 3 })
          : drawn().webp({ quality: quality + 5, smartSubsample: true })
        ).toBuffer();
        const got = await raw(sharp(made));
        if (near(want.data, got.data, want.info.width, want.info.height)) break;
      }
      // At the picture's own width a copy must earn its place: it is a second compression.
      const limit = statSync(file).size * (width === wide ? 0.8 : 1);
      if (made.length < limit) writeFileSync(at, made);
      else writeFileSync(none, "");
    }
    if (!existsSync(at)) return null;
    copyFileSync(at, join(dir, name));
    return width;
  };

  const queue = [...pictures];
  const work = async () => {
    for (let next = queue.shift(); next; next = queue.shift()) {
      const [hash, path] = next;
      const file = join(base, path);
      try {
        // As it is shown: a phone photo turned by its EXIF note swaps its sides.
        const { width, height, orientation = 1, pages = 1 } = await sharp(file).metadata();
        if (pages > 1) continue; // animated
        const wide = orientation >= 5 ? height : width;
        const top = Math.min(wide, WIDEST);
        const made = [];
        for (const w of [...STEPS.filter((s) => s < top * 0.9), top]) if (await copy(file, hash, w, wide, "avif")) made.push(w);
        const canvas = wide > CANVAS && (await copy(file, hash, CANVAS, wide, "webp"));
        sizes[hash] = { wide, made, ...(canvas ? { canvas } : {}) };
      } catch (e) {
        console.warn(`content: ${path} is sent as it is (${e.message})`);
      }
    }
  };
  await Promise.all([work(), work(), work()]);
} catch (e) {
  console.warn(`content: no copies (${e.message})`);
}
const inOrder = Object.fromEntries(Object.entries(sizes).sort(([a], [b]) => (a < b ? -1 : 1)));
writeFileSync(join(root, "lib/pictureSizes.json"), JSON.stringify({ recipe: RECIPE, pictures: inOrder }, null, 2) + "\n");
console.log(`content: ${Object.keys(sizes).length} pictures sized.`);
