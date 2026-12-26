"use client";

// The Projects table: Works' projects as a Framer-style collection (owner,
// 2026-12-22). A sidebar of collections with counts, a table of rows (drag to
// reorder, tick to select, thumbnail, year, type, categories, role, pictures,
// status), a toolbar (add, sort, filter, search). Clicking a row pushes a
// panel in from the right — beside the table, not over it — with every field
// of that project and its own Lưu. Reorder and delete save at once, like
// Framer; editing a project saves from its panel.
//
// Fields, labels, hints, required and picture rules all come from the spec
// (design/site.yaml through lib/sections.ts), like Keystatic's own form.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ENTRIES, fieldsOf, titleOf, type Field } from "../../../lib/sections";
import { slugOf } from "../../../lib/slug";
import { checkPicture, profileOf } from "../notices/Notices";
import { show, dismiss } from "../notices/store";
import { SITE } from "../notices/github";
import { live, load, pictureUrl, save, SignedOut, Stale, type Project, type Snapshot } from "./data";
import { plan, type Pending, type Row } from "./plan";

// ── The spec ──────────────────────────────────────────────────────────────

const ALL = fieldsOf("works");
const F = (k: string): Field | undefined => ALL[`items.${k}`];
const label = (k: string, fallback: string) => F(k)?.label ?? fallback;
const required = (k: string) => (F(k) ? F(k)!.required !== false : false);
const LIST = ALL.items;

/** The panel's groups. A field the spec adds later lands in "Khác". */
const GROUPS: { title: string; keys: string[] }[] = [
  { title: "Thông tin", keys: ["title", "tail", "year", "month", "kind", "scope", "live"] },
  { title: "Nội dung", keys: ["intro", "note", "story", "categories", "skills"] },
  { title: "Ảnh", keys: ["image", "poster", "portrait", "archive", "gallery"] },
];
const KNOWN = new Set(GROUPS.flatMap((g) => g.keys));
const OTHER = Object.keys(ALL)
  .filter((k) => k.startsWith("items.") && k.split(".").length === 2)
  .map((k) => k.slice(6))
  .filter((k) => !KNOWN.has(k) && ALL[`items.${k}`].type !== "option");
if (OTHER.length) GROUPS.push({ title: "Khác", keys: OTHER });

const TEXT_KEYS = Object.keys(ALL)
  .filter((k) => k.startsWith("items.") && k.split(".").length === 2 && ["text", "longText", "url"].includes(ALL[k].type))
  .map((k) => k.slice(6));

// ── Small helpers ─────────────────────────────────────────────────────────

const PLACEHOLDER = /^\(.*\)$/;
const lines = (s?: string) => (s ?? "").split("\n").map((x) => x.trim()).filter(Boolean);
const uid = () => Math.random().toString(36).slice(2, 10);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

type Status = { tone: "ok" | "temp" | "missing"; text: string; detail: string[] };

function statusOf(p: Project): Status {
  const missing = TEXT_KEYS.concat(["image"]).filter((k) => required(k) && !String(p[k] ?? "").trim());
  if (missing.length) return { tone: "missing", text: "Thiếu", detail: missing.map((k) => label(k, k)) };
  const temp = TEXT_KEYS.filter((k) => lines(String(p[k] ?? "")).some((l) => PLACEHOLDER.test(l)));
  if (temp.length) return { tone: "temp", text: `Chữ tạm · ${temp.length}`, detail: temp.map((k) => label(k, k)) };
  return { tone: "ok", text: "Đủ", detail: [] };
}

const entryHref = (id: string, classic = false) =>
  `${live ? "/keystatic/branch/main" : "/keystatic"}/singleton/${id}${classic ? "?classic=1" : ""}`;

type Sort = "order" | "title" | "year";
type Filter = { kind: string | null; status: Status["tone"] | null };

// ── Picture field ─────────────────────────────────────────────────────────

