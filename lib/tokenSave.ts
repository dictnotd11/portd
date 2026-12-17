/**
 * Saving tuned values into design/tokens.json on main, from the browser.
 *
 * The same sign-in /map and the CMS use (Keystatic's GitHub cookie). Only the
 * numbers change: each value is found by its path in the file's own text and
 * replaced there, so the file keeps its hand-set layout and the commit shows
 * exactly the numbers that moved. Vercel rebuilds, and the build regenerates
 * lib/tokens.ts and app/tokens.css from it (npm run tokens runs before build).
 */
import { BRANCH, REPO } from "../app/keystatic/notices/github";
import { SignedOut, b64, graphql, token } from "../app/map/save";

export { SignedOut };

export type TokenChange =
  | { path: string[]; value: number; ms?: boolean }
  /** An ease: its cubic Bézier ($value) and the GSAP name the code uses ($extensions). */
  | { path: string[]; ease: string; bezier: [number, number, number, number] };

const PATH = "design/tokens.json";

/** The file's text with each value replaced; throws naming any path it cannot find. */
export function applyToText(text: string, changes: TokenChange[]): string {
  let out = text;
  for (const c of changes) {
    let at = 0;
    for (const key of c.path) {
      const i = out.indexOf(`"${key}"`, at);
      if (i < 0) throw new Error(`Không tìm thấy ${c.path.join(".")} trong tokens.json`);
      at = i + key.length + 2;
    }
    const v = out.indexOf('"$value"', at);
    if (v < 0) throw new Error(`Không tìm thấy giá trị của ${c.path.join(".")}`);
    if ("ease" in c) {
      const arr = /^"\$value":\s*\[[^\]]*\]/.exec(out.slice(v));
      if (!arr) throw new Error(`Giá trị của ${c.path.join(".")} không phải một đường cong`);
      const bez = `"$value": [${c.bezier.map((n) => Number(n.toFixed(4))).join(", ")}]`;
      out = out.slice(0, v) + bez + out.slice(v + arr[0].length);
      const g = out.indexOf('"gsap"', v);
      const name = /^"gsap":\s*"[^"]*"/.exec(out.slice(g));
      // Each ease is written on one line: its name must be on the same one.
      if (g < 0 || g > out.indexOf("\n", v) || !name) throw new Error(`Không tìm thấy tên ease của ${c.path.join(".")}`);
      out = out.slice(0, g) + `"gsap": "${c.ease}"` + out.slice(g + name[0].length);
      continue;
    }
    const tail = out.slice(v);
    // A plain number, or a duration/dimension object whose "value" is the number.
    const num = /^"\$value":\s*(?:\{\s*"value":\s*)?(-?[\d.]+)/.exec(tail);
    if (!num) throw new Error(`Giá trị của ${c.path.join(".")} không phải một con số`);
    const start = v + num[0].length - num[1].length;
    const value = c.ms ? Math.round(c.value * 1000) : Number(c.value.toFixed(4));
    out = out.slice(0, start) + String(value) + out.slice(start + num[1].length);
  }
  return out;
}

const [owner, name] = REPO.split("/");

/** Commits the changes to main; returns the commit's sha. Retries once if main moved. */
export async function saveTokens(changes: TokenChange[], headline: string, body = "Tuned on /works."): Promise<string> {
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
    const next = applyToText(read.repository.object?.text ?? "", changes);
    try {
      const done = await graphql<{ createCommitOnBranch: { commit: { oid: string } } }>(
        t,
        `mutation($input:CreateCommitOnBranchInput!){createCommitOnBranch(input:$input){commit{oid}}}`,
        {
          input: {
            branch: { repositoryNameWithOwner: REPO, branchName: BRANCH },
            message: { headline, body },
            expectedHeadOid: head,
            fileChanges: { additions: [{ path: PATH, contents: b64(next) }] },
          },
        },
      );
      return done.createCommitOnBranch.commit.oid;
    } catch (err) {
      if (attempt === 0 && /expected|head/i.test(String(err))) continue;
      throw err;
    }
  }
}
