// Which commit the site is serving right now. The CMS notices compare it with
// the commit a Save made, to say "the website now shows your change" only when
// it is true. VERCEL_GIT_COMMIT_SHA is set by Vercel on every deployment;
// locally there is none, and the notices then skip deploy tracking.
export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(
    {
      sha: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
      env: process.env.VERCEL_ENV ?? "local",
    },
    { headers: { "cache-control": "no-store" } },
  );
}
