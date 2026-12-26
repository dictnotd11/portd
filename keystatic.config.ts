import { config, fields, singleton, type ComponentSchema } from "@keystatic/core";
import { ENTRIES, NAV, fieldsOf, titleOf, type Field } from "./lib/sections";

/**
 * The CMS behind /keystatic, built from the website's spec, design/site.yaml.
 *
 * Every entry is one JSON file in /content and, for pictures, folders in
 * /public/content. Every field of it — its kind, label, hint, whether it may
 * be empty, how many rows a list takes, where its pictures go — is written in
 * the spec, so a change of field is made there, not here. lib/content.ts
 * reads the files; the sections read lib/content.ts. Saving in the admin
 * writes the files (local mode, on `npm run dev`) or commits them to GitHub
 * (github mode, on the live site), and Vercel rebuilds from that commit.
 *
 * Every word and picture a reader sees is here (owner, 2026-12-24), the big
 * headlines too: each piece the design places by itself is one field, with a
 * `max` that keeps it off its neighbours. What is not: where the pieces stand
 * and every number in design/tokens.json.
 */

const REPO = "dictnotd11/portd" as const;

const storage =
  process.env.NODE_ENV === "development" && !process.env.NEXT_PUBLIC_CMS_GITHUB_IN_DEV
    ? ({ kind: "local" } as const)
    : ({ kind: "github", repo: REPO } as const);

/** The keys directly under `key` ("" for the entry's top level), in spec order. */
const childrenOf = (all: Record<string, Field>, key: string) =>
  Object.keys(all).filter((k) => (key ? k.startsWith(`${key}.`) && !k.slice(key.length + 1).includes(".") : !k.includes(".")));

const last = (k: string) => k.slice(k.lastIndexOf(".") + 1);

function build(all: Record<string, Field>, key: string): ComponentSchema {
  const f = all[key];
  const base = { label: f.label, description: f.hint };
  const required = f.required !== false ? { validation: { isRequired: true } } : {};
  const group = () => Object.fromEntries(childrenOf(all, key).map((k) => [last(k), build(all, k)]));
  switch (f.type) {
    case "text":
      return fields.text({ ...base, validation: { isRequired: f.required !== false, ...(f.max ? { length: { max: f.max } } : {}) } });
    case "longText":
      return fields.text({ ...base, multiline: true, ...required });
    case "url":
      return fields.url({ ...base, ...required });
    case "image":
      return fields.image({
        ...base,
        directory: `public/content/${f.folder}`,
        publicPath: `/content/${f.folder}/`,
        ...required,
      });
    case "select": {
      const options = childrenOf(all, key).map((k) => ({ label: all[k].label, value: last(k) }));
      return fields.select({ ...base, options, defaultValue: f.default ?? options[0].value });
    }
    case "object":
      return fields.object(group(), base);
    case "list": {
      const length = (f.min ?? 0) > 0 || f.max ? { validation: { length: { min: f.min, max: f.max } } } : {};
      const name = f.itemLabel;
      return fields.array(fields.object(group()), {
        ...base,
        ...length,
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        itemLabel: (p: any) => (name ? String(p.fields[name]?.value ?? "").split("\n")[0] : "") || (f.item ?? f.label),
      });
    }
    default:
      throw new Error(`design/site.yaml: ${key} has type ${f.type}, which the CMS cannot build`);
  }
}

const entry = (id: string) => {
  const all = fieldsOf(id);
  return singleton({
    label: titleOf(id),
    path: ENTRIES[id].file.replace(/\.json$/, ""),
    format: { data: "json" },
    schema: Object.fromEntries(childrenOf(all, "").map((k) => [k, build(all, k)])),
  });
};

const ids = Object.keys(ENTRIES);

export default config({
  storage,
  ui: {
    brand: { name: "Dict portfolio" },
    // One group per page of the site (owner, 2026-12-26), from `pages` in the spec.
    navigation: Object.fromEntries(NAV.map((g) => [g.name, g.entries])),
  },
  singletons: Object.fromEntries(ids.map((id) => [id, entry(id)])),
});
