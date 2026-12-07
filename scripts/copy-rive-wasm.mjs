// The Rive runtime fetches its WASM from a CDN unless told otherwise. We serve
// it ourselves, so the mascot never depends on a third party being reachable.
// The binary has to match the installed runtime exactly, so it is copied on
// every build rather than trusted to stay in step by hand.
import { copyFileSync, mkdirSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const src = require.resolve("@rive-app/canvas/rive.wasm");
mkdirSync("public/rive", { recursive: true });
copyFileSync(src, "public/rive/rive.wasm");
console.log("rive.wasm copied from the installed runtime");
