// The CMS and the website stay one (owner, 2026-12-24): every word and picture
// a reader sees is a field at /keystatic, and every field there shows on the
// site. Runs before every build and stops it, saying what to fix, when:
//   1. a component writes a word or a photo itself instead of reading it from
//      lib/content.ts;
//   2. a file in content/ and the spec (design/site.yaml) disagree: a key the
//      CMS does not know (it would be lost at the next save), a required field
//      with nothing in it, words longer than the field's max;
//   3. a field shows nowhere (no data-field), or a data-field names no field.
//   4. a module works something out from the content once and keeps it: the
//      content changes under a running site (lib/contentNow.ts).
// Not looked at: aria-label (read aloud, not seen), the owner's own tools and
// /lab, and drawings that are part of the design (/figma/*.svg).
// Run after scripts/sections.mjs, which writes design/sections.json.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";
import { problemsIn } from "./content-rules.mjs";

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

// ── 4. Content kept from when a module loaded ─────────────────────────────
const sources = [...site, ...[...readdirSync(join(root, "lib")).map((f) => `lib/${f}`), ...["components/sections", "components/sections/mobile"].flatMap((d) => readdirSync(join(root, d)).map((f) => `${d}/${f}`))].filter((f) => /[^.]\.ts$/.test(f))]
  .map((file) => ts.createSourceFile(file, readFileSync(join(root, file), "utf8"), ts.ScriptTarget.Latest, true));
/** Every name that changes with the content: `let x = fromContent(…)`, and what makes the Go to row. */
const alive = new Set(["raw", "goTo"]);
const tops = (src) => src.statements.filter(ts.isVariableStatement).flatMap((s) => [...s.declarationList.declarations]);
const renewed = (d) => d.initializer && ts.isCallExpression(d.initializer) && d.initializer.expression.getText() === "fromContent";
for (const src of sources) for (const d of tops(src)) if (renewed(d)) alive.add(d.name.getText());
for (const src of sources) {
  // Only names this file has from elsewhere, or renews itself: `intro` is also an entrance (lib/reveal.ts).
  const mine = new Set(tops(src).filter(renewed).map((d) => d.name.getText()));
  for (const s of src.statements) if (ts.isImportDeclaration(s) && !/reveal"$/.test(s.moduleSpecifier.getText()) && s.importClause?.namedBindings && ts.isNamedImports(s.importClause.namedBindings))
    for (const e of s.importClause.namedBindings.elements) if (alive.has((e.propertyName ?? e.name).text)) mine.add(e.name.text);
  const uses = (n) => (ts.isFunctionLike(n) ? null : ts.isIdentifier(n) && mine.has(n.text) && !(ts.isPropertyAccessExpression(n.parent) && n.parent.name === n) && !(ts.isPropertyAssignment(n.parent) && n.parent.name === n) ? n.text : ts.forEachChild(n, uses) ?? null);
  for (const d of tops(src)) {
    if (!d.initializer || renewed(d) || src.fileName === "lib/contentNow.ts") continue;
    // A function run on the spot is worked out on the spot too.
    let from = d.initializer;
    if (ts.isCallExpression(from) && ts.isParenthesizedExpression(from.expression) && ts.isFunctionLike(from.expression.expression)) from = from.expression.expression.body;
    const name = uses(from);
    if (name) problems.push(`${src.fileName}: ${d.name.getText()} keeps ${name} as it was when the module loaded, and a Save would not reach it: let ${d.name.getText()} = fromContent(() => …) (lib/contentNow.ts), or read it inside the component`);
  }
}

// ── 2. The files in content/ against the spec ──────────────────────────────
for (const [id, all] of Object.entries(entries)) {
  const at = `content/${id}.json`;
  if (!existsSync(join(root, at))) { problems.push(`${at} is missing: the CMS has an entry for it`); continue; }
  for (const p of problemsIn(JSON.parse(readFileSync(join(root, at), "utf8")), all, (path) => existsSync(join(root, "public", path)))) {
    if (p.what === "unknown") problems.push(`${at}: ${p.here} is not a field in design/site.yaml, the CMS would drop it at the next save`);
    if (p.what === "empty") problems.push(`${at}: ${p.here} (${p.label}) is empty and the CMS requires it`);
    if (p.what === "long") problems.push(`${at}: ${p.here} (${p.label}) is longer than fits: ${p.said} characters`);
    if (p.what === "missing") problems.push(`${at}: ${p.here} points at ${p.said}, which is not in public/`);
  }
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
