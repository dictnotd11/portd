// Reading and saving content/works.json for the Projects table.
//
// Live: the file is read from main through GitHub (not from the deployed
// bundle, which can be a build behind) and saved as one commit with its new
// pictures, with the sign-in Keystatic keeps. The commit goes through the
// page's fetch, so the CMS notices see it like a Keystatic save: the four
// steps to the website, the build, the content warnings.
// Local (`npm run dev`): /api/cms/works reads and writes the files on disk.

import config from "../../../keystatic.config";
import { BRANCH, REPO } from "../notices/github";
import { SignedOut, b64, graphql, token } from "../../map/save";

export { SignedOut };

export const live = config.storage.kind === "github";
const [owner, name] = REPO.split("/");
const FILE = "content/works.json";

export type Gallery = { image: string }[];
/** One project as the file holds it. Optional fields may be missing. */
export type Project = {
  title: string;
  year: string;
  kind: string;
  image: string;
  month?: string;
  tail?: string;
  intro?: string;
  categories?: string;
  scope?: string;
  skills?: string;
  gallery?: Gallery;
  /** The Collect page's own pictures, by frame. */
  archive?: Gallery;
  poster?: string | null;
  portrait?: string | null;
  note?: string;
  story?: string;
  live?: string;
  [k: string]: unknown;
};

export type Snapshot = { text: string; head: string | null; items: Project[] };

export class Stale extends Error {}

const parse = (text: string): Project[] => (JSON.parse(text) as { items: Project[] }).items ?? [];

export async function load(): Promise<Snapshot> {
  if (!live) {
    const res = await fetch("/api/cms/works", { cache: "no-store" });
    if (!res.ok) throw new Error(`Không đọc được content/works.json (HTTP ${res.status})`);
    const { text } = (await res.json()) as { text: string };
    return { text, head: null, items: parse(text) };
  }
  const t = await token();
  if (!t) throw new SignedOut();
  const r = await graphql<{ repository: { ref: { target: { oid: string } }; object: { text: string } | null } }>(
    t,
    `query($owner:String!,$name:String!,$ref:String!,$expr:String!){repository(owner:$owner,name:$name){
      ref(qualifiedName:$ref){target{oid}} object(expression:$expr){... on Blob{text}}}}`,
    { owner, name, ref: `refs/heads/${BRANCH}`, expr: `${BRANCH}:${FILE}` },
  );
  const text = r.repository.object?.text;
  if (!text) throw new Error("Không đọc được content/works.json trên main.");
  return { text, head: r.repository.ref.target.oid, items: parse(text) };
}

/** The file's text, the way Keystatic writes it: two spaces, a newline at the end, no empty optional fields. */
export function serialize(items: Project[]): string {
  const clean = items.map((p) => {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(p)) {
      if (v === undefined || v === null || v === "") continue;
      if (Array.isArray(v) && k !== "gallery" && !v.length) continue;
      out[k] = v;
    }
    return out;
  });
  return `${JSON.stringify({ items: clean }, null, 2)}\n`;
}

/** A picture waiting to be saved: its path in the repo and its bytes. */
export type Upload = { path: string; base64: string };

/**
 * Saves the whole list. `base` is the file as it was read; if main has a
 * different works.json now (someone saved in between), nothing is written and
 * Stale is thrown, so no one's change is overwritten. A commit that only lost
 * the race to an unrelated commit is retried once on the new head.
 */
export async function save(base: Snapshot, items: Project[], add: Upload[], remove: string[], headline: string): Promise<string | null> {
  const text = serialize(items);
  if (!live) {
    const res = await fetch("/api/cms/works", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ base: base.text, text, add, remove }),
    });
    if (res.status === 409) throw new Stale();
    if (!res.ok) throw new Error(`Lưu file trên máy không được (HTTP ${res.status})`);
    return null;
  }
  const t = await token();
  if (!t) throw new SignedOut();
  for (let attempt = 0; ; attempt++) {
    const now = attempt === 0 && base.head ? base : await load();
    if (now.text !== base.text) throw new Stale();
    try {
      const done = await graphql<{ createCommitOnBranch: { ref: { target: { oid: string } } } }>(
        t,
        `mutation($input:CreateCommitOnBranchInput!){createCommitOnBranch(input:$input){ref{target{oid}}}}`,
        {
          input: {
            branch: { repositoryNameWithOwner: REPO, branchName: BRANCH },
            message: { headline, body: "Edited in the Projects table (/keystatic/projects)." },
            expectedHeadOid: now.head,
            fileChanges: {
              additions: [{ path: FILE, contents: b64(text) }, ...add.map((a) => ({ path: a.path, contents: a.base64 }))],
              deletions: remove.map((p) => ({ path: p })),
            },
          },
        },
      );
      return done.createCommitOnBranch.ref.target.oid;
    } catch (err) {
      if (err instanceof SignedOut) throw err;
      if (attempt === 0 && /expected|head|stale/i.test(String(err))) continue;
      throw err;
    }
  }
}

/**
 * Where a picture shows in the admin. Live, a picture saved a moment ago is
 * on GitHub before the site has rebuilt, so it is read from the commit itself.
 */
export function pictureUrl(value: string | null | undefined, head: string | null): string {
  if (!value) return "";
  if (value.startsWith("blob:") || value.startsWith("data:")) return value;
  return live && head ? `https://raw.githubusercontent.com/${REPO}/${head}/public${value}` : value;
}

/** A file's bytes as base64, for the commit. */
export function fileBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).replace(/^data:[^,]*,/, ""));
    r.onerror = () => reject(r.error);
    r.readAsDataURL(file);
  });
}

const EXT: Record<string, string> = { "image/webp": "webp", "image/jpeg": "jpg", "image/png": "png", "image/gif": "gif", "image/avif": "avif", "image/svg+xml": "svg" };
export const extOf = (f: File) => EXT[f.type] ?? (f.name.split(".").pop() || "img").toLowerCase();

/** Every picture path a list of projects points at. */
export function picturesOf(items: Project[]): Set<string> {
  const out = new Set<string>();
  for (const p of items) {
    if (p.image) out.add(p.image);
    if (p.poster) out.add(p.poster);
    if (p.portrait) out.add(p.portrait);
    for (const g of [...(p.gallery ?? []), ...(p.archive ?? [])]) if (g.image) out.add(g.image);
  }
  return out;
}
