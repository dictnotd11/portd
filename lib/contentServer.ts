/**
 * What the CMS has saved since this build, read from GitHub. Server only.
 *
 * A page is drawn once and kept (ISR). A Save asks /api/cms/publish to have
 * every page drawn again, and each then takes its content here; without a
 * Save heard of (a push from elsewhere, a build that began before the Save)
 * a page visited is drawn again after a minute (`revalidate` in the site's
 * layout). What can go wrong never empties a page: a file that does not keep
 * the CMS's rules, a spec newer than this build, GitHub not answering — the
 * content taken last stays, and with none, the build's own.
 */
import { createHash } from "node:crypto";
import { revalidatePath, revalidateTag, unstable_cache } from "next/cache";
import { cache } from "react";
import built from "./builtFiles.json";
import { BUILT, SERVED, takeContent, type Raw, type Served } from "./contentNow";
import { filesOf, headOf, pictureOf, textsOf } from "./repoHead";
import { ENTRIES, fieldsOf } from "./sections";
import { isCode, problemsIn } from "@/scripts/content-rules.mjs";

/** The commit and branch this build is from; none on a computer, where the files are the content. */
export const BUILT_SHA = process.env.VERCEL_GIT_COMMIT_SHA ?? "";
const BRANCH = process.env.VERCEL_GIT_COMMIT_REF ?? "";
const TAG = "content";
const PICTURES = "public/content/";

export type Problem = { file: string; here: string; label: string; what: "unknown" | "empty" | "long" | "missing" };
type Read = {
  raw: Raw;
  /** /content/… → the picture's git id. */
  pictures: Record<string, string>;
  /** One id for all the code: another one needs a new build. */
  code: string;
  spec: string;
  problems: Problem[];
};

/** The content of one commit. A commit never changes, so it is read once. */
const read = (sha: string): Promise<Read> =>
  unstable_cache(
    async () => {
      const files = await filesOf(sha);
      const pictures: Record<string, string> = {};
      const code = createHash("sha1");
      for (const [path, id] of files) {
        if (path.startsWith(PICTURES)) pictures[path.slice("public".length)] = id;
        if (isCode(path)) code.update(`${id} ${path}\n`);
      }
      const problems: Problem[] = [];
      const idOf = (entry: string) => {
        const id = files.get(ENTRIES[entry].file);
        if (!id) throw new Error(`content: ${ENTRIES[entry].file} is not in ${sha}`);
        return id;
      };
      const entries = Object.keys(BUILT);
      const texts = await textsOf(entries.map(idOf));
      const raw = Object.fromEntries(entries.map((entry) => [entry, JSON.parse(texts.get(idOf(entry))!)])) as Raw;
      for (const entry of entries)
        for (const { here, label, what } of problemsIn(raw[entry as keyof Raw], fieldsOf(entry), (p) => p in pictures))
          problems.push({ file: ENTRIES[entry].file, here, label, what });
      return { raw, pictures, code: code.digest("hex"), spec: files.get("design/site.yaml") ?? "", problems };
    },
    // The rules a file is held to are the spec's, so they are part of the key.
    ["content-read", sha, built.spec],
    { revalidate: false },
  )();

/** The last commit whose content this build can show. */
const latest = unstable_cache(
  async () => {
    const sha = await headOf(BRANCH);
    if (sha === BUILT_SHA) return sha;
    const { spec, problems } = await read(sha);
    if (spec !== built.spec) throw new Error(`content: ${sha} needs its own build (design/site.yaml changed)`);
    if (problems.length) throw new Error(`content: ${sha} is not shown: ${JSON.stringify(problems)}`);
    return sha;
  },
  ["content-latest", BRANCH, BUILT_SHA],
  { tags: [TAG], revalidate: 60 },
);

/**
 * Every picture's address in this build. One the build has, wherever it lies
 * now, keeps its address and its light copies; a new one comes straight from
 * GitHub (app/new) until the build that makes its copies is up.
 */
const addressed = <T,>(x: T, pictures: Record<string, string>): T => {
  if (typeof x === "string") {
    const id = x.startsWith("/content/") ? pictures[x] : undefined;
    return (id ? ((built.pictures as Record<string, string>)[id] ?? `/new/${id}.${x.split(".").pop()}`) : x) as T;
  }
  if (Array.isArray(x)) return x.map((y) => addressed(y, pictures)) as T;
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x).map(([k, y]) => [k, addressed(y, pictures)])) as T;
  return x;
};

/** The commit whose content is shown now. */
export async function shownSha(): Promise<string> {
  if (!BUILT_SHA || !BRANCH || process.env.NEXT_PHASE === "phase-production-build") return BUILT_SHA;
  try {
    return await latest();
  } catch (e) {
    console.error(e);
    return BUILT_SHA;
  }
}

/**
 * Before a page is drawn: the content as it is now, for everything that draws
 * (lib/contentNow.ts). Every page, layout and metadata of the site waits for
 * it first. Returns what the browser needs to do the same, null when the
 * build's own content stands.
 */
export const loadContent = cache(async (): Promise<Served | null> => {
  const sha = await shownSha();
  let now: Served | null = null;
  if (sha !== BUILT_SHA) {
    try {
      const { raw, pictures } = await read(sha);
      now = { sha, raw: addressed(raw, pictures) };
    } catch (e) {
      console.error(e);
    }
  }
  (globalThis as unknown as Record<string, Served | undefined>)[SERVED] = now ?? undefined;
  takeContent();
  return now;
});

/** Whether this build runs the code of commit `sha`. */
export const sameCode = async (sha: string) => sha === BUILT_SHA || (await read(sha)).code === (await read(BUILT_SHA)).code;

/** The picture with this git id in the content shown now. */
export async function newPicture(id: string): Promise<Response | null> {
  const sha = await shownSha();
  const path = Object.entries((await read(sha)).pictures).find(([, x]) => x === id)?.[0];
  return path ? pictureOf(sha, `public${path}`) : null;
}

export type Published =
  /** The pages are drawn again from here on. `pictures`: how many wait for a build to have light copies. */
  | { state: "shown"; sha: string; pictures: number }
  /** The spec changed too: only the new build can show it. */
  | { state: "build"; sha: string }
  | { state: "refused"; sha: string; problems: Problem[] };

/** After a Save: the branch's last commit is read, checked, and every page drawn again. */
export async function publish(saved: string): Promise<Published> {
  let sha = await headOf(BRANCH);
  // GitHub's readers can be a moment behind the commit it has just answered with.
  for (let i = 0; i < 4 && sha !== saved; i++) {
    await new Promise((r) => setTimeout(r, 400));
    sha = await headOf(BRANCH);
  }
  let fresh = 0;
  if (sha !== BUILT_SHA) {
    const { spec, problems, pictures } = await read(sha);
    fresh = Object.values(pictures).filter((id) => !(id in built.pictures)).length;
    if (spec !== built.spec) return { state: "build", sha };
    if (problems.length) return { state: "refused", sha, problems };
  }
  revalidateTag(TAG);
  revalidatePath("/", "layout");
  return { state: "shown", sha, pictures: fresh };
}