function PictureField({
  field, value, chosen, head, onChoose, onClear, compact = false,
}: {
  field: Field | undefined; value: string | null | undefined; chosen?: { url: string };
  head: string | null; onChoose: (f: File) => void; onClear?: () => void; compact?: boolean;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const src = chosen?.url ?? pictureUrl(value, head);
  const pick = (files: FileList | null | undefined) => {
    const f = files?.[0];
    if (!f) return;
    if (field) void checkPicture(f, profileOf(field) ?? null);
    onChoose(f);
  };
  const ratio = field?.picture?.ratio ?? (field?.picture?.shape === "portrait" ? 0.75 : 1.5);
  return (
    <div
      className={`pa-pic${over ? " is-over" : ""}${compact ? " is-compact" : ""}`}
      data-own-check
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files); }}
    >
      <button type="button" className="pa-pic__frame" style={{ aspectRatio: String(ratio) }} onClick={() => input.current?.click()}>
        {src ? <img src={src} alt="" /> : <span>Kéo ảnh vào đây hoặc bấm để chọn</span>}
        {chosen ? <em className="pa-pic__new">Ảnh mới · chưa lưu</em> : null}
      </button>
      {!compact ? (
        <div className="pa-pic__actions">
          <button type="button" onClick={() => input.current?.click()}>{src ? "Đổi ảnh" : "Chọn ảnh"}</button>
          {onClear && src ? <button type="button" onClick={onClear}>Gỡ ảnh</button> : null}
        </div>
      ) : null}
      <input ref={input} type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
    </div>
  );
}

/** The project's two lists of pictures. */
type List = "gallery" | "archive";
/** What each of Ảnh Archive fills on the Collect page, in order. */
const FRAMES = ["X.1", "X.2", "tràn cao", "X.3", "X.3", "X.3", "tràn viền"];

// ── The panel ─────────────────────────────────────────────────────────────

type Draft = { p: Project; pending: Pending };

