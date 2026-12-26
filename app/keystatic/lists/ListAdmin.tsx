"use client";

// One list of the CMS as a table, like Framer's (owner, 2026-12-22): rows to
// drag, tick and open, a toolbar (add, sort, filter, search). Clicking a row
// pushes a panel in from the right, beside the table, not over it, with every
// field of that row and its own Lưu. Reorder and delete save at once; editing
// a row saves from its panel. Danh sách Project and Danh sách Collect are the
// same table over two files (lists.ts, owner, 2026-12-26).
//
// It sits inside Keystatic's page (ListHost.tsx) and wears Keystatic's colours
// and type (lists.css). Fields, labels, hints, required and picture rules all
// come from the spec (design/site.yaml through lib/sections.ts), like
// Keystatic's own form.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Field } from "../../../lib/sections";
import { checkPicture, profileOf } from "../notices/Notices";
import { show, dismiss } from "../notices/store";
import { SITE } from "../notices/github";
import { live, load, picturesIn, pictureUrl, save, SignedOut, Stale, type Item, type Pictures, type Snapshot } from "./data";
import type { ListDef } from "./lists";
import { plan, type Pending, type Row } from "./plan";

const labelOf = (def: ListDef, k: string) => def.fields[k]?.label ?? k;
const required = (def: ListDef, k: string) => !!def.fields[k] && def.fields[k].required !== false;
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

// ── Small helpers ─────────────────────────────────────────────────────────

const PLACEHOLDER = /^\(.*\)$/;
const lines = (s?: string) => (s ?? "").split("\n").map((x) => x.trim()).filter(Boolean);
const uid = () => Math.random().toString(36).slice(2, 10);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

type Status = { tone: "ok" | "temp" | "missing"; text: string; detail: string[] };

function statusOf(def: ListDef, p: Item): Status {
  const missing = [...def.texts, ...def.images].filter((k) => required(def, k) && !String(p[k] ?? "").trim());
  if (missing.length) return { tone: "missing", text: "Thiếu", detail: missing.map((k) => labelOf(def, k)) };
  const temp = def.texts.filter((k) => lines(String(p[k] ?? "")).some((l) => PLACEHOLDER.test(l)));
  if (temp.length) return { tone: "temp", text: `Chữ tạm · ${temp.length}`, detail: temp.map((k) => labelOf(def, k)) };
  return { tone: "ok", text: "Đủ", detail: [] };
}

type Sort = "order" | "title" | "year";
type Filter = { value: string | null; status: Status["tone"] | null };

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

// ── The panel ─────────────────────────────────────────────────────────────

type Draft = { p: Item; pending: Pending };

// Edits not saved when another entry of the CMS is opened: kept here and put
// back when the reader returns, as Keystatic keeps its own drafts.
type Stash = { base: Item | null; draft: Draft };
const stash = new Map<string, Stash>();
export const hasStash = () => stash.size > 0;

