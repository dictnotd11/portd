// Reads design/site.yaml, the website's spec, checks it, and writes:
//   design/sections.json  the same spec for code to import (lib/sections.ts,
//                         keystatic.config.ts, /map, the CMS preview), with
//                         every field's `where`: the blocks it shows in
//   design/SECTIONS.md    a table for people
// Neither is committed (see .gitignore): /map edits site.yaml in place, so
// both are written fresh before every dev run and build.
// `--check` only checks the spec.
import { readFileSync, writeFileSync } from "node:fs";
import YAML from "yaml";

const SRC = "design/site.yaml";
const spec = YAML.parse(readFileSync(SRC, "utf8"));
const problems = [];
const fail = (msg) => problems.push(msg);

const TYPES = new Set(["text", "longText", "url", "image", "select", "option", "object", "list"]);
const PARENTS = { option: ["select"] };
const CONTAINERS = new Set(["object", "list", "select"]);

// ── Collect every CMS entry's fields ───────────────────────────────────────
// An entry is one file in content/. Its fields are owned by blocks (`fields`);
// 00 · Chung's live in `global`.
const named = (id) => { const n = spec.entries?.[id]; return typeof n === "string" ? { title: n } : (n ?? {}); };
const entries = new Map([["site", { title: `${spec.global.no} · ${spec.global.name}`, fields: { ...spec.global.fields } }]]);
for (const s of spec.sections) {
  for (const b of s.blocks) {
    if (!b.fields) continue;
    if (!b.cms) fail(`${s.id} › ${b.id}: has fields but no cms`);
    const e = entries.get(b.cms) ?? { title: named(b.cms).title ?? `${s.no} · ${s.name}`, path: s.page ?? "/", fields: {} };
    for (const [k, f] of Object.entries(b.fields)) {
      if (e.fields[k]) fail(`${b.cms}.${k}: owned by two blocks`);
      e.fields[k] = f;
    }
    entries.set(b.cms, e);
  }
}

// ── The CMS menu ───────────────────────────────────────────────────────────
// One group per page of the site (`pages`), then what every page shares. An
// entry named into a group (entries.<id>.page) opens it.
const nav = spec.pages.map((p) => ({ name: p.name, paths: p.paths, entries: [] }));
for (const [id, e] of entries) {
  if (id === "site") continue;
  const own = named(id).page;
  const group = nav.find((g) => (own ? g.name === own : g.paths.includes(e.path)));
  if (!group) fail(`${id}: no page in pages is ${own ?? e.path}, so the CMS menu has no place for it`);
  else if (own) group.entries.unshift(id);
  else group.entries.push(id);
}
nav.push({ name: "Dùng chung", paths: [], entries: ["site"] });

// ── Check each field ───────────────────────────────────────────────────────
for (const [entry, e] of entries) {
  const keys = Object.keys(e.fields);
  for (const [k, f] of Object.entries(e.fields)) {
    const at = `${entry}.${k}`;
    if (!TYPES.has(f.type)) fail(`${at}: type "${f.type}" is not one of ${[...TYPES].join(", ")}`);
    if (!f.label) fail(`${at}: no label`);
    const parent = k.includes(".") ? k.slice(0, k.lastIndexOf(".")) : null;
    if (parent) {
      const p = e.fields[parent];
      if (!p) fail(`${at}: its parent ${parent} is not in the spec`);
      else if (!CONTAINERS.has(p.type)) fail(`${at}: its parent ${parent} is a ${p.type}, not object, list or select`);
      else if ((p.type === "select") !== (f.type === "option")) fail(`${at}: only options sit under a select`);
    } else if (PARENTS[f.type]) fail(`${at}: an option must sit under a select`);
    if (f.max && f.type !== "list" && f.type !== "text") fail(`${at}: max is for a list or a text`);
    if (f.type === "image" && !f.folder) fail(`${at}: an image needs folder`);
    if (f.type === "list" && f.itemLabel && !e.fields[`${k}.${f.itemLabel}`]) fail(`${at}: itemLabel ${f.itemLabel} is not one of its fields`);
    if (f.type === "select") {
      const opts = keys.filter((x) => x.startsWith(`${k}.`) && e.fields[x].type === "option");
      if (!opts.length) fail(`${at}: a select needs options`);
      if (f.default && !opts.includes(`${k}.${f.default}`)) fail(`${at}: default ${f.default} is not an option`);
    }
    if (CONTAINERS.has(f.type) && !keys.some((x) => x.startsWith(`${k}.`))) fail(`${at}: a ${f.type} needs fields under it`);
  }
  // The CMS preview finds the field being edited by its label: two fields on
  // one form (top level and objects, or the rows of one list) must not share one.
  const scopeOf = (k) => {
    let s = "";
    const parts = k.split(".");
    for (let i = 1; i < parts.length; i++) {
      const p = parts.slice(0, i).join(".");
      if (e.fields[p]?.type === "list") s = p;
    }
    return s;
  };
  const seen = new Map();
  for (const [k, f] of Object.entries(e.fields)) {
    if (f.type === "option") continue;
    const key = `${scopeOf(k)}|${f.label}`;
    if (seen.has(key)) fail(`${entry}: ${seen.get(key)} and ${k} share the label "${f.label}" on one form`);
    seen.set(key, k);
  }
}

