// The CMS's list pages: which entries are edited as a table (ListAdmin.tsx)
// instead of Keystatic's own form, and how each one's table and panel are laid
// out. Two lists that know nothing of each other (owner, 2026-12-26: Project
// and Collect come from two sources): Danh sách Project is the Work page and
// each project's own page, Danh sách Collect is the Collect page.
//
// The fields themselves, their labels, hints and rules come from the spec
// (design/site.yaml). A field the spec adds later lands in the group Khác.

import { BRANCH } from "../notices/github";
import { ENTRIES, fieldsOf, type Field } from "../../../lib/sections";
import { slugOf } from "../../../lib/slug";

type Group = { title: string; keys: string[] };

type Setup = {
  /** What one row is called: "project", "mục". */
  noun: string;
  /** The same in a commit's headline. */
  commit: string;
  /** The picture field shown beside the name. */
  thumb: string;
  /** The field the toolbar filters by. */
  filter: string;
  groups: Group[];
  /** The table's columns after the name. */
  columns: string[];
  /** Where the row shows on the website. */
  page: (title: string) => string;
  /** What picture `i` of `n` in a list fills on the page, if the page gives each a place. */
  place?: (list: string, i: number, n: number) => string;
};

/**
 * Where picture `i` of `n` in Ảnh theo khung goes on the Collect page: the
 * same rule as `picturesOf` in components/sections/Collect.tsx.
 */
export function framesOf(i: number, n: number): string {
  const by = n >= 7 ? [0, 1, 2, 3, 4, 5, n - 1] : [0, 1 % n, Math.max(0, n - 2), -1, 1 % n, 0, n - 1];
  const names = ["X.1", "X.2", "tràn cao", "X.3", "X.3", "X.3", "tràn viền"];
  const here = [...new Set(by.flatMap((g, k) => (g === i ? [names[k]] : [])))];
  return here.join(", ") || "không dùng";
}

const SETUP: Record<string, Setup> = {
  works: {
    noun: "project",
    commit: "project",
    thumb: "image",
    filter: "kind",
    groups: [
      { title: "Thông tin", keys: ["title", "tail", "year", "kind", "scope"] },
      { title: "Nội dung", keys: ["intro", "categories", "skills"] },
      { title: "Ảnh", keys: ["image", "gallery"] },
    ],
    columns: ["year", "kind", "categories", "scope", "gallery"],
    page: (title) => `/works/${slugOf(title)}`,
  },
  collectList: {
    noun: "mục",
    commit: "Collect item",
    thumb: "poster",
    filter: "year",
    groups: [
      { title: "Thông tin", keys: ["title", "year", "month", "scope", "live"] },
      { title: "Nội dung", keys: ["intro", "note", "story", "categories"] },
      { title: "Ảnh", keys: ["poster", "portrait", "pictures"] },
    ],
    columns: ["year", "month", "categories", "scope", "pictures"],
    page: () => "/collect",
    place: (list, i, n) => (list === "pictures" ? framesOf(i, n) : ""),
  },
};

export type ListDef = Setup & {
  entry: string;
  title: string;
  /** content/<entry>.json */
  file: string;
  /** The folder of its pictures under public/content/. */
  folder: string;
  /** The row's own fields by key ("title", "gallery"), without the lists' insides. */
  fields: Record<string, Field>;
  /** The picture field inside a list ("gallery" → its image). */
  inside: Record<string, Field | undefined>;
  texts: string[];
  images: string[];
  lists: string[];
  min: number;
};

function define(entry: string, setup: Setup): ListDef {
  const all = fieldsOf(entry);
  const own = Object.keys(all).filter((k) => k.startsWith("items.") && k.split(".").length === 2 && all[k].type !== "option");
  const fields = Object.fromEntries(own.map((k) => [k.slice(6), all[k]]));
  const of = (...types: Field["type"][]) => Object.keys(fields).filter((k) => types.includes(fields[k].type));
  const known = new Set(setup.groups.flatMap((g) => g.keys));
  const other = Object.keys(fields).filter((k) => !known.has(k));
  const lists = of("list");
  return {
    ...setup,
    groups: other.length ? [...setup.groups, { title: "Khác", keys: other }] : setup.groups,
    entry,
    title: ENTRIES[entry].title,
    file: ENTRIES[entry].file,
    folder: fields[setup.thumb].folder!,
    fields,
    inside: Object.fromEntries(lists.map((k) => [k, all[`items.${k}.image`]])),
    texts: of("text", "longText", "url"),
    images: of("image"),
    lists,
    min: all.items.min ?? 1,
  };
}

export const LISTS: Record<string, ListDef> = Object.fromEntries(Object.entries(SETUP).map(([id, s]) => [id, define(id, s)]));

/**
 * The list the admin's address is on, or null. On a branch other than main it
 * is Keystatic's own form (the table only ever edits main), and with ?classic,
 * the way back should the table fail.
 */
export function listAt(path: string, search: string): string | null {
  const m = path.match(/^\/keystatic(?:\/branch\/([^/]+))?\/singleton\/([^/]+)\/?$/);
  if (!m || !LISTS[m[2]] || search.includes("classic")) return null;
  return !m[1] || decodeURIComponent(m[1]) === BRANCH ? m[2] : null;
}
