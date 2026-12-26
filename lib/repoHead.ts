/**
 * What is on a branch of the repository right now: its last commit, and every
 * file of a commit with its git id. Server only.
 *
 * It speaks git's own protocol (gitprotocol-v2), as `git fetch` does, not the
 * GitHub API: the repository is public, so no key is needed, and the API
 * allows an address without one only 60 questions an hour, which Vercel's
 * servers share with everybody else on them. The answer is the commit and its
 * folders without the files (`filter blob:none`), about 15 KB.
 */
import { createHash } from "node:crypto";
import { inflateSync } from "node:zlib";
import { REPO } from "@/app/keystatic/notices/github";

const pkt = (s: string) => (s.length + 4).toString(16).padStart(4, "0") + s;
const DELIM = "0001", FLUSH = "0000";

async function ask(command: string, args: string[]): Promise<Buffer> {
  const res = await fetch(`https://github.com/${REPO}.git/git-upload-pack`, {
    method: "POST",
    headers: { "content-type": "application/x-git-upload-pack-request", "git-protocol": "version=2" },
    body: pkt(`command=${command}\n`) + DELIM + args.map((a) => pkt(`${a}\n`)).join("") + FLUSH,
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`git ${command}: HTTP ${res.status}`);
  return Buffer.from(await res.arrayBuffer());
}

/** The reply's lines, its marks (0000, 0001) left out. */
function* lines(buf: Buffer) {
  for (let i = 0; i + 4 <= buf.length; ) {
    const n = parseInt(buf.toString("latin1", i, i + 4), 16);
    if (n > 4) yield buf.subarray(i + 4, i + n);
    i += Math.max(n, 4);
  }
}

/** The last commit of `branch`. */
export async function headOf(branch: string): Promise<string> {
  for (const l of lines(await ask("ls-refs", [`ref-prefix refs/heads/${branch}`]))) {
    const [sha, ref] = l.toString().trim().split(" ");
    if (ref === `refs/heads/${branch}`) return sha;
  }
  throw new Error(`git: no branch ${branch}`);
}

const TYPES = ["", "commit", "tree", "blob", "tag"];
type Thing = { type: string; data: Buffer };
const idOf = ({ type, data }: Thing) => createHash("sha1").update(`${type} ${data.length}\0`).update(data).digest("hex");

/** A thing sent as its difference from another one. */
function patched(base: Buffer, delta: Buffer): Buffer {
  let i = 0;
  const size = () => {
    let n = 0, shift = 0, b;
    do { b = delta[i++]; n |= (b & 127) << shift; shift += 7; } while (b & 128);
    return n;
  };
  size();
  const out = Buffer.alloc(size());
  for (let o = 0; i < delta.length; ) {
    const op = delta[i++];
    if (op & 128) {
      let from = 0, n = 0;
      for (let k = 0; k < 4; k++) if (op & (1 << k)) from |= delta[i++] << (8 * k);
      for (let k = 0; k < 3; k++) if (op & (16 << k)) n |= delta[i++] << (8 * k);
      n ||= 0x10000;
      base.copy(out, o, from, from + n);
      o += n;
    } else {
      delta.copy(out, o, i, i + op);
      o += op;
      i += op;
    }
  }
  return out;
}

/** The pack the server sends → its things, by id. */
function unpack(pack: Buffer): Map<string, Thing> {
  if (pack.toString("latin1", 0, 4) !== "PACK") throw new Error("git: not a pack");
  const byId = new Map<string, Thing>(), byPlace = new Map<number, Thing>();
  const late: { base: string; data: Buffer }[] = [];
  let i = 12;
  for (let left = pack.readUInt32BE(8); left > 0; left--) {
    const place = i;
    let b = pack[i++];
    const type = (b >> 4) & 7;
    while (b & 128) b = pack[i++];
    let base: string | number | null = null;
    if (type === 6) {
      b = pack[i++];
      let back = b & 127;
      while (b & 128) { b = pack[i++]; back = ((back + 1) << 7) | (b & 127); }
      base = place - back;
    } else if (type === 7) {
      base = pack.toString("hex", i, i + 20);
      i += 20;
    }
    const { buffer: data, engine } = inflateSync(pack.subarray(i), { info: true } as object) as unknown as { buffer: Buffer; engine: { bytesWritten: number } };
    i += engine.bytesWritten;
    const from = typeof base === "number" ? byPlace.get(base) : base ? byId.get(base) : null;
    if (base !== null && !from) {
      if (typeof base === "number") throw new Error("git: a delta before its base");
      late.push({ base, data });
      continue;
    }
    const thing = from ? { type: from.type, data: patched(from.data, data) } : { type: TYPES[type], data };
    byPlace.set(place, thing);
    byId.set(idOf(thing), thing);
  }
  for (const { base, data } of late) {
    const from = byId.get(base);
    if (!from) throw new Error("git: a delta without its base");
    const thing = { type: from.type, data: patched(from.data, data) };
    byId.set(idOf(thing), thing);
  }
  return byId;
}

/** The things with these ids, and what `args` lets come with them. */
async function get(ids: string[], args: string[] = []): Promise<Map<string, Thing>> {
  const parts: Buffer[] = [];
  let inPack = false;
  for (const l of lines(await ask("fetch", ["no-progress", "ofs-delta", ...ids.map((id) => `want ${id}`), ...args, "done"]))) {
    if (!inPack) inPack = l.toString("latin1").trim() === "packfile";
    else if (l[0] === 1) parts.push(l.subarray(1));
    else if (l[0] === 3) throw new Error(`git: ${l.toString("utf8", 1).trim()}`);
  }
  return unpack(Buffer.concat(parts));
}

/** The words in these files, by their ids. */
export async function textsOf(ids: string[]): Promise<Map<string, string>> {
  const things = await get([...new Set(ids)]);
  return new Map(ids.map((id) => {
    const t = things.get(id);
    if (!t) throw new Error(`git: ${id} is not in the pack`);
    return [id, t.data.toString("utf8")];
  }));
}

/** Every file of the commit `sha`: its path → its git id. */
export async function filesOf(sha: string): Promise<Map<string, string>> {
  const things = await get([sha], ["deepen 1", "filter blob:none"]);
  const top = things.get(sha)?.data.toString("latin1", 5, 45);
  if (!top) throw new Error("git: the commit is not in the pack");
  const out = new Map<string, string>();
  const walk = (tree: string, at: string) => {
    const data = things.get(tree)?.data;
    if (!data) throw new Error(`git: folder ${at || "/"} is not in the pack`);
    for (let i = 0; i < data.length; ) {
      const space = data.indexOf(32, i), nul = data.indexOf(0, space);
      const path = at + data.toString("utf8", space + 1, nul), id = data.toString("hex", nul + 1, nul + 21);
      if (data.toString("latin1", i, space) === "40000") walk(id, `${path}/`);
      else out.set(path, id);
      i = nul + 21;
    }
  };
  walk(top, "");
  return out;
}

/** A picture of a commit, as it comes (a function on Vercel may pass on more than it may hold). */
export const pictureOf = (sha: string, path: string) =>
  fetch(`https://raw.githubusercontent.com/${REPO}/${sha}/${path.split("/").map(encodeURIComponent).join("/")}`, { cache: "no-store", signal: AbortSignal.timeout(15000) });