// ── Where each field shows ─────────────────────────────────────────────────
const owns = (u, k) => k === u || k.startsWith(`${u}.`);
const out = structuredClone(spec);
const where = new Map(); // "entry.key" → [{section, block, ...}]
const place = (s, b) => ({ section: s.id, block: b.id, name: `${s.name} › ${b.name}`, page: s.page ?? "/" });
// `uses` names fields of the block's cms entry, or of 00 · Chung when that
// entry has no such field (a code-fixed Nav that prints the email).
for (const s of spec.sections) {
  for (const b of s.blocks) {
    const mark = (entry, k) => {
      const id = `${entry}.${k}`;
      if (!where.has(id)) where.set(id, []);
      if (!where.get(id).some((p) => p.section === s.id && p.block === b.id)) where.get(id).push(place(s, b));
    };
    if (b.cms && !entries.get(b.cms)) { fail(`${s.id} › ${b.id}: cms ${b.cms} has no fields anywhere`); continue; }
    for (const k of Object.keys(b.fields ?? {})) mark(b.cms, k);
    for (const u of b.uses ?? []) {
      const from = [b.cms, "site"].filter(Boolean).find((id) => Object.keys(entries.get(id).fields).some((k) => owns(u, k)));
      if (!from) { fail(`${s.id} › ${b.id}: uses ${u}, which neither ${b.cms ?? "it"} nor site has`); continue; }
      for (const k of Object.keys(entries.get(from).fields)) if (owns(u, k)) mark(from, k);
    }
  }
}
for (const [entry, e] of entries) for (const k of Object.keys(e.fields)) {
  if (e.fields[k].type === "option") continue;
  // A group whose rows are used one by one shows wherever one of them does.
  if (e.fields[k].type === "object" && !where.has(`${entry}.${k}`)) {
    const inside = Object.keys(e.fields).filter((x) => x.startsWith(`${k}.`)).flatMap((x) => where.get(`${entry}.${x}`) ?? []);
    if (inside.length) where.set(`${entry}.${k}`, [...new Map(inside.map((p) => [`${p.section}.${p.block}`, p])).values()]);
  }
  // A field off the page (the tab's name, what Google and a shared link show) has no block to outline.
  if (e.fields[k].offPage) { where.set(`${entry}.${k}`, []); continue; }
  if (!where.has(`${entry}.${k}`)) fail(`${entry}.${k}: no block shows it (add it to a block's fields or uses)`);
}
const withWhere = (entry, fields) => {
  for (const [k, f] of Object.entries(fields)) f.where = where.get(`${entry}.${k}`) ?? [];
};
withWhere("site", out.global.fields);
for (const s of out.sections) for (const b of s.blocks) if (b.fields) withWhere(b.cms, b.fields);

if (problems.length) {
  console.error(`${SRC} has ${problems.length} problem(s):\n  - ${problems.join("\n  - ")}`);
  process.exit(1);
}
if (process.argv.includes("--check")) {
  console.log(`sections: ${SRC} is sound`);
  process.exit(0);
}

