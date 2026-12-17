// Fails the build if the site could paint a fallback face and swap it, or
// load a canvas picture with no second chance (rule 7)
// (owner, 2026-12-17: "không được phép mắc lại lỗi này"). Runs in prebuild and
// as `npm run fonts:check`. Why each rule exists: lib/fonts.ts.
//
//   node scripts/check-fonts.mjs          check
//   node scripts/check-fonts.mjs --accept record the current font files' hashes
//                                          (only after giving a changed font a
//                                          new file name)
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync, existsSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const read = (p) => readFileSync(join(root, p), "utf8");
const fail = [];

// 1. Every @font-face blocks, never swaps, and points at a file that exists.
const css = read("app/globals.css");
const faces = [...css.matchAll(/@font-face\s*{([^}]*)}/g)].map((m) => m[1]);
const files = [];
for (const body of faces) {
  const file = /url\("\/fonts\/([^"]+)"\)/.exec(body)?.[1];
  const display = /font-display:\s*([a-z]+)/.exec(body)?.[1];
  if (!file) { fail.push("an @font-face in app/globals.css does not load from /fonts/"); continue; }
  files.push(file);
  if (display !== "block") fail.push(`@font-face ${file}: font-display must be block, is ${display ?? "missing"}`);
  if (!existsSync(join(root, "public/fonts", file))) fail.push(`@font-face ${file}: public/fonts/${file} is missing`);
}

// 2. lib/fonts.ts FACES lists exactly those files (it drives the preloads and fontsReady()).
const lib = read("lib/fonts.ts");
const listed = [...lib.matchAll(/file:\s*"([^"]+)"/g)].map((m) => m[1]);
for (const f of files) if (!listed.includes(f)) fail.push(`lib/fonts.ts FACES is missing ${f}: it would not be preloaded or awaited`);
for (const f of listed) if (!files.includes(f)) fail.push(`lib/fonts.ts FACES lists ${f}, which has no @font-face`);
if (!read("app/(site)/layout.tsx").includes("FACES.map")) fail.push("app/(site)/layout.tsx no longer preloads every face from FACES");

// 3. Every file in public/fonts is a face (no stray font drawn by name somewhere).
for (const f of readdirSync(join(root, "public/fonts"))) {
  if (/\.(woff2?|ttf|otf)$/.test(f) && !files.includes(f)) fail.push(`public/fonts/${f} has no @font-face`);
}

// 4. The fonts are cached for good.
const conf = read("next.config.ts");
if (!/source:\s*"\/fonts\/:file\*"/.test(conf) || !/max-age=31536000,\s*immutable/.test(conf)) {
  fail.push("next.config.ts must serve /fonts/* with Cache-Control: public, max-age=31536000, immutable");
}

// 5. Nothing waits on document.fonts.ready except lib/fonts.ts: it does not
//    wait for faces that have not been asked for yet.
const walk = (dir) => readdirSync(dir).flatMap((n) => {
  const p = join(dir, n);
  if (statSync(p).isDirectory()) return n === "node_modules" || n.startsWith(".") ? [] : walk(p);
  return /\.(tsx?|jsx?|mjs)$/.test(n) ? [p] : [];
});
for (const p of ["app", "components", "lib"].flatMap((d) => walk(join(root, d)))) {
  const rel = relative(root, p);
  if (rel === "lib/fonts.ts") continue;
  const src = readFileSync(p, "utf8");
  if (src.includes("document.fonts.ready")) fail.push(`${rel}: waits on document.fonts.ready; use fontsReady() from lib/fonts.ts`);
  // 7. A picture drawn on a canvas loads through loadArt (lib/art.ts), which
  //    asks again when a request fails: a bare new Image() that failed once
  //    left the hero's posters blank for the whole visit (2026-12-17).
  if (rel !== "lib/art.ts" && !rel.startsWith("app/keystatic/") && /new Image\(/.test(src)) fail.push(`${rel}: new Image() with no retry; use loadArt() from lib/art.ts`);
}

// 6. A font file never changes under the same name: browsers keep it a year.
const lockPath = join(root, "design/fonts.lock.json");
const hashes = Object.fromEntries(files.map((f) => [f, createHash("sha256").update(readFileSync(join(root, "public/fonts", f))).digest("hex").slice(0, 16)]));
if (process.argv.includes("--accept")) {
  writeFileSync(lockPath, JSON.stringify(hashes, null, 2) + "\n");
  console.log("fonts: recorded", Object.keys(hashes).length, "files in design/fonts.lock.json");
  process.exit(0);
}
const lock = existsSync(lockPath) ? JSON.parse(readFileSync(lockPath, "utf8")) : {};
for (const [f, h] of Object.entries(hashes)) {
  if (!lock[f]) fail.push(`public/fonts/${f} is not in design/fonts.lock.json: run npm run fonts:check -- --accept`);
  else if (lock[f] !== h) fail.push(`public/fonts/${f} changed under the same name; visitors keep the old one for a year. Give it a new file name, then npm run fonts:check -- --accept`);
}

if (fail.length) {
  console.error("Font check failed: the site could paint a fallback face and swap it.\n- " + fail.join("\n- "));
  process.exit(1);
}
console.log(`fonts: ${files.length} faces block, preloaded, awaited and cached for good.`);
