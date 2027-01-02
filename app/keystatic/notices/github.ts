// GitHub and Vercel signals the notices read. No Vercel token is needed:
// Vercel writes each build's result onto the commit as a GitHub status, and
// the site itself says which commit it serves (/api/cms/live). A save of
// content goes up without a build (publish, below); one of numbers or names
// (the tuning panels, /map) still waits for Vercel.

import type { Published } from "../../../lib/contentServer";
import { SITE_URL } from "../../../lib/siteUrl";

export const REPO = "dictnotd11/portd";
export const BRANCH = "main";
export const SITE = SITE_URL;
/** The Vercel project that serves SITE. The repo also feeds a second project. */
export const VERCEL_CONTEXT = "Vercel – portd";

/** The page's fetch before the save watcher wrapped it. */
export const rawFetch: typeof fetch =
  typeof window === "undefined"
    ? (fetch as typeof fetch)
    : ((window as unknown as { __cmsRawFetch?: typeof fetch }).__cmsRawFetch ??= window.fetch.bind(window));

/** Keystatic keeps the signed-in user's GitHub token in a readable cookie. */
export const ghToken = () =>
  typeof document === "undefined"
    ? null
    : decodeURIComponent(document.cookie.match(/(?:^|;\s*)keystatic-gh-access-token=([^;]+)/)?.[1] ?? "") || null;

/**
 * GET from the GitHub REST API with the user's token. A stale token (Keystatic
 * refreshes it on its own next call) falls back to an anonymous read, which
 * works because the repo is public.
 */
export async function gh<T>(path: string): Promise<T> {
  const token = ghToken();
  const accept = "application/vnd.github+json";
  let res = await rawFetch(`https://api.github.com${path}`, {
    headers: token ? { accept, authorization: `Bearer ${token}` } : { accept },
    cache: "no-store",
  });
  if (res.status === 401 && token)
    res = await rawFetch(`https://api.github.com${path}`, { headers: { accept }, cache: "no-store" });
  if (!res.ok) throw new Error(`GitHub ${res.status} on ${path}`);
  return res.json() as Promise<T>;
}

/** What the site serves: the commit it was built from, the one its content is from, and whether its code is that one's too. */
export type Live = { sha: string; content: string; whole: boolean };

/** Null where there is no deployment (a computer). */
export async function liveNow(): Promise<Live | null> {
  const res = await rawFetch(`/api/cms/live?t=${Date.now()}`, { cache: "no-store" });
  if (!res.ok) return null;
  const now = (await res.json()) as { sha: string | null; content: string; whole: boolean };
  return now.sha ? { sha: now.sha, content: now.content, whole: now.whole } : null;
}

/** Asks the site to take the content of the commit a save has just made (app/api/cms/publish). */
export async function publish(sha: string): Promise<Published | { state: "local" }> {
  const res = await rawFetch("/api/cms/publish", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sha }) });
  if (!res.ok) throw new Error(`publish: HTTP ${res.status}`);
  return res.json();
}

/** The pages a reader starts from. */
const FRONT = ["/", "/works", "/collect"];

/** True when the pages themselves, as a reader gets them, carry the content of `sha`. */
export async function pagesShow(sha: string): Promise<boolean> {
  const all = await Promise.all(FRONT.map(async (p) => (await rawFetch(p, { cache: "no-store" })).text()));
  return all.every((html) => html.includes(`data-content="${sha}"`));
}

export async function headCommit(): Promise<{ sha: string; at: number }> {
  const c = await gh<{ sha: string; commit: { committer: { date: string } } }>(`/repos/${REPO}/commits/${BRANCH}`);
  return { sha: c.sha, at: Date.parse(c.commit.committer.date) };
}

export async function headSha(): Promise<string> {
  return (await headCommit()).sha;
}

/** True when `sha` is `live` or came before it. */
export async function includedIn(sha: string, live: string): Promise<boolean> {
  if (sha === live) return true;
  const c = await gh<{ status: string }>(`/repos/${REPO}/compare/${sha}...${live}`);
  return c.status === "ahead" || c.status === "identical";
}

export type BuildState = {
  state: "pending" | "success" | "failure" | "canceled" | "none";
  url?: string;
  description?: string;
};

/** The Vercel build of `sha`, from the commit statuses Vercel writes. */
export async function buildOf(sha: string): Promise<BuildState> {
  const s = await gh<{ statuses: { context: string; state: string; target_url?: string; description?: string }[] }>(
    `/repos/${REPO}/commits/${sha}/status`,
  );
  const vercel = s.statuses.filter((x) => x.context.startsWith("Vercel"));
  const own = vercel.find((x) => x.context === VERCEL_CONTEXT) ?? vercel[0];
  if (!own) return { state: "none" };
  const description = own.description ?? "";
  const state =
    own.state === "success"
      ? "success"
      : own.state === "pending"
        ? "pending"
        : /cancel/i.test(description)
          ? "canceled"
          : "failure";
  return { state, url: own.target_url, description };
}

export const short = (sha: string) => sha.slice(0, 7);

// ── Where a save is on its way to the website ─────────────────────────────

/** saved → queued (Vercel has not picked it up) → building → switching (built,
 * the domain not yet on it) → live; or failed. */
export type Phase = "queued" | "building" | "switching" | "live" | "failed" | "canceled";

export const STEPS = ["Đã lưu lên GitHub", "Vercel nhận bản lưu", "Build website", "Chuyển website sang bản mới"] as const;

/** Index of the step under way (STEPS.length when done). */
export const stepOf = (phase: Phase) =>
  ({ queued: 1, building: 2, switching: 3, live: 4, failed: 2, canceled: 2 })[phase];

export async function phaseOf(sha: string, live: Live): Promise<{ phase: Phase; build: BuildState }> {
  if (await includedIn(sha, live.whole ? live.content : live.sha)) return { phase: "live", build: { state: "success" } };
  const build = await buildOf(sha);
  const phase: Phase =
    build.state === "none"
      ? "queued"
      : build.state === "pending"
        ? "building"
        : build.state === "success"
          ? "switching"
          : build.state === "canceled"
            ? "canceled"
            : "failed";
  return { phase, build };
}

/** The four steps as lines: done ✓, under way ●, still to come ○. */
export const stepLines = (phase: Phase) => {
  const at = stepOf(phase);
  return STEPS.map((label, i) => `${i < at ? "✓" : i === at ? "●" : "○"} ${i + 1}. ${label}`);
};

export const mmss = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
