// Turning the table's rows into what one save writes.
//
// Pictures keep the names Keystatic itself gives them, by the row's place in
// the list (STANDARDS › CMS): public/content/<folder>/items/<n>/<field>.<ext>
// and …/<list>/<k>/image.<ext>. So the table and Keystatic's own form
// (?classic) always find each other's pictures. A row that moved (reorder,
// delete above it) has its pictures written again under its new number, read
// from where they are now; whatever nobody points at any more is removed in
// the same commit.

import { extOf, fileBase64, picturesIn, picturesOf, pictureUrl, type Item, type Upload } from "./data";
import type { ListDef } from "./lists";

/** A picture chosen in the panel and not saved yet, by its slot: "image", "poster", "gallery.3". */
export type Pending = Record<string, { file: File; url: string }>;

export type Row = { id: string; p: Item; pending?: Pending };

const extOfPath = (p: string) => (p.split("?")[0].split(".").pop() || "webp").toLowerCase();

async function bytesOf(path: string, head: string | null): Promise<string> {
  const res = await fetch(pictureUrl(path, head), { cache: "no-store" });
  if (!res.ok) throw new Error(`Không đọc được ảnh ${path} (HTTP ${res.status})`);
  const blob = await res.blob();
  return fileBase64(new File([blob], "x", { type: blob.type }));
}

export async function plan(def: ListDef, rows: Row[], before: Item[], head: string | null) {
  const add: Upload[] = [];
  const keep = new Set<string>();
  const items: Item[] = [];

  for (const [i, row] of rows.entries()) {
    const p: Item = structuredClone(row.p);
    const pending = row.pending ?? {};
    const place = async (slot: string, current: string | null | undefined, name: string): Promise<string | undefined> => {
      const chosen = pending[slot];
      if (!chosen && !current) return undefined;
      const ext = chosen ? extOf(chosen.file) : extOfPath(current!);
      const want = `/content/${def.folder}/items/${i}/${name}.${ext}`;
      keep.add(want);
      if (chosen) add.push({ path: `public${want}`, base64: await fileBase64(chosen.file) });
      else if (current !== want) add.push({ path: `public${want}`, base64: await bytesOf(current!, head) });
      return want;
    };
    for (const k of def.images) {
      const at = await place(k, p[k] as string | null | undefined, k);
      if (at) p[k] = at;
      else delete p[k];
    }
    for (const list of def.lists) {
      const out = [];
      for (const [k, g] of picturesIn(p, list).entries()) {
        const at = await place(`${list}.${k}`, g.image || null, `${list}/${k}/image`);
        if (at) out.push({ ...g, image: at });
      }
      p[list] = out;
    }
    items.push(p);
  }

  // Two writes of one path in a commit: the last wins, so keep one each.
  const byPath = new Map(add.map((a) => [a.path, a]));
  const remove = [...picturesOf(def, before)]
    .filter((x) => x.startsWith(`/content/${def.folder}/`) && !keep.has(x))
    .map((x) => `public${x}`);
  return { items, add: [...byPath.values()], remove };
}
