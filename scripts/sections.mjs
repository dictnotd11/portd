// Writes design/SECTIONS.md from design/sections.json, the section map.
// Not committed (see .gitignore): /map edits sections.json in place, so the
// readable copy is written fresh before every dev run and build.
import { readFileSync, writeFileSync, existsSync } from "node:fs";

const map = JSON.parse(readFileSync("design/sections.json", "utf8"));
const cmsTitle = (key) =>
  key === "site" ? `${map.global.no} · ${map.global.name}` : (() => {
    const s = map.sections.find((x) => x.id === key);
    return `${s.no} · ${s.name}`;
  })();

const fieldRows = (fields) =>
  Object.entries(fields)
    .filter(([k]) => !/\.(lime|cream)$/.test(k))
    .map(([k, f]) => `| \`${k}\` | ${f.label} | ${f.hint ?? ""} |`)
    .join("\n");

let md = `<!-- Generated from design/sections.json by npm run sections. Do not edit by hand. -->

# Bản đồ section

Gọi một chỗ trên trang bằng **Section › Block**, ví dụ *Hero › Posters*, *Works › Projects*. Cùng một tên dùng ở desktop, phone, CMS, analytics và khi nhắn Claude.

## Quy tắc đặt tên

${map.rules.map((r) => `- ${r}`).join("\n")}

## Thứ tự trên trang

| # | Section | id | Trên trang thấy | CMS | Desktop | Phone |
|---|---|---|---|---|---|---|
${map.sections
  .map((s) => {
    const cms = [...new Set(s.blocks.map((b) => b.cms).filter(Boolean))].map(cmsTitle).join(", ");
    return `| ${s.no} | **${s.name}** | \`${s.id}\` | ${s.onPage} | ${cms} | \`${s.desktop.split("/").pop()}\` | \`${s.phone.split("/").pop()}\` |`;
  })
  .join("\n")}

## Block trong từng section

${map.sections
  .map(
    (s) => `### ${s.no} · ${s.name}

| Block | Là gì | Sửa ở |
|---|---|---|
${s.blocks.map((b) => `| ${s.name} › **${b.name}** | ${b.what} | ${b.cms ? cmsTitle(b.cms) : "Code (nhắn Claude)"} |`).join("\n")}
${s.blocks
  .filter((b) => b.fields)
  .map((b) => `\n**${s.name} › ${b.name}: ô trong CMS**\n\n| Key | Label | Hướng dẫn |\n|---|---|---|\n${fieldRows(b.fields)}`)
  .join("\n")}
`,
  )
  .join("\n")}
## ${map.global.no} · ${map.global.name}

${map.global.what}

| Key | Label | Hướng dẫn |
|---|---|---|
${fieldRows(map.global.fields)}
`;

const out = "design/SECTIONS.md";
if (process.argv.includes("--check")) {
  if (!existsSync(out) || readFileSync(out, "utf8") !== md) {
    console.error(`${out} is stale: run npm run sections`);
    process.exit(1);
  }
} else {
  writeFileSync(out, md);
  console.log(`sections: wrote ${out}`);
}