function Panel({
  row, isNew, index, count, head, saving, onChange, onSave, onReset, onClose, onStep, draft,
}: {
  row: Row | null; isNew: boolean; index: number; count: number; head: string | null; saving: boolean;
  draft: Draft; onChange: (d: Draft) => void; onSave: () => void; onReset: () => void; onClose: () => void;
  onStep: (dir: -1 | 1) => void;
}) {
  const dirty = isNew || (row ? !same(row.p, draft.p) || Object.keys(draft.pending).length > 0 : false);
  const [tried, setTried] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  useEffect(() => setTried(false), [row?.id, isNew]);

  const set = (k: string, v: unknown) => onChange({ ...draft, p: { ...draft.p, [k]: v } });
  const choose = (slot: string, f: File) => {
    const old = draft.pending[slot];
    if (old) URL.revokeObjectURL(old.url);
    onChange({ ...draft, pending: { ...draft.pending, [slot]: { file: f, url: URL.createObjectURL(f) } } });
  };

  const setList = (list: List, g: { image: string }[], pending: Pending) => onChange({ p: { ...draft.p, [list]: g }, pending });
  /** A list's slots are by position; moving a picture moves its pending file with it. */
  const remapList = (list: List, order: number[]) => {
    const now = draft.p[list] ?? [];
    const pending: Pending = {};
    for (const [k, v] of Object.entries(draft.pending)) if (!k.startsWith(`${list}.`)) pending[k] = v;
    order.forEach((from, to) => {
      const v = draft.pending[`${list}.${from}`];
      if (v) pending[`${list}.${to}`] = v;
    });
    setList(list, order.map((i) => now[i]), pending);
  };

  const invalid = [...TEXT_KEYS, "image"].filter(
    (k) => required(k) && !(k === "image" ? draft.p.image || draft.pending.image : String(draft.p[k] ?? "").trim()),
  );
  const trySave = () => {
    setTried(true);
    if (invalid.length) {
      const el = body.current?.querySelector<HTMLElement>(`[data-key="${invalid[0]}"]`);
      el?.scrollIntoView({ block: "center", behavior: "smooth" });
      el?.querySelector<HTMLElement>("input,textarea,button")?.focus({ preventScroll: true });
      show({
        id: "pa-invalid",
        tone: "warning",
        title: "Chưa lưu: còn ô bắt buộc trống",
        body: [`${invalid.map((k) => label(k, k)).join(", ")}. Đã cuộn tới ô đầu tiên.`],
      });
      return;
    }
    onSave();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (dirty && !saving) trySave();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const renderField = (k: string) => {
    const f = F(k);
    if (!f) return null;
    const bad = tried && invalid.includes(k);
    const temp = lines(String(draft.p[k] ?? "")).some((l) => PLACEHOLDER.test(l));
    const head_ = (
      <div className="pa-field__head">
        <label htmlFor={`pa-${k}`}>{f.label}{f.required !== false ? <i aria-hidden> *</i> : null}</label>
        {temp ? <span className="pa-chip pa-chip--temp">chữ tạm</span> : null}
      </div>
    );
    const hint = f.hint ? <p className="pa-field__hint">{f.hint}</p> : null;
    if (f.type === "text" || f.type === "url")
      return (
        <div key={k} className={`pa-field${bad ? " is-bad" : ""}`} data-key={k}>
          {head_}
          <input id={`pa-${k}`} value={String(draft.p[k] ?? "")} onChange={(e) => set(k, e.target.value)} aria-invalid={bad || undefined} />
          {hint}
        </div>
      );
    if (f.type === "longText")
      return (
        <div key={k} className={`pa-field${bad ? " is-bad" : ""}`} data-key={k}>
          {head_}
          <textarea
            id={`pa-${k}`}
            rows={Math.min(8, Math.max(2, String(draft.p[k] ?? "").split("\n").length + 1))}
            value={String(draft.p[k] ?? "")}
            onChange={(e) => set(k, e.target.value)}
            aria-invalid={bad || undefined}
          />
          {hint}
        </div>
      );
    if (f.type === "image")
      return (
        <div key={k} className={`pa-field${bad ? " is-bad" : ""}`} data-key={k}>
          {head_}
          <PictureField
            field={f}
            value={(draft.p[k] as string) ?? null}
            chosen={draft.pending[k]}
            head={head}
            onChoose={(file) => choose(k, file)}
            onClear={f.required === false ? () => {
              const pending = { ...draft.pending };
              delete pending[k];
              onChange({ p: { ...draft.p, [k]: undefined }, pending });
            } : undefined}
          />
          {hint}
        </div>
      );
    if (f.type === "list" && (k === "gallery" || k === "archive")) {
      const gf = ALL[`items.${k}.image`];
      const pictures = draft.p[k] ?? [];
      return (
        <div key={k} className="pa-field" data-key={k}>
          <div className="pa-field__head">
            <label>{f.label}</label>
            <span className="pa-count">{pictures.length}</span>
          </div>
          {hint}
          <div className="pa-gallery">
            {pictures.map((g, i) => (
              <div key={i} className="pa-gallery__item">
                <PictureField field={gf} value={g.image} chosen={draft.pending[`${k}.${i}`]} head={head} compact onChoose={(file) => choose(`${k}.${i}`, file)} />
                <div className="pa-gallery__tools">
                  <button type="button" aria-label="Lên trước" disabled={i === 0} onClick={() => remapList(k, pictures.map((_, j) => (j === i - 1 ? i : j === i ? i - 1 : j)))}>←</button>
                  <span>{i + 1}{k === "archive" && FRAMES[i] ? ` · ${FRAMES[i]}` : ""}</span>
                  <button type="button" aria-label="Ra sau" disabled={i === pictures.length - 1} onClick={() => remapList(k, pictures.map((_, j) => (j === i ? i + 1 : j === i + 1 ? i : j)))}>→</button>
                  <button type="button" aria-label="Xoá ảnh này" onClick={() => remapList(k, pictures.map((_, j) => j).filter((j) => j !== i))}>×</button>
                </div>
              </div>
            ))}
            <label className="pa-gallery__add" data-own-check>
              <input
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={(e) => {
                  const files = [...(e.target.files ?? [])];
                  e.target.value = "";
                  if (!files.length) return;
                  const pending = { ...draft.pending };
                  files.forEach((file, n) => {
                    void checkPicture(file, gf ? profileOf(gf) ?? null : null);
                    pending[`${k}.${pictures.length + n}`] = { file, url: URL.createObjectURL(file) };
                  });
                  setList(k, [...pictures, ...files.map(() => ({ image: "" }))], pending);
                }}
              />
              <span>+ Thêm ảnh</span>
            </label>
          </div>
        </div>
      );
    }
    return null;
  };

  const title = draft.p.title || (isNew ? "Project mới" : "Chưa đặt tên");
  const slug = row && !isNew ? slugOf(row.p.title) : null;
  return (
    <aside className="pa-panel" aria-label={`Sửa ${title}`}>
      <header className="pa-panel__head">
        <div className="pa-panel__title">
          <span className="pa-panel__eyebrow">{isNew ? "Thêm project" : `Project ${index + 1}/${count}`}</span>
          <strong>{title}</strong>
        </div>
        <div className="pa-panel__nav">
          {!isNew ? (
            <>
              <button type="button" aria-label="Project trước" onClick={() => onStep(-1)} disabled={index <= 0}>↑</button>
              <button type="button" aria-label="Project sau" onClick={() => onStep(1)} disabled={index >= count - 1}>↓</button>
            </>
          ) : null}
          {slug ? <a href={`${live ? SITE : ""}/works/${slug}`} target="_blank" rel="noreferrer">Xem trang ↗</a> : null}
          <button type="button" aria-label="Đóng" onClick={onClose}>×</button>
        </div>
      </header>
      <div className="pa-panel__body" ref={body}>
        {GROUPS.map((g) => (
          <section key={g.title} className="pa-group">
            <h3>{g.title}</h3>
            {g.keys.map(renderField)}
          </section>
        ))}
      </div>
      <footer className="pa-panel__foot">
        <span className={`pa-panel__state${dirty ? " is-dirty" : ""}`}>
          {saving ? "Đang lưu…" : dirty ? "Có thay đổi chưa lưu" : "Đã lưu"}
        </span>
        <div>
          {dirty && !isNew ? <button type="button" className="pa-btn" onClick={onReset} disabled={saving}>Huỷ thay đổi</button> : null}
          <button type="button" className="pa-btn pa-btn--primary" onClick={trySave} disabled={!dirty || saving}>
            {isNew ? "Thêm project" : "Lưu"}
          </button>
        </div>
      </footer>
    </aside>
  );
}

// ── The page ──────────────────────────────────────────────────────────────

export default function ProjectsAdmin() {
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [signedOut, setSignedOut] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [saving, setSaving] = useState(false);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [sort, setSort] = useState<Sort>("order");
  const [filter, setFilter] = useState<Filter>({ kind: null, status: null });
  const [menu, setMenu] = useState<"sort" | "filter" | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [dropAt, setDropAt] = useState<number | null>(null);
  const [orderDirty, setOrderDirty] = useState(false);
  const orderTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const adopt = useCallback((s: Snapshot, keep?: Row[]): Row[] => {
    // Keep row ids stable across reloads where the project is the same one, so an open panel stays put.
    const next = s.items.map((p, i) => ({ id: keep?.[i]?.p.title === p.title ? keep[i].id : uid(), p }));
    setSnap(s);
    setRows(next);
    return next;
  }, []);

  const refresh = useCallback(async (keep?: Row[]) => {
    try {
      const s = await load();
      const next = adopt(s, keep);
      setError(null);
      setSignedOut(false);
      return next;
    } catch (e) {
      if (e instanceof SignedOut) setSignedOut(true);
      else setError(String((e as Error).message ?? e));
      return null;
    }
  }, [adopt]);

  useEffect(() => { void refresh(); }, [refresh]);

  const open = rows.find((r) => r.id === openId) ?? null;
  const openIndex = open ? rows.indexOf(open) : -1;
  const dirty = !!draft && (isNew || (open ? !same(open.p, draft.p) || Object.keys(draft.pending).length > 0 : false));

  // Leaving the page with work not saved.
  useEffect(() => {
    if (!dirty && !orderDirty) return;
    const guard = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [dirty, orderDirty]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (menu) setMenu(null);
      else if (draft) close();
    };
    const onDown = (e: MouseEvent) => {
      if (menu && !(e.target as Element).closest(".pa-menu-wrap")) setMenu(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onDown);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("mousedown", onDown); };
  });

  const okToLeave = () => !dirty || window.confirm("Project này có thay đổi chưa lưu. Bỏ các thay đổi đó?");

  const openRow = (r: Row) => {
    if (r.id === openId && !isNew) return;
    if (!okToLeave()) return;
    setIsNew(false);
    setOpenId(r.id);
    setDraft({ p: structuredClone(r.p), pending: {} });
  };
  const close = () => {
    if (!okToLeave()) return;
    setOpenId(null);
    setIsNew(false);
    setDraft(null);
  };
  const addNew = () => {
    if (!okToLeave()) return;
    const blank: Project = { title: "", year: String(new Date().getFullYear()), kind: "", image: "", gallery: [] };
    setOpenId(null);
    setIsNew(true);
    setDraft({ p: blank, pending: {} });
  };
  const step = (dir: -1 | 1) => {
    const r = rows[openIndex + dir];
    if (r) openRow(r);
  };

  // ── Saving ──

  const commit = async (next: Row[], headline: string, afterOk?: (saved: Row[] | null) => void) => {
    if (!snap) return;
    setSaving(true);
    const local = !live;
    try {
      const { items, add, remove } = await plan(next, snap.items, snap.head);
      await save(snap, items, add, remove, headline);
      if (local) show({ id: "deploy", tone: "success", title: "Đã lưu vào file trên máy", body: ["Chế độ local: thay đổi nằm trong content/works.json, chưa lên web cho đến khi commit và push."] });
      afterOk?.(await refresh(next));
    } catch (e) {
      dismiss("saving");
      if (e instanceof Stale) {
        show({
          id: "pa-stale",
          tone: "warning",
          title: "Works vừa được lưu ở nơi khác",
          body: ["Đã tải bản mới nhất. Phần bạn đang sửa trong panel vẫn giữ nguyên, bấm Lưu lần nữa."],
        });
        await refresh(rows);
      } else if (e instanceof SignedOut) {
        setSignedOut(true);
        show({ id: "pa-signed-out", tone: "error", title: "Chưa đăng nhập GitHub", body: ["Đăng nhập lại rồi bấm Lưu. Phần đang sửa vẫn còn trong panel."] });
      } else {
        show({ id: "pa-error", tone: "error", title: "Chưa lưu được", body: [String((e as Error).message ?? e)] });
      }
    } finally {
      setSaving(false);
    }
  };

  const saveDraft = () => {
    if (!draft) return;
    const title = draft.p.title.trim() || "project";
    if (isNew) {
      const row: Row = { id: uid(), p: { ...draft.p, title: draft.p.title.trim() }, pending: draft.pending };
      const next = [...rows, row];
      void commit(next, `Add project ${title}`, (saved) => {
        const r = saved?.[saved.length - 1];
        setIsNew(false);
        if (r) { setOpenId(r.id); setDraft({ p: structuredClone(r.p), pending: {} }); }
        else { setOpenId(null); setDraft(null); }
      });
      return;
    }
    if (!open) return;
    const next = rows.map((r) => (r.id === open.id ? { ...r, p: draft.p, pending: draft.pending } : r));
    // Point the draft at what was saved (picture paths are renamed by plan()).
    const at = rows.indexOf(open);
    void commit(next, `Update project ${title}`, (saved) => {
      const r = saved?.[at];
      if (r) { setOpenId(r.id); setDraft({ p: structuredClone(r.p), pending: {} }); }
    });
  };

  const resetDraft = () => open && setDraft({ p: structuredClone(open.p), pending: {} });

  const removeSelected = () => {
    const next = rows.filter((r) => !selected.has(r.id));
    if (next.length < (LIST?.min ?? 1)) {
      show({ id: "pa-min", tone: "warning", title: `Works cần ít nhất ${LIST?.min ?? 1} project`, body: ["Thêm project mới trước rồi hãy xoá."] });
      return;
    }
    const n = rows.length - next.length;
    if (openId && selected.has(openId)) { setOpenId(null); setDraft(null); }
    setConfirmDelete(false);
    setSelected(new Set());
    setRows(next);
    void commit(next, `Delete ${n} project${n > 1 ? "s" : ""}`);
  };

  // Reorder saves on its own, a moment after the last drop, so several drags are one commit.
  const reorder = (from: number, to: number) => {
    if (from === to || from + 1 === to) return;
    const next = [...rows];
    const [r] = next.splice(from, 1);
    next.splice(to > from ? to - 1 : to, 0, r);
    setRows(next);
    setOrderDirty(true);
    clearTimeout(orderTimer.current);
    orderTimer.current = setTimeout(() => {
      setOrderDirty(false);
      void commit(next, "Reorder projects");
    }, 1200);
  };

  // ── View ──

  const kinds = useMemo(() => [...new Set(rows.map((r) => r.p.kind).filter(Boolean))], [rows]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = rows.filter((r) => {
      if (filter.kind && r.p.kind !== filter.kind) return false;
      if (filter.status && statusOf(r.p).tone !== filter.status) return false;
      if (!q) return true;
      return [r.p.title, r.p.kind, r.p.year, r.p.scope, r.p.categories].some((x) => String(x ?? "").toLowerCase().includes(q));
    });
    if (sort === "title") out = [...out].sort((a, b) => a.p.title.localeCompare(b.p.title, "vi"));
    if (sort === "year") out = [...out].sort((a, b) => String(b.p.year).localeCompare(String(a.p.year)));
    return out;
  }, [rows, query, filter, sort]);
  const canDrag = sort === "order" && !query && !filter.kind && !filter.status && !saving;
  const panelOpen = !!draft;
  const allChecked = shown.length > 0 && shown.every((r) => selected.has(r.id));

  const others = Object.keys(ENTRIES).filter((id) => id !== "works");

  return (
    <div className={`pa${panelOpen ? " has-panel" : ""}`}>
      <header className="pa-top">
        <a className="pa-brand" href="/keystatic">CMS</a>
        <div className="pa-top__center">
          Dict portfolio <span className="pa-branch">⑂ main</span>
        </div>
        <a className="pa-top__site" href={live ? SITE : "/"} target="_blank" rel="noreferrer">Xem website ↗</a>
      </header>

      <nav className="pa-side" aria-label="Các mục">
        <p className="pa-side__label">Collections</p>
        <a className="pa-side__item is-active" href="/keystatic/projects">
          <span>{LIST?.label ?? "Projects"}</span>
          <span className="pa-side__count">{rows.length || ""}</span>
        </a>
        <p className="pa-side__label">Các mục khác</p>
        {others.map((id) => (
          <a key={id} className="pa-side__item" href={entryHref(id)}>
            <span>{titleOf(id)}</span>
          </a>
        ))}
        <a className="pa-side__item pa-side__classic" href={entryHref("works", true)}>
          <span>Works (form cũ)</span>
        </a>
      </nav>

      <main className="pa-main">
        <div className="pa-table-wrap">
          <div className="pa-tools">
            <div className="pa-tools__left">
              <button type="button" className="pa-icon" title="Thêm project" onClick={addNew} disabled={!snap}>＋</button>
              <div className="pa-menu-wrap">
                <button type="button" className={`pa-icon${sort !== "order" ? " is-on" : ""}`} title="Sắp xếp" onClick={() => setMenu(menu === "sort" ? null : "sort")}>⇅</button>
                {menu === "sort" ? (
                  <div className="pa-menu" role="menu">
                    {([["order", "Theo thứ tự trên web"], ["title", "Theo tên A–Z"], ["year", "Năm mới nhất trước"]] as [Sort, string][]).map(([v, t]) => (
                      <button key={v} type="button" role="menuitemradio" aria-checked={sort === v} onClick={() => { setSort(v); setMenu(null); }}>
                        {sort === v ? "✓ " : ""}{t}
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
              <div className="pa-menu-wrap">
                <button type="button" className={`pa-icon${filter.kind || filter.status ? " is-on" : ""}`} title="Lọc" onClick={() => setMenu(menu === "filter" ? null : "filter")}>☰</button>
                {menu === "filter" ? (
                  <div className="pa-menu" role="menu">
                    <p>{label("kind", "Loại")}</p>
                    <button type="button" onClick={() => setFilter({ ...filter, kind: null })}>{!filter.kind ? "✓ " : ""}Tất cả</button>
                    {kinds.map((k) => (
                      <button key={k} type="button" onClick={() => setFilter({ ...filter, kind: k })}>{filter.kind === k ? "✓ " : ""}{k}</button>
                    ))}
                    <p>Trạng thái</p>
                    {([[null, "Tất cả"], ["ok", "Đủ"], ["temp", "Còn chữ tạm"], ["missing", "Thiếu ô bắt buộc"]] as [Filter["status"], string][]).map(([v, t]) => (
                      <button key={t} type="button" onClick={() => setFilter({ ...filter, status: v })}>{filter.status === v ? "✓ " : ""}{t}</button>
                    ))}
                  </div>
                ) : null}
              </div>
              <div className={`pa-search${searchOpen || query ? " is-open" : ""}`}>
                <button type="button" className="pa-icon" title="Tìm" onClick={() => setSearchOpen(true)}>⌕</button>
                {searchOpen || query ? (
                  <input autoFocus placeholder="Tìm project…" value={query} onChange={(e) => setQuery(e.target.value)} onBlur={() => !query && setSearchOpen(false)} />
                ) : null}
              </div>
            </div>
            <div className="pa-tools__right">
              {orderDirty ? <span className="pa-chip">Sẽ lưu thứ tự…</span> : null}
              {selected.size ? (
                confirmDelete ? (
                  <span className="pa-confirm">
                    Xoá {selected.size} project? Ảnh của chúng cũng bị xoá.
                    <button type="button" className="pa-btn pa-btn--danger" onClick={removeSelected} disabled={saving}>Xoá</button>
                    <button type="button" className="pa-btn" onClick={() => setConfirmDelete(false)}>Thôi</button>
                  </span>
                ) : (
                  <span className="pa-confirm">
                    Đã chọn {selected.size}
                    <button type="button" className="pa-btn" onClick={() => setConfirmDelete(true)} disabled={saving}>Xoá</button>
                    <button type="button" className="pa-btn" onClick={() => setSelected(new Set())}>Bỏ chọn</button>
                  </span>
                )
              ) : null}
            </div>
          </div>

          {signedOut ? (
            <div className="pa-empty">
              <p>Đăng nhập GitHub để sửa Works.</p>
              <a className="pa-btn pa-btn--primary" href="/keystatic">Đăng nhập</a>
            </div>
          ) : error ? (
            <div className="pa-empty">
              <p>{error}</p>
              <button type="button" className="pa-btn" onClick={() => void refresh()}>Thử lại</button>
            </div>
          ) : !snap ? (
            <div className="pa-empty"><p>Đang tải Works…</p></div>
          ) : (
            <table className="pa-table">
              <thead>
                <tr>
                  <th className="pa-c-handle" aria-label="Kéo để đổi thứ tự" />
                  <th className="pa-c-check">
                    <input type="checkbox" aria-label="Chọn tất cả" checked={allChecked} onChange={() => setSelected(allChecked ? new Set() : new Set(shown.map((r) => r.id)))} />
                  </th>
                  <th>{label("title", "Tên")}</th>
                  <th>{label("year", "Năm")}</th>
                  <th>{label("kind", "Loại")}</th>
                  <th>{label("categories", "Thể loại")}</th>
                  <th>{label("scope", "Vai trò")}</th>
                  <th>{label("gallery", "Ảnh chi tiết")}</th>
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody onDragLeave={() => setDropAt(null)}>
                {shown.map((r) => {
                  const i = rows.indexOf(r);
                  const st = statusOf(r.p);
                  const isOpen = r.id === openId;
                  return (
                    <tr
                      key={r.id}
                      className={`${isOpen ? "is-open" : ""}${dragId === r.id ? " is-dragging" : ""}${dropAt === i ? " drop-before" : ""}${dropAt === rows.length && i === rows.length - 1 ? " drop-after" : ""}`}
                      onClick={() => openRow(r)}
                      onDragOver={(e) => {
                        if (!dragId) return;
                        e.preventDefault();
                        const box = e.currentTarget.getBoundingClientRect();
                        setDropAt(e.clientY > box.top + box.height / 2 ? i + 1 : i);
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        const from = rows.findIndex((x) => x.id === dragId);
                        if (from >= 0 && dropAt !== null) reorder(from, dropAt);
                        setDragId(null);
                        setDropAt(null);
                      }}
                    >
                      <td className="pa-c-handle" onClick={(e) => e.stopPropagation()}>
                        <span
                          className={`pa-handle${canDrag ? "" : " is-off"}`}
                          draggable={canDrag}
                          title={canDrag ? "Kéo để đổi thứ tự trên web" : "Về thứ tự trên web, bỏ lọc và tìm để kéo"}
                          onDragStart={(e) => { setDragId(r.id); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", r.id); }}
                          onDragEnd={() => { setDragId(null); setDropAt(null); }}
                        >⠿</span>
                      </td>
                      <td className="pa-c-check" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          aria-label={`Chọn ${r.p.title}`}
                          checked={selected.has(r.id)}
                          onChange={() => {
                            const s = new Set(selected);
                            if (s.has(r.id)) s.delete(r.id); else s.add(r.id);
                            setSelected(s);
                            setConfirmDelete(false);
                          }}
                        />
                      </td>
                      <td className="pa-c-title">
                        <span className="pa-thumb">{r.p.image ? <img src={pictureUrl(r.p.image, snap.head)} alt="" loading="lazy" /> : null}</span>
                        <span className="pa-title">{r.p.title || "Chưa đặt tên"}</span>
                      </td>
                      <td className={PLACEHOLDER.test(r.p.year) ? "pa-muted" : ""}>{r.p.year}</td>
                      <td>{r.p.kind ? <span className={`pa-tag${PLACEHOLDER.test(r.p.kind) ? " is-temp" : ""}`}>{r.p.kind}</span> : null}</td>
                      <td className="pa-c-tags">
                        {lines(r.p.categories).slice(0, 3).map((c) => <span key={c} className={`pa-tag${PLACEHOLDER.test(c) ? " is-temp" : ""}`}>{c}</span>)}
                        {lines(r.p.categories).length > 3 ? <span className="pa-tag">+{lines(r.p.categories).length - 3}</span> : null}
                      </td>
                      <td className={PLACEHOLDER.test(r.p.scope ?? "") ? "pa-muted" : ""}>{r.p.scope}</td>
                      <td>{(r.p.gallery ?? []).length}</td>
                      <td>
                        <span className={`pa-status pa-status--${st.tone}`} title={st.detail.length ? st.detail.join(", ") : "Đủ thông tin"}>{st.text}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          {snap && !shown.length && rows.length ? <div className="pa-empty"><p>Không có project nào khớp.</p></div> : null}
        </div>

        <div className="pa-panel-slot" aria-hidden={!panelOpen}>
          {draft ? (
            <Panel
              row={open}
              isNew={isNew}
              index={openIndex}
              count={rows.length}
              head={snap?.head ?? null}
              saving={saving}
              draft={draft}
              onChange={setDraft}
              onSave={saveDraft}
              onReset={resetDraft}
              onClose={close}
              onStep={step}
            />
          ) : null}
        </div>
      </main>
    </div>
  );
}
