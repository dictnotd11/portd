// One-time setup of the live CMS (Keystatic GitHub mode).
//
// Starts the site locally with the admin in GitHub mode and opens it. On the
// page: type https://portd-nu.vercel.app into "Deployed App URL", create the
// GitHub App, install it on dictnotd11/portd. Keystatic then writes four
// variables to .env; this script waits for them, copies them to the clipboard
// and tells you to paste them into Vercel.
import { spawn, execSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";

const KEYS = [
  "KEYSTATIC_GITHUB_CLIENT_ID",
  "KEYSTATIC_GITHUB_CLIENT_SECRET",
  "KEYSTATIC_SECRET",
  "NEXT_PUBLIC_KEYSTATIC_GITHUB_APP_SLUG",
];
const URL = "http://127.0.0.1:3000/keystatic";

const dev = spawn("npm", ["run", "dev", "--", "-H", "127.0.0.1"], {
  stdio: "inherit",
  env: { ...process.env, NEXT_PUBLIC_CMS_GITHUB_IN_DEV: "1" },
});

const vars = () => {
  if (!existsSync(".env")) return null;
  const lines = readFileSync(".env", "utf8").split("\n");
  // Keystatic writes the slug line with a trailing "# https://github.com/apps/…"
  // comment; dotenv drops it, but pasted into Vercel it would become part of
  // the value. Strip it.
  const found = KEYS.map((k) => lines.find((l) => l.startsWith(`${k}=`))?.replace(/\s+#.*$/, ""));
  return found.every(Boolean) ? found.join("\n") : null;
};

setTimeout(() => {
  try { execSync(`open "${URL}"`); } catch { console.log(`\nMở ${URL}\n`); }
}, 6000);

console.log(`
──────────────────────────────────────────────────────────────
 Trên trang vừa mở:
   1. Ô "Deployed App URL" gõ  https://portd-nu.vercel.app
   2. Bấm "Create GitHub App" → GitHub → Create
   3. Cài app vào repo dictnotd11/portd → Install
──────────────────────────────────────────────────────────────
`);

const timer = setInterval(() => {
  const v = vars();
  if (!v) return;
  clearInterval(timer);
  let copied = false;
  try { execSync("pbcopy", { input: v }); copied = true; } catch {}
  console.log(`
──────────────────────────────────────────────────────────────
 Xong phần GitHub. ${copied ? "4 biến đã được copy vào clipboard." : "4 biến nằm trong file .env."}
 Mở https://vercel.com → project portd → Settings →
 Environment Variables → dán (⌘V) vào ô Key → Save → Redeploy.
 Bấm Ctrl+C để tắt server local.
──────────────────────────────────────────────────────────────
`);
}, 2000);

process.on("SIGINT", () => { dev.kill("SIGINT"); process.exit(0); });
