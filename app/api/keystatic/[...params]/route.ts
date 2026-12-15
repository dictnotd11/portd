import { makeRouteHandler } from "@keystatic/next/route-handler";
import config from "../../../../keystatic.config";

// GitHub mode refuses to start without its app's credentials, and it checks at
// import. Built eagerly, a deploy without them would fail the whole site, so
// the handler is made on the first request, and until the credentials are in
// Vercel the admin explains instead of crashing the build.
type Handler = (req: Request) => Promise<Response>;
let handler: { GET: Handler; POST: Handler } | null = null;

// In development Keystatic runs its own setup when the credentials are
// missing (it sends you to /keystatic/setup and writes .env from GitHub's
// reply), so it must be let through there. Only a deployment is stopped.
const ready = () =>
  config.storage.kind !== "github" ||
  process.env.NODE_ENV === "development" ||
  Boolean(
    process.env.KEYSTATIC_GITHUB_CLIENT_ID &&
      process.env.KEYSTATIC_GITHUB_CLIENT_SECRET &&
      process.env.KEYSTATIC_SECRET,
  );

const notReady = () =>
  new Response(
    "CMS chưa được nối với GitHub: chạy `npm run cms:setup` rồi thêm 4 biến KEYSTATIC_* vào Vercel (xem README).",
    { status: 503, headers: { "content-type": "text/plain; charset=utf-8" } },
  );

const get = () => (handler ??= makeRouteHandler({ config }) as { GET: Handler; POST: Handler });

export const dynamic = "force-dynamic";
export const GET: Handler = (req) => (ready() ? get().GET(req) : Promise.resolve(notReady()));
export const POST: Handler = (req) => (ready() ? get().POST(req) : Promise.resolve(notReady()));
