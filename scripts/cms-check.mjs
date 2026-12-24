// The CMS and the website stay one (owner, 2026-12-24): every word and picture
// a reader sees is a field at /keystatic, and every field there shows on the
// site. Runs before every build and stops it, saying what to fix, when:
//   1. a component writes a word or a photo itself instead of reading it from
//      lib/content.ts;
//   2. a file in content/ and the spec (design/site.yaml) disagree: a key the
//      CMS does not know (it would be lost at the next save), a required field
//      with nothing in it, words longer than the field's max;
//   3. a field shows nowhere (no data-field), or a data-field names no field.
// Not looked at: aria-label (read aloud, not seen), the owner's own tools and
// /lab, and drawings that are part of the design (/figma/*.svg).
// Run after scripts/sections.mjs, which writes design/sections.json.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

const root = new URL("..", import.meta.url).pathname;
const problems = [];
const words = (s) => /\p{L}/u.test(s);

/** The owner's panels and the trial page: nobody else sees them. */
const NOT_THE_SITE = /(^components\/lab\/|^app\/\(site\)\/lab\/|Tun(er|ing)\.tsx$|OwnerDeployStatus\.tsx$)/;
const files = (dir) =>
  readdirSync(join(root, dir), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(`${dir}/${e.name}`) : e.name.endsWith(".tsx") ? [`${dir}/${e.name}`] : [],
  );
const site = [...files("components"), ...files("app/(site)")].filter((f) => !NOT_THE_SITE.test(f));

// ── The spec's fields, by "entry.key" ──────────────────────────────────────
const spec = JSON.parse(readFileSync(join(root, "design/sections.json"), "utf8"));
const entries = Object.fromEntries(Object.keys(spec.entries).map((id) => [id, {}]));
Object.assign(entries.site, spec.global.fields);
for (const s of spec.sections) for (const b of s.blocks) if (b.fields) Object.assign(entries[b.cms], b.fields);
const known = new Set(Object.entries(entries).flatMap(([id, all]) => Object.keys(all).map((k) => `${id}.${k}`)));

