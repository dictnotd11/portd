// Writes lib/contentVersions.json: a short hash of every picture under
// public/content, so lib/content.ts can ask for `image.webp?v=<hash>`.
//
// Keystatic saves a new picture under the same name (items/<n>/image.webp),
// so the plain path cannot be cached: it was served max-age=0 and every visit
// asked the network for every picture again before the hero could draw them.
// With the hash in the URL a changed picture is a new URL, and next.config.ts
// lets the browser keep a versioned one for a year. Runs before dev and build;
// the output is gitignored, it is always rebuilt from the files.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const base = join(root, "public");
const out = {};
const walk = (dir) => {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(webp|avif|png|jpe?g|gif|svg)$/i.test(n)) {
      out["/" + relative(base, p).split(sep).join("/")] = createHash("sha256").update(readFileSync(p)).digest("hex").slice(0, 10);
    }
  }
};
walk(join(base, "content"));
writeFileSync(join(root, "lib/contentVersions.json"), JSON.stringify(out, null, 2) + "\n");
console.log(`content: ${Object.keys(out).length} pictures versioned.`);
