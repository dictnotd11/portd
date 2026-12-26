import { BUILT_SHA, publish } from "@/lib/contentServer";

/**
 * The CMS calls this after a Save with the commit it made: the website takes
 * the new content without a build (lib/contentServer.ts). Anyone may call it;
 * it only ever shows what is on the branch already.
 */
export async function POST(req: Request) {
  if (!BUILT_SHA) return Response.json({ state: "local" });
  const { sha } = (await req.json().catch(() => ({}))) as { sha?: string };
  if (!/^[0-9a-f]{40}$/.test(sha ?? "")) return Response.json({ error: "sha" }, { status: 400 });
  try {
    return Response.json(await publish(sha!));
  } catch (e) {
    return Response.json({ error: String(e) }, { status: 502 });
  }
}