function Panel({
  def, row, isNew, index, count, head, saving, onChange, onSave, onReset, onClose, onStep, draft,
}: {
  def: ListDef; row: Row | null; isNew: boolean; index: number; count: number; head: string | null; saving: boolean;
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

  const setList = (list: string, g: Pictures, pending: Pending) => onChange({ p: { ...draft.p, [list]: g }, pending });
  /** A list's slots are by position; moving a picture moves its pending file with it. */
  const remapList = (list: string, order: number[]) => {
    const now = picturesIn(draft.p, list);
    const pending: Pending = {};
    for (const [k, v] of Object.entries(draft.pending)) if (!k.startsWith(`${list}.`)) pending[k] = v;
    order.forEach((from, to) => {
      const v = draft.pending[`${list}.${from}`];
      if (v) pending[`${list}.${to}`] = v;
    });
    setList(list, order.map((i) => now[i]), pending);
  };

  const invalid = [...def.texts, ...def.images].filter((k) => required(def, k) && !draft.pending[k] && !String(draft.p[k] ?? "").trim());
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
        body: [`${invalid.map((k) => labelOf(def, k)).join(", ")}. Đã cuộn tới ô đầu tiên.`],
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
    const f = def.fields[k];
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
    if (f.type === "list") {
      const gf = def.inside[k];
      const pictures = picturesIn(draft.p, k);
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
                  <span>{i + 1}{def.place ? ` · ${def.place(k, i, pictures.length)}` : ""}</span>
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

  const title = draft.p.title || (isNew ? `${cap(def.noun)} mới` : "Chưa đặt tên");
  return (
    <aside className="pa-panel" aria-label={`Sửa ${title}`}>
      <header className="pa-panel__head">
        <div className="pa-panel__title">
          <span className="pa-panel__eyebrow">{isNew ? `Thêm ${def.noun}` : `${cap(def.noun)} ${index + 1}/${count}`}</span>
          <strong>{title}</strong>
        </div>
        <div className="pa-panel__nav">
          {!isNew ? (
            <>
              <button type="button" aria-label={`${cap(def.noun)} trước`} onClick={() => onStep(-1)} disabled={index <= 0}>↑</button>
              <button type="button" aria-label={`${cap(def.noun)} sau`} onClick={() => onStep(1)} disabled={index >= count - 1}>↓</button>
            </>
          ) : null}
          {row && !isNew ? <a href={`${live ? SITE : ""}${def.page(row.p.title)}`} target="_blank" rel="noreferrer">Xem trang ↗</a> : null}
          <button type="button" aria-label="Đóng" onClick={onClose}>×</button>
        </div>
      </header>
      <div className="pa-panel__body" ref={body}>
        {def.groups.map((g) => (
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
            {isNew ? `Thêm ${def.noun}` : "Lưu"}
          </button>
        </div>
      </footer>
    </aside>
  );
}

/** One column of a row: tags for a list of words or the kind, a count for pictures, else the words. */
function Cell({ def, k, p }: { def: ListDef; k: string; p: Item }) {
  if (def.fields[k]?.type === "list") return <td>{picturesIn(p, k).length}</td>;
  const text = String(p[k] ?? "");
  if (k !== "categories" && k !== "kind") return <td className={PLACEHOLDER.test(text) ? "pa-muted" : ""}>{text}</td>;
  const all = lines(text);
  return (
    <td className="pa-c-tags">
      {all.slice(0, 3).map((c) => <span key={c} className={`pa-tag${PLACEHOLDER.test(c) ? " is-temp" : ""}`}>{c}</span>)}
      {all.length > 3 ? <span className="pa-tag">+{all.length - 3}</span> : null}
    </td>
  );
}

// ── The page ──────────────────────────────────────────────────────────────

export default function ListAdmin({ def }: { def: ListDef }) {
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
  const [filter, setFilter] = useState<Filter>({ value: null, status: null });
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

  const refresh = useCallback(async (keep?: Row[], gone?: () => boolean) => {
    try {
      const s = await load(def);
      if (gone?.()) return null;
      const next = adopt(s, keep);
      setError(null);
      setSignedOut(false);
      return next;
    } catch (e) {
      if (e instanceof SignedOut) setSignedOut(true);
      else setError(String((e as Error).message ?? e));
      return null;
    }
  }, [adopt, def]);

  useEffect(() => {
    let left = false;
    void refresh(undefined, () => left).then((loaded) => {
      const kept = stash.get(def.entry);
      if (!loaded || !kept) return;
      stash.delete(def.entry);
      const r = kept.base ? loaded.find((x) => same(x.p, kept.base)) ?? loaded.find((x) => x.p.title === kept.base!.title) : undefined;
      setIsNew(!r);
      setOpenId(r?.id ?? null);
      setDraft(kept.draft);
    });
    return () => { left = true; };
  }, [refresh, def]);

  const open = rows.find((r) => r.id === openId) ?? null;
  const openIndex = open ? rows.indexOf(open) : -1;
  const dirty = !!draft && (isNew || (open ? !same(open.p, draft.p) || Object.keys(draft.pending).length > 0 : false));

  // Another entry opened with work not saved: keep it for the way back.
  const leaving = useRef<Stash | null>(null);
  leaving.current = dirty && draft && !saving ? { base: open?.p ?? null, draft } : null;
  useEffect(() => () => {
    if (!leaving.current) return;
    stash.set(def.entry, leaving.current);
    show({
      id: "pa-kept",
      tone: "warning",
      title: `${leaving.current.draft.p.title || cap(def.noun)}: chưa lưu`,
      body: [`Phần đang sửa vẫn được giữ. Mở lại ${def.title} để sửa tiếp và bấm Lưu.`],
    });
  }, [def]);

  // Leaving the CMS with work not saved.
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

  const okToLeave = () => !dirty || window.confirm(`${cap(def.noun)} này có thay đổi chưa lưu. Bỏ các thay đổi đó?`);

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
    const blank: Item = { title: "", year: String(new Date().getFullYear()) };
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
      const { items, add, remove } = await plan(def, next, snap.items, snap.head);
      await save(def, snap, items, add, remove, headline);
      if (local) show({ id: "deploy", tone: "success", title: "Đã lưu vào file trên máy", body: [`Chế độ local: thay đổi nằm trong ${def.file}, chưa lên web cho đến khi commit và push.`] });
      // Read again after every save, a reorder and a delete too (afterOk?.(await …) skipped it for those).
      const saved = await refresh(next);
      afterOk?.(saved);
    } catch (e) {
      dismiss("saving");
      if (e instanceof Stale) {
        show({
          id: "pa-stale",
          tone: "warning",
          title: `${def.title} vừa được lưu ở nơi khác`,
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
    const title = draft.p.title.trim() || def.commit;
    if (isNew) {
      const row: Row = { id: uid(), p: { ...draft.p, title: draft.p.title.trim() }, pending: draft.pending };
      const next = [...rows, row];
      void commit(next, `Add ${def.commit} ${title}`, (saved) => {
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
    void commit(next, `Update ${def.commit} ${title}`, (saved) => {
      const r = saved?.[at];
      if (r) { setOpenId(r.id); setDraft({ p: structuredClone(r.p), pending: {} }); }
    });
  };

  const resetDraft = () => open && setDraft({ p: structuredClone(open.p), pending: {} });

  const removeSelected = () => {
    const next = rows.filter((r) => !selected.has(r.id));
    if (next.length < def.min) {
      show({ id: "pa-min", tone: "warning", title: `${def.title} cần ít nhất ${def.min} ${def.noun}`, body: [`Thêm ${def.noun} mới trước rồi hãy xoá.`] });
      return;
    }
    const n = rows.length - next.length;
    if (openId && selected.has(openId)) { setOpenId(null); setDraft(null); }
    setConfirmDelete(false);
    setSelected(new Set());
    setRows(next);
    void commit(next, `Delete ${n} ${def.commit}${n > 1 ? "s" : ""}`);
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
      void commit(next, `Reorder ${def.title}`);
    }, 1200);
  };

  // ── View ──

  const values = useMemo(() => [...new Set(rows.map((r) => String(r.p[def.filter] ?? "")).filter(Boolean))], [rows, def]);
  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    let out = rows.filter((r) => {
      if (filter.value && r.p[def.filter] !== filter.value) return false;
      if (filter.status && statusOf(def, r.p).tone !== filter.status) return false;
      if (!q) return true;
      return [r.p.title, r.p[def.filter], r.p.year, r.p.scope, r.p.categories].some((x) => String(x ?? "").toLowerCase().includes(q));
    });
    if (sort === "title") out = [...out].sort((a, b) => a.p.title.localeCompare(b.p.title, "vi"));
    if (sort === "year") out = [...out].sort((a, b) => String(b.p.year).localeCompare(String(a.p.year)));
    return out;
  }, [rows, query, filter, sort, def]);
  const canDrag = sort === "order" && !query && !filter.value && !filter.status && !saving;
  const panelOpen = !!draft;
  const allChecked = shown.length > 0 && shown.every((r) => selected.has(r.id));

  return (
    <div className={`pa${panelOpen ? " has-panel" : ""}`}>
      <div className="pa-main">
        <div className="pa-table-wrap">
          <div className="pa-tools">
            <div className="pa-tools__left">
              <button type="button" className="pa-icon" title={`Thêm ${def.noun}`} aria-label={`Thêm ${def.noun}`} onClick={addNew} disabled={!snap}>＋</button>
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
                <button type="button" className={`pa-icon${filter.value || filter.status ? " is-on" : ""}`} title="Lọc" onClick={() => setMenu(menu === "filter" ? null : "filter")}>☰</button>
                {menu === "filter" ? (
                  <div className="pa-menu" role="menu">
                    <p>{labelOf(def, def.filter)}</p>
                    <button type="button" onClick={() => setFilter({ ...filter, value: null })}>{!filter.value ? "✓ " : ""}Tất cả</button>
                    {values.map((k) => (
                      <button key={k} type="button" onClick={() => setFilter({ ...filter, value: k })}>{filter.value === k ? "✓ " : ""}{k}</button>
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
                  <input autoFocus placeholder={`Tìm ${def.noun}…`} value={query} onChange={(e) => setQuery(e.target.value)} onBlur={() => !query && setSearchOpen(false)} />
                ) : null}
              </div>
            </div>
            <div className="pa-tools__right">
              {!selected.size ? <span className="pa-total">{rows.length ? `${rows.length} ${def.noun}` : ""}</span> : null}
              {orderDirty ? <span className="pa-chip">Sẽ lưu thứ tự…</span> : null}
              {selected.size ? (
                confirmDelete ? (
                  <span className="pa-confirm">
                    Xoá {selected.size} {def.noun}? Ảnh của chúng cũng bị xoá.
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
              <p>Đăng nhập GitHub để sửa {def.title}.</p>
              <a className="pa-btn pa-btn--primary" href="/keystatic">Đăng nhập</a>
            </div>
          ) : error ? (
            <div className="pa-empty">
              <p>{error}</p>
              <button type="button" className="pa-btn" onClick={() => void refresh()}>Thử lại</button>
            </div>
          ) : !snap ? (
            <div className="pa-empty"><p>Đang tải {def.title}…</p></div>
          ) : (
            <table className="pa-table">
              <thead>
                <tr>
                  <th className="pa-c-handle" aria-label="Kéo để đổi thứ tự" />
                  <th className="pa-c-check">
                    <input type="checkbox" aria-label="Chọn tất cả" checked={allChecked} onChange={() => setSelected(allChecked ? new Set() : new Set(shown.map((r) => r.id)))} />
                  </th>
                  <th>{labelOf(def, "title")}</th>
                  {def.columns.map((k) => <th key={k}>{labelOf(def, k)}</th>)}
                  <th>Trạng thái</th>
                </tr>
              </thead>
              <tbody onDragLeave={() => setDropAt(null)}>
                {shown.map((r) => {
                  const i = rows.indexOf(r);
                  const st = statusOf(def, r.p);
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
                      <td>
                        <div className="pa-c-title">
                        <span className="pa-thumb">{r.p[def.thumb] ? <img src={pictureUrl(String(r.p[def.thumb]), snap.head)} alt="" loading="lazy" /> : null}</span>
                        <span className="pa-title">{r.p.title || "Chưa đặt tên"}</span>
                        </div>
                      </td>
                      {def.columns.map((k) => <Cell key={k} def={def} k={k} p={r.p} />)}
                      <td>
                        <span className={`pa-status pa-status--${st.tone}`} title={st.detail.length ? st.detail.join(", ") : "Đủ thông tin"}>{st.text}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          {snap && !shown.length && rows.length ? <div className="pa-empty"><p>Không có {def.noun} nào khớp.</p></div> : null}
        </div>

        <div className="pa-panel-slot" aria-hidden={!panelOpen}>
          {draft ? (
            <Panel
              def={def}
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
      </div>
    </div>
  );
}
