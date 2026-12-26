// What the site is serving right now, for the CMS notices: they say "the
// website now shows your change" only when it is true. `sha` is the commit
// the deployment is from (VERCEL_GIT_COMMIT_SHA, set by Vercel; locally there
// is none, and the notices then follow nothing), `content` the commit its
// content is from, newer than `sha` after a Save, and `whole` whether the
// deployment also runs that commit's code.
import { BUILT_SHA, sameCode, shownSha } from "@/lib/contentServer";

export const dynamic = "force-dynamic";

export async function GET() {
  const content = await shownSha();
  return Response.json(
    {
      sha: BUILT_SHA || null,
      env: process.env.VERCEL_ENV ?? "local",
      content: content || null,
      whole: await sameCode(content).catch(() => content === BUILT_SHA),
    },
    { headers: { "cache-control": "no-store" } },
  );
}
