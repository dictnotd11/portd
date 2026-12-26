// What the content must keep to, asked in two places: before every build
// (scripts/cms-check.mjs) and before the website takes a Save without one
// (lib/contentServer.ts).

/** Files a change of which needs a new build. The rest is content, read as it is saved, and notes for people. */
export const isCode = (/** @type {string} */ path) => !/^(content|public\/content|docs)\/|\.md$/.test(path);

/**
 * What is wrong in one entry's file, as [where, label, what] lines: a key the
 * CMS does not know, a required field with nothing in it, words longer than
 * the field's max, a picture that is not there.
 * @param {unknown} data the file
 * @param {Record<string, { type: string; label: string; required?: boolean; max?: number }>} all the entry's fields, by dotted key
 * @param {(path: string) => boolean} hasPicture whether /content/… is there
 * @returns {{ here: string; label: string; what: "unknown" | "empty" | "long" | "missing"; said?: string }[]}
 */
export function problemsIn(data, all, hasPicture) {
  /** @type {ReturnType<typeof problemsIn>} */
  const out = [];
  /** @type {(value: any, key: string, here: string) => void} */
  const check = (value, key, here) => {
    const f = all[key];
    if (f.type === "object" || f.type === "list") {
      const kids = Object.keys(all).filter((k) => k.startsWith(`${key}.`) && !k.slice(key.length + 1).includes("."));
      const rows = f.type === "list" ? (value ?? []) : [value ?? {}];
      rows.forEach((/** @type {any} */ row, /** @type {number} */ i) => group(row, kids, f.type === "list" ? `${here}[${i + 1}]` : here));
      return;
    }
    const empty = value === undefined || value === null || (typeof value === "string" && !value.trim());
    if (empty && f.required !== false) out.push({ here, label: f.label, what: "empty" });
    if (f.type === "text" && f.max && String(value ?? "").length > f.max) out.push({ here, label: f.label, what: "long", said: `${value.length}/${f.max}` });
    if (f.type === "image" && value && !hasPicture(value)) out.push({ here, label: f.label, what: "missing", said: value });
  };
  /** @type {(obj: any, keys: string[], here: string) => void} */
  const group = (obj, keys, here) => {
    const names = new Map(keys.map((k) => [k.slice(k.lastIndexOf(".") + 1), k]));
    for (const k of Object.keys(obj)) if (!names.has(k)) out.push({ here: here ? `${here}.${k}` : k, label: k, what: "unknown" });
    for (const [name, k] of names) check(obj[name], k, here ? `${here}.${name}` : name);
  };
  group(data, Object.keys(all).filter((k) => !k.includes(".")), "");
  return out;
}