// ── 1. Words and photos written in a component ─────────────────────────────
/** A property that ends up in front of the reader: { label: "ABOUT", href: … }. */
const SHOWN = new Set(["label", "title", "description"]);
const shown = new Set();
for (const file of [...site, "lib/sitemap.ts", "lib/site.ts", "app/manifest.ts"]) {
  const src = ts.createSourceFile(file, readFileSync(join(root, file), "utf8"), ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const say = (node, text) => {
    const { line } = src.getLineAndCharacterOfPosition(node.getStart(src));
    problems.push(`${file}:${line + 1} writes ${JSON.stringify(text.trim().slice(0, 60))} itself: make it a field in design/site.yaml and read it from lib/content.ts`);
  };
  const isText = (n) => ts.isStringLiteralLike(n) || n.kind === ts.SyntaxKind.TemplateHead;
  /** A string an expression between tags can come out as: {right ? "next" : "prev."}. */
  const said = (n) => {
    if (isText(n)) { if (words(n.text)) say(n, n.text); }
    else if (ts.isConditionalExpression(n)) { said(n.whenTrue); said(n.whenFalse); }
    else if (ts.isBinaryExpression(n)) { if (n.operatorToken.kind !== ts.SyntaxKind.EqualsEqualsEqualsToken) said(n.right); }
    else if (ts.isParenthesizedExpression(n)) said(n.expression);
    else if (ts.isTemplateExpression(n)) for (const t of [n.head, ...n.templateSpans.map((x) => x.literal)]) if (words(t.text)) say(t, t.text);
  };
  const walk = (n) => {
    if (ts.isJsxText(n) && words(n.text)) say(n, n.text);
    if (ts.isJsxExpression(n) && n.expression && (ts.isJsxElement(n.parent) || ts.isJsxFragment(n.parent))) said(n.expression);
    if (ts.isJsxAttribute(n) && n.initializer && ts.isStringLiteral(n.initializer)) {
      const name = n.name.getText(src), v = n.initializer.text;
      if (name === "alt" && words(v)) say(n, v);
      if (name === "src" && /\.(webp|avif|png|jpe?g|gif)$/i.test(v)) say(n, v);
    }
    if (ts.isPropertyAssignment(n) && SHOWN.has(n.name.getText(src)) && ts.isStringLiteralLike(n.initializer) && words(n.initializer.text)) say(n, n.initializer.text);
    // Where each field shows: data-field="…" and field="…", the fields a tab carries.
    if (isText(n)) for (const w of n.text.split(/\s+/)) {
      if (known.has(w)) shown.add(w);
      else if (ts.isJsxAttribute(n.parent) && /^(data-)?field$/.test(n.parent.name.getText(src)) && w) {
        problems.push(`${file}: data-field ${w} is not a field in design/site.yaml`);
      }
    }
    ts.forEachChild(n, walk);
  };
  walk(src);
}

// ── 2. The files in content/ against the spec ──────────────────────────────
for (const [id, all] of Object.entries(entries)) {
  const at = `content/${id}.json`;
  if (!existsSync(join(root, at))) { problems.push(`${at} is missing: the CMS has an entry for it`); continue; }
  const check = (value, key, here) => {
    const f = all[key];
    if (f.type === "object" || f.type === "list") {
      const kids = Object.keys(all).filter((k) => k.startsWith(`${key}.`) && !k.slice(key.length + 1).includes("."));
      const rows = f.type === "list" ? (value ?? []) : [value ?? {}];
      rows.forEach((row, i) => group(row, kids, f.type === "list" ? `${here}[${i + 1}]` : here));
      return;
    }
    const empty = value === undefined || value === null || (typeof value === "string" && !value.trim());
    if (empty && f.required !== false) problems.push(`${at}: ${here} (${f.label}) is empty and the CMS requires it`);
    if (f.type === "text" && f.max && String(value ?? "").length > f.max) problems.push(`${at}: ${here} (${f.label}) is ${value.length} characters, the most that fits is ${f.max}`);
    if (f.type === "image" && value && !existsSync(join(root, "public", value))) problems.push(`${at}: ${here} points at ${value}, which is not in public/`);
  };
  const group = (obj, keys, here) => {
    const names = new Map(keys.map((k) => [k.slice(k.lastIndexOf(".") + 1), k]));
    for (const k of Object.keys(obj)) if (!names.has(k)) problems.push(`${at}: ${here ? `${here}.` : ""}${k} is not a field in design/site.yaml, the CMS would drop it at the next save`);
    for (const [name, k] of names) check(obj[name], k, here ? `${here}.${name}` : name);
  };
  group(JSON.parse(readFileSync(join(root, at), "utf8")), Object.keys(all).filter((k) => !k.includes(".")), "");
}
for (const f of readdirSync(join(root, "content"))) if (!entries[f.replace(/\.json$/, "")]) problems.push(`content/${f} has no entry in the CMS`);

// ── 3. Fields nothing on the site shows ────────────────────────────────────
for (const [id, all] of Object.entries(entries)) for (const [k, f] of Object.entries(all)) {
  if (f.offPage || ["object", "list", "option"].includes(f.type)) continue;
  // Drawn on a canvas, it has no element of its own: the preview outlines its block.
  if (id === "hero" && k.startsWith("items.")) continue;
  if (!shown.has(`${id}.${k}`)) problems.push(`${id}.${k} (${f.label}) is in the CMS but no component shows it (data-field)`);
}

if (problems.length) {
  console.error(`cms: the CMS and the website are out of step in ${problems.length} place(s) (docs/STANDARDS.md › CMS):\n  - ${[...new Set(problems)].join("\n  - ")}`);
  process.exit(1);
}
console.log(`cms: ${known.size} fields, ${site.length} files: the CMS and the website say the same.`);
