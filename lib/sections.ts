/**
 * The section map, read from design/sections.json.
 *
 * Every name a person sees for a part of the page comes from there: the
 * section and block names, the CMS entry titles and the label and hint of
 * every field in keystatic.config.ts, and the section names analytics reports.
 * Rename there, never here or in a component.
 */
import map from "../design/sections.json";

export type SectionId = (typeof map.sections)[number]["id"];
type Field = { label: string; hint?: string; item?: string };

export const SECTIONS = map.sections;
export const GLOBAL = map.global;

const byId = new Map<string, (typeof map.sections)[number]>(map.sections.map((s) => [s.id, s]));

/** "01 · Hero" — how a section is titled in the CMS. */
export const titleOf = (id: SectionId | "site") =>
  id === "site" ? `${GLOBAL.no} · ${GLOBAL.name}` : `${byId.get(id)!.no} · ${byId.get(id)!.name}`;

/**
 * The label and hint of one CMS field. `where` is a section id or "site";
 * `path` is the field's key, dotted for nested ones ("items.title").
 * A missing entry throws at build time, so no field can go unnamed.
 */
export function field(where: SectionId | "site", path: string): Field {
  const pool: Record<string, Field>[] =
    where === "site"
      ? [GLOBAL.fields]
      : byId.get(where)!.blocks.flatMap((b) => ("fields" in b && b.fields ? [b.fields as Record<string, Field>] : []));
  for (const f of pool) if (f[path]) return f[path];
  throw new Error(`design/sections.json has no field "${path}" in ${where}`);
}

/** Phone sections carry `m-<id>`; analytics reports the bare id. */
export const sectionOf = (dataSection: string) => dataSection.replace(/^m-/, "");
