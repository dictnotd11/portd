// The Projects table (/keystatic/projects) in local mode: read and write
// content/works.json and its pictures on disk, like Keystatic's own local
// mode. Only under `npm run dev` without NEXT_PUBLIC_CMS_GITHUB_IN_DEV; the
// live site saves by committing to GitHub from the browser and this answers
// 404 there.
import { promises as fs } from "node:fs";
import path from "node:path";

export const dynamic = "force-dynamic";

const ROOT = process.cwd();
const FILE = path.join(ROOT, "content/works.json");
const PICTURES = path.join(ROOT, "public/content/works");

const local = () => process.env.NODE_ENV === "development" && !process.env.NEXT_PUBLIC_CMS_GITHUB_IN_DEV;
const notHere = () => new Response("Not found", { status: 404 });

/** Only pictures of Works, and no way out of their folder. */
function pictureFile(rel: string): string | null {
  if (!rel.startsWith("public/content/works/")) return null;
  const abs = path.normalize(path.join(ROOT, rel));
  return abs.startsWith(PICTURES + path.sep) ? abs : null;
}

export async function GET() {
  if (!local()) return notHere();
  const text = await fs.readFile(FILE, "utf8");
  return Response.json({ text, head: null }, { headers: { "cache-control": "no-store" } });
}

type Body = { base: string; text: string; add: { path: string; base64: string }[]; remove: string[] };

export async function POST(req: Request) {
  if (!local()) return notHere();
  const b = (await req.json()) as Body;
  const now = await fs.readFile(FILE, "utf8");
  if (now !== b.base) return Response.json({ error: "stale" }, { status: 409 });
  for (const a of b.add) {
    const abs = pictureFile(a.path);
    if (!abs) return Response.json({ error: `bad path ${a.path}` }, { status: 400 });
    await fs.mkdir(path.dirname(abs), { recursive: true });
    await fs.writeFile(abs, Buffer.from(a.base64, "base64"));
  }
  for (const r of b.remove) {
    const abs = pictureFile(r);
    if (abs) await fs.rm(abs, { force: true });
  }
  JSON.parse(b.text); // refuse to write anything that is not JSON
  await fs.writeFile(FILE, b.text);
  return Response.json({ ok: true });
}
