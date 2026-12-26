// The CMS's list tables (app/keystatic/lists) in local mode: read and write
// content/<entry>.json and its pictures on disk, like Keystatic's own local
// mode. Only under `npm run dev` without NEXT_PUBLIC_CMS_GITHUB_IN_DEV; the
// live site saves by committing to GitHub from the browser and this answers
// 404 there.
import { promises as fs } from "node:fs";
import path from "node:path";
import { LISTS, type ListDef } from "../../../../keystatic/lists/lists";

export const dynamic = "force-dynamic";

const ROOT = process.cwd();
const fileOf = (def: ListDef) => path.join(ROOT, def.file);

const local = () => process.env.NODE_ENV === "development" && !process.env.NEXT_PUBLIC_CMS_GITHUB_IN_DEV;
const notHere = () => new Response("Not found", { status: 404 });

type Ctx = { params: Promise<{ entry: string }> };
const listOf = async (ctx: Ctx): Promise<ListDef | undefined> => (local() ? LISTS[(await ctx.params).entry] : undefined);

/** Only the list's own pictures, and no way out of their folder. */
function pictureFile(def: ListDef, rel: string): string | null {
  const abs = path.normalize(path.join(ROOT, rel));
  return abs.startsWith(path.join(ROOT, "public/content", def.folder) + path.sep) ? abs : null;
}

export async function GET(_: Request, ctx: Ctx) {
  const def = await listOf(ctx);
  if (!def) return notHere();
  const text = await fs.readFile(fileOf(def), "utf8");
  return Response.json({ text, head: null }, { headers: { "cache-control": "no-store" } });
}

type Body = { base: string; text: string; add: { path: string; base64: string }[]; remove: string[] };

export async function POST(req: Request, ctx: Ctx) {
  const def = await listOf(ctx);
  if (!def) return notHere();
  const b = (await req.json()) as Body;
  const now = await fs.readFile(fileOf(def), "utf8");
  if (now !== b.base) return Response.json({ error: "stale" }, { status: 409 });
  for (const a of b.add) {
    const abs = pictureFile(def, a.path);
    if (!abs) return Response.json({ error: `bad path ${a.path}` }, { status: 400 });
    await fs.mkdir(path.dirname(abs), { recursive: true });
    await fs.writeFile(abs, Buffer.from(a.base64, "base64"));
  }
  for (const r of b.remove) {
    const abs = pictureFile(def, r);
    if (abs) await fs.rm(abs, { force: true });
  }
  JSON.parse(b.text); // refuse to write anything that is not JSON
  await fs.writeFile(fileOf(def), b.text);
  return Response.json({ ok: true });
}
