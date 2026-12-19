// Saving renames made on /map: one commit of design/site.yaml (the website's
// spec) to main, with the same GitHub sign-in the CMS uses (Keystatic's
// cookie). The YAML is edited in place, comments and layout kept. Vercel then
// rebuilds, and the CMS, the canvas and SECTIONS.md all carry the new names.

import { parseDocument } from "yaml";
import { BRANCH, REPO, ghToken } from "../keystatic/notices/github";

export type Prop = "name" | "onPage" | "what" | "phone" | "label" | "hint" | "item";

/** One change, addressed by ids so it applies to whatever main holds now. */
export type Edit = { scope: string; block?: string; field?: string; prop: Prop; value: string };

export const keyOf = (e: Omit<Edit, "value">) => [e.scope, e.block ?? "", e.field ?? "", e.prop].join("|");

type Json = Record<string, unknown>;

/** Applies the edits to the parsed spec (what /map shows before the save lands); returns the ones it could not place. */
export function applyEdits<T>(map: T, edits: Edit[]): { map: T; missed: Edit[] } {
  const out = structuredClone(map) as unknown as Json & { global: Json; sections: Json[] };
  const missed: Edit[] = [];
  for (const e of edits) {
    const owner = e.scope === "site" ? out.global : out.sections.find((s) => s.id === e.scope);
    if (!owner) { missed.push(e); continue; }
    let target: Json | undefined = owner;
    if (e.block) target = (owner.blocks as Json[] | undefined)?.find((b) => b.id === e.block);
    if (target && e.field) target = (target.fields as Record<string, Json> | undefined)?.[e.field];
    if (!target) { missed.push(e); continue; }
    if (e.value.trim() === "" && e.prop !== "name" && e.prop !== "label") delete target[e.prop];
    else target[e.prop] = e.value.trim();
  }
  return { map: out as unknown as T, missed };
}

/** The same edits written into the spec's YAML text; returns the ones it could not place. */
export function applyEditsToYaml(text: string, edits: Edit[]): { text: string; missed: Edit[] } {
  const doc = parseDocument(text);
  const plain = doc.toJS() as { sections: { id: string; blocks: { id: string }[] }[] };
  const missed: Edit[] = [];
  for (const e of edits) {
    let path: (string | number)[];
    if (e.scope === "site") path = ["global"];
    else {
      const si = plain.sections.findIndex((s) => s.id === e.scope);
      if (si < 0) { missed.push(e); continue; }
      path = ["sections", si];
      if (e.block) {
        const bi = plain.sections[si].blocks.findIndex((b) => b.id === e.block);
        if (bi < 0) { missed.push(e); continue; }
        path.push("blocks", bi);
      }
    }
    if (e.field) path.push("fields", e.field);
    if (!doc.hasIn(path)) { missed.push(e); continue; }
    const v = e.value.trim();
    if (v === "" && e.prop !== "name" && e.prop !== "label") doc.deleteIn([...path, e.prop]);
    else doc.setIn([...path, e.prop], v);
  }
  return { text: doc.toString({ lineWidth: 0 }), missed };
}

export async function token(): Promise<string | null> {
  const t = ghToken();
  if (t) return t;
  // Keystatic's own refresh: the long-lived refresh token is an httpOnly cookie.
  const res = await fetch("/api/keystatic/github/refresh-token", { method: "POST" }).catch(() => null);
  return res?.ok ? ghToken() : null;
}

export class SignedOut extends Error {}

export async function graphql<T>(t: string, query: string, variables: Json): Promise<T> {
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { authorization: `Bearer ${t}`, "content-type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  if (res.status === 401) throw new SignedOut();
  const body = (await res.json()) as { data?: T; errors?: { message: string }[] };
  if (body.errors?.length) throw new Error(body.errors.map((x) => x.message).join("; "));
  return body.data as T;
}

const [owner, name] = REPO.split("/");
const PATH = "design/site.yaml";

export const b64 = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin);
};

/** Commits the edits; returns the new commit's sha. Retries once if main moved meanwhile. */
export async function saveEdits(edits: Edit[], headline: string): Promise<string> {
  const t = await token();
  if (!t) throw new SignedOut();
  for (let attempt = 0; ; attempt++) {
    const read = await graphql<{
      repository: { ref: { target: { oid: string } }; object: { text: string } | null };
    }>(
      t,
      `query($owner:String!,$name:String!,$ref:String!,$expr:String!){repository(owner:$owner,name:$name){
        ref(qualifiedName:$ref){target{oid}} object(expression:$expr){... on Blob{text}}}}`,
      { owner, name, ref: `refs/heads/${BRANCH}`, expr: `${BRANCH}:${PATH}` },
    );
    const head = read.repository.ref.target.oid;
    const current = read.repository.object?.text;
    if (!current) throw new Error("Không đọc được design/site.yaml trên main.");
    const { text, missed } = applyEditsToYaml(current, edits);
    if (missed.length) throw new Error(`Không tìm thấy ${missed.length} chỗ để sửa trên bản mới nhất. Tải lại trang rồi sửa lại.`);
    try {
      const done = await graphql<{ createCommitOnBranch: { commit: { oid: string } } }>(
        t,
        `mutation($input:CreateCommitOnBranchInput!){createCommitOnBranch(input:$input){commit{oid}}}`,
        {
          input: {
            branch: { repositoryNameWithOwner: REPO, branchName: BRANCH },
            message: { headline, body: "Edited on /map." },
            expectedHeadOid: head,
            fileChanges: { additions: [{ path: PATH, contents: b64(text) }] },
          },
        },
      );
      return done.createCommitOnBranch.commit.oid;
    } catch (err) {
      // Someone saved in between: read again and reapply, once.
      if (attempt === 0 && /expected|head/i.test(String(err))) continue;
      throw err;
    }
  }
}
