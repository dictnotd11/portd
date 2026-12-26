// Vercel asks this before it builds (vercel.json, ignoreCommand): 0 leaves
// the commit alone, 1 builds it. A Save in the CMS needs no build, the site
// has taken it already (lib/contentServer.ts); one with a new picture does,
// for the picture's light copies. In doubt, it builds.
import { execFileSync } from "node:child_process";
import { isCode } from "./content-rules.mjs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const build = (why) => { console.log(`Building: ${why}.`); process.exit(1); };

/** The last commit this branch was built from. */
const before = process.env.VERCEL_GIT_PREVIOUS_SHA;
if (!before) build("nothing was built before");

/** Every file of a commit: path → git id. */
const files = (sha) => new Map(git("ls-tree", "-rz", sha).split("\0").filter(Boolean).map((l) => {
  const [head, path] = l.split("\t");
  return [path, head.split(" ")[2]];
}));

let was, is;
try {
  // Vercel's copy holds the last ten commits only.
  try { git("cat-file", "-e", `${before}^{commit}`); }
  catch { git("fetch", "--depth=1", "origin", before); }
  was = files(before);
  is = files("HEAD");
} catch (e) {
  build(`the last build's files could not be read (${String(e.message).split("\n")[0]})`);
}

for (const path of new Set([...was.keys(), ...is.keys()])) if (isCode(path) && was.get(path) !== is.get(path)) build(`${path} changed`);
const known = new Set(was.values());
for (const [path, id] of is) if (path.startsWith("public/content/") && !known.has(id)) build(`${path} is a new picture`);
console.log("Only words and places changed: the site shows them without a build.");
