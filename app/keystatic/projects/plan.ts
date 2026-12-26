// Turning the table's rows into what one save writes.
//
// Pictures keep the names Keystatic itself gives them, by the project's place
// in the list (STANDARDS › CMS): public/content/works/items/<n>/image.<ext>,
// …/poster.<ext>, …/gallery/<k>/image.<ext>, …/archive/<k>/image.<ext>. So the Projects table and
// Keystatic's own Works form (?classic) always find each other's pictures. A
// project that moved (reorder, delete above it) has its pictures written again
// under its new number, read from where they are now; whatever nobody points
// at any more is removed in the same commit.

import { extOf, fileBase64, picturesOf, pictureUrl, type Project, type Upload } from "./data";

/** A picture chosen in the panel and not saved yet, by its slot: "image", "poster", "gallery.3". */
export type Pending = Record<string, { file: File; url: string }>;

export type Row = { id: string; p: Project; pending?: Pending };

const extOfPath = (p: string) => (p.split("?")[0].split(".").pop() || "webp").toLowerCase();

async function bytesOf(path: string, head: string | null): Promise<string> {
  const res = await fetch(pictureUrl(path, head), { cache: "no-store" });
  if (!res.ok) throw new Error(`Không đọc được ảnh ${path} (HTTP ${res.status})`);
  const blob = await res.blob();
  return fileBase64(new File([blob], "x", { type: blob.type }));
}

export async function plan(rows: Row[], before: Project[], head: string | null) {
  const add: Upload[] = [];
  const keep = new Set<string>();
  const items: Project[] = [];

  for (const [i, row] of rows.entries()) {
    const p: Project = structuredClone(row.p);
    const pending = row.pending ?? {};
    const place = async (slot: string, current: string | null | undefined, name: string): Promise<string | undefined> => {
      const chosen = pending[slot];
      if (!chosen && !current) return undefined;
      const ext = chosen ? extOf(chosen.file) : extOfPath(current!);
      const want = `/content/works/items/${i}/${name}.${ext}`;
      keep.add(want);
      if (chosen) add.push({ path: `public${want}`, base64: await fileBase64(chosen.file) });
      else if (current !== want) add.push({ path: `public${want}`, base64: await bytesOf(current!, head) });
      return want;
    };
    p.image = (await place("image", p.image, "image")) ?? "";
    const poster = await place("poster", p.poster ?? null, "poster");
    if (poster) p.poster = poster;
    else delete p.poster;
    const portrait = await place("portrait", p.portrait ?? null, "portrait");
    if (portrait) p.portrait = portrait;
    else delete p.portrait;
    for (const list of ["gallery", "archive"] as const) {
      const out = [];
      for (const [k, g] of (p[list] ?? []).entries()) {
        const at = await place(`${list}.${k}`, g.image || null, `${list}/${k}/image`);
        if (at) out.push({ ...g, image: at });
      }
      if (out.length || list === "gallery") p[list] = out;
      else delete p[list];
    }
    items.push(p);
  }

  // Two writes of one path in a commit: the last wins, so keep one each.
  const byPath = new Map(add.map((a) => [a.path, a]));
  const remove = [...picturesOf(before)]
    .filter((x) => x.startsWith("/content/works/") && !keep.has(x))
    .map((x) => `public${x}`);
  return { items, add: [...byPath.values()], remove };
}