out.$description = `Generated from ${SRC} by npm run sections. Do not edit: edit the YAML.`;
out.entries = Object.fromEntries([...entries].map(([id, e]) => [id, { title: e.title, file: `content/${id}.json` }]));
out.nav = nav;
writeFileSync("design/sections.json", JSON.stringify(out, null, 2) + "\n");

// ── The table for people ───────────────────────────────────────────────────
const TYPE_VI = { text: "Chữ 1 dòng", longText: "Chữ nhiều dòng", url: "Link", image: "Ảnh", select: "Chọn một", object: "Nhóm", list: "Danh sách" };
const cmsTitle = (key) => entries.get(key)?.title ?? key;
const rule = (f) => {
  const r = [];
  if (f.required === false) r.push("được bỏ trống");
  if (f.type === "text" && f.max) r.push(`nhiều nhất ${f.max} ký tự`);
  if (f.type === "list" && (f.min || f.max)) r.push(f.min === f.max ? `đúng ${f.min} dòng` : [f.min ? `ít nhất ${f.min}` : "", f.max ? `nhiều nhất ${f.max}` : ""].filter(Boolean).join(", "));
  if (f.picture) r.push(`${f.picture.shape === "portrait" ? "dọc" : "ngang"}${f.picture.ratio ? ` ${f.picture.ratio}:1` : ""}, rộng từ ${f.picture.minWidth}px`);
  return r.join("; ");
};
const fieldRows = (entry, fields) =>
  Object.entries(fields)
    .filter(([, f]) => f.type !== "option")
    .map(([k, f]) => {
      const opts = f.type === "select" ? ` (${Object.entries(fields).filter(([x, o]) => x.startsWith(`${k}.`) && o.type === "option").map(([, o]) => o.label).join(", ")})` : "";
      return `| \`${k}\` | ${f.label} | ${TYPE_VI[f.type]}${opts} | ${rule(f)} | ${(where.get(`${entry}.${k}`) ?? []).map((p) => p.name).join(", ")} | ${f.hint ?? ""} |`;
    })
    .join("\n");
const head = "| Key | Label | Loại | Quy định | Hiện ở | Hướng dẫn |\n|---|---|---|---|---|---|";

const md = `<!-- Generated from ${SRC} by npm run sections. Do not edit by hand. -->

# Bản đồ section

Gọi một chỗ trên trang bằng **Section › Block**, ví dụ *Hero › Posters*, *Works › Projects*. Cùng một tên dùng ở desktop, phone, CMS, analytics và khi nhắn Claude.

## Quy tắc đặt tên

${spec.rules.map((r) => `- ${r}`).join("\n")}

## Thứ tự trên trang

| # | Section | id | Trang | Trên trang thấy | CMS | Desktop | Phone |
|---|---|---|---|---|---|---|---|
${spec.sections
  .map((s) => {
    const cms = [...new Set(s.blocks.map((b) => b.cms).filter(Boolean))].map(cmsTitle).join(", ");
    return `| ${s.no} | **${s.name}** | \`${s.id}\` | ${s.page ?? "/"} | ${s.onPage} | ${cms} | \`${s.desktop.split("/").pop()}\` | \`${s.phone.split("/").pop()}\` |`;
  })
  .join("\n")}

## Block trong từng section

${spec.sections
  .map(
    (s) => `### ${s.no} · ${s.name}

| Block | Là gì | Sửa ở |
|---|---|---|
${s.blocks.map((b) => `| ${s.name} › **${b.name}** | ${b.what} | ${b.cms ? cmsTitle(b.cms) : "Hình vẽ của thiết kế"} |`).join("\n")}
${s.blocks
  .filter((b) => b.fields)
  .map((b) => `\n**${s.name} › ${b.name}: ô trong CMS**\n\n${head}\n${fieldRows(b.cms, b.fields)}`)
  .join("\n")}
`,
  )
  .join("\n")}
## ${spec.global.no} · ${spec.global.name}

${spec.global.what}

${head}
${fieldRows("site", spec.global.fields)}
`;
writeFileSync("design/SECTIONS.md", md);
console.log(`sections: ${SRC} → design/sections.json, design/SECTIONS.md`);
