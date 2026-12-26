/**
 * The website's spec, design/site.yaml, as code reads it.
 *
 * `npm run sections` (before every dev run and build) checks the YAML and
 * writes design/sections.json, which this imports. Every name a person sees
 * for a part of the page comes from there: section and block names, the CMS
 * entries and every field in them (keystatic.config.ts builds the CMS from
 * it), the CMS preview's map of where each field shows, and the section names
 * analytics reports. Change the YAML, never this or a component.
 */
import map from "../design/sections.json";

export type SectionId = (typeof map.sections)[number]["id"];
export type FieldType = "text" | "longText" | "url" | "image" | "select" | "option" | "object" | "list";

/** Where a field shows: a block of a section, on a page. */
export type Place = { section: string; block: string; name: string; page: string };

export type Field = {
  type: FieldType;
  label: string;
  hint?: string;
  item?: string;
  required?: boolean;
  default?: string;
  /** Shows off the page: the browser tab, Google, shared links. */
  offPage?: boolean;
  min?: number;
  max?: number;
  itemLabel?: string;
  folder?: string;
  picture?: { shape: "landscape" | "portrait"; ratio?: number; minWidth: number };
  where: Place[];
};

export const SECTIONS = map.sections;
export const GLOBAL = map.global;

const byId = new Map<string, (typeof map.sections)[number]>(map.sections.map((s) => [s.id, s]));

/** The CMS entries, in page order: one file in content/ each. "site" is 00 · Chung. */
export const ENTRIES = map.entries as Record<string, { title: string; file: string }>;

/** The CMS menu: a group per page of the site, its entries in order. */
export const NAV = map.nav as { name: string; paths: string[]; entries: string[] }[];

/** "01 · Hero" — how an entry is titled in the CMS. */
export const titleOf = (id: string) => ENTRIES[id]?.title ?? id;

const fieldsCache = new Map<string, Record<string, Field>>();

/** Every field of one CMS entry, keyed by its dotted path ("items.title"), in spec order. */
export function fieldsOf(entry: string): Record<string, Field> {
  const hit = fieldsCache.get(entry);
  if (hit) return hit;
  const out: Record<string, Field> = {};
  if (entry === "site") Object.assign(out, GLOBAL.fields);
  else
    for (const s of map.sections)
      for (const b of s.blocks as { cms?: string | null; fields?: Record<string, unknown> }[])
        if (b.cms === entry && b.fields) Object.assign(out, b.fields);
  fieldsCache.set(entry, out);
  return out;
}

/**
 * The label and hint of one CMS field. `where` is a section id or "site";
 * `path` is the field's key, dotted for nested ones ("items.title").
 * A missing entry throws at build time, so no field can go unnamed.
 */
export function field(where: SectionId | "site", path: string): Field {
  const f = fieldsOf(where)[path];
  if (f) return f;
  throw new Error(`design/site.yaml has no field "${path}" in ${where}`);
}

/** The block's section and name for a section id, e.g. for analytics. */
export const sectionName = (id: string) => byId.get(id)?.name ?? id;

/** Phone sections carry `m-<id>`; analytics reports the bare id. */
export const sectionOf = (dataSection: string) => dataSection.replace(/^m-/, "");
