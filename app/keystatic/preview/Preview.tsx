"use client";

// The CMS's side panel: the website itself, beside the form, showing where the
// field being edited lands — outlined in pink, scrolled into view, on the
// board (desktop or phone) and the page it shows on. Typing changes the words
// in the panel as you type and a picture you choose shows there at once:
// only in this panel, until Save sends it to the site.
//
// How it knows the field: Keystatic gives its inputs no names, only labels.
// The spec (design/site.yaml, through lib/sections.ts) says which label is
// which field, and `npm run sections` refuses two fields with one label on
// one form. A field inside a list is edited in a dialog; the row clicked to
// open it says which item. How it finds the place: components mark each
// field where it shows with data-field="<entry>.<key>" (and data-item for a
// list row). A field drawn on a canvas (the flying posters) has no element of
// its own; the panel outlines the block the spec says it shows in.
//
// The page in the frame holds still (lib/cmsPreview.ts): every section rests,
// every word is in place, nothing is counted in analytics.

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ENTRIES, fieldsOf, type Field, type Place } from "../../../lib/sections";
import { listAt } from "../lists/lists";
import { PREVIEW_NAME } from "../../../lib/cmsPreview";

type Board = "desktop" | "phone";
type Focus = { entry: string; key: string; item: number | null };
type Draft = { base: string; value: string; image?: boolean };

// The desktop board is drawn to its window's width, so the smallest desktop
// window shows the same composition at the largest size the panel allows.
const BOARD_W: Record<Board, number> = { desktop: 1024, phone: 390 };
const OPEN_KEY = "portd.cmsPreview.open";
const BOARD_KEY = "portd.cmsPreview.board";
const PINK = "#e11768";

const PAGE_NAME: Record<string, string> = { "/": "Homepage", "/works": "Work", "/works/01": "Trang chi tiết", "/collect": "Collect", "/not-here": "Trang 404" };

/** The entry whose form is open. A list has its table there, with a panel of its own: no room for this one. */
const entryOfUrl = () => {
  if (listAt(location.pathname, location.search)) return null;
  const m = location.pathname.match(/\/singleton\/([^/?#]+)/);
  return m && ENTRIES[m[1]] ? m[1] : null;
};

const clean = (s: string | null | undefined) => (s ?? "").replace(/\*/g, "").replace(/\s+/g, " ").trim();
const norm = (s: string) => s.replace(/\s+/g, "");

/** The list field of an entry (each entry has at most one), and its rows' fields. */
function scopes(entry: string) {
  const all = fieldsOf(entry);
  const list = Object.keys(all).find((k) => all[k].type === "list") ?? null;
  const inList = (k: string) => !!list && k.startsWith(`${list}.`);
  const top = Object.keys(all).filter((k) => !inList(k) && all[k].type !== "option");
  const rows = Object.keys(all).filter((k) => inList(k) && all[k].type !== "option");
  return { all, list, top, rows };
}

/** The label Keystatic shows for an input, without its required star. */
function labelOf(el: Element): string {
  const own = (el as HTMLInputElement).labels?.[0];
  if (own) return clean(own.textContent);
  const ids = el.getAttribute("aria-labelledby")?.split(/\s+/) ?? [];
  for (const id of ids) {
    const t = clean(document.getElementById(id)?.textContent);
    if (t) return t;
  }
  return "";
}

export default function Preview() {
  const [entry, setEntry] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [board, setBoard] = useState<Board>("desktop");
  const [page, setPage] = useState("/");
  const [focus, setFocus] = useState<Focus | null>(null);
  const [width, setWidth] = useState(560);
  const [loaded, setLoaded] = useState(0);
  const scaleRef = useRef(1);
  const frame = useRef<HTMLIFrameElement>(null);
  const lastRow = useRef<number | null>(null);
  const drafts = useRef(new Map<string, Draft>());
  const focusRef = useRef<Focus | null>(null);
  focusRef.current = focus;

  // ── Where the admin is ─────────────────────────────────────────────────
  useEffect(() => {
    try {
      setOpen(localStorage.getItem(OPEN_KEY) !== "0" && innerWidth >= 1100);
      setBoard(localStorage.getItem(BOARD_KEY) === "phone" ? "phone" : "desktop");
    } catch {}
    const tick = () => {
      const e = entryOfUrl();
      setEntry((prev) => {
        if (prev !== e) {
          drafts.current.clear();
          setFocus(null);
        }
        return e;
      });
    };
    tick();
    // With the page, before it is painted: a panel that came or went later moved the form under the reader.
    const mo = new MutationObserver(tick);
    mo.observe(document.body, { subtree: true, childList: true });
    const size = () => setWidth(Math.round(Math.min(760, Math.max(420, innerWidth * 0.42))));
    size();
    addEventListener("resize", size);
    return () => { mo.disconnect(); removeEventListener("resize", size); };
  }, []);

  const show = open && !!entry;
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("cmsPvOpen", show);
    document.documentElement.style.setProperty("--pv-w", `${width}px`);
  }, [show, width]);

  // ── Which field is being edited ────────────────────────────────────────
  const resolve = useCallback((target: Element): Focus | null => {
    const e = entryOfUrl();
    if (!e) return null;
    const { all, list, top, rows } = scopes(e);
    const dialog = target.closest('[role="dialog"]');
    const pool = dialog && list ? rows : top;
    const item = dialog && list ? lastRow.current : null;
    const isFile = (target as HTMLInputElement).type === "file" || /choose file|remove/i.test(clean(target.textContent));
    if (isFile) {
      const pics = pool.filter((k) => all[k].type === "image");
      if (pics.length === 1) return { entry: e, key: pics[0], item };
    }
    const label = labelOf(target);
    const hit = pool.find((k) => all[k].label === label);
    if (hit) return { entry: e, key: hit, item };
    // A click on a list's row, outside the dialog: the whole row.
    const row = target.closest('[role="row"]');
    if (row && list && !dialog) {
      const i = Number(row.getAttribute("aria-rowindex")) - 1;
      return { entry: e, key: list, item: Number.isFinite(i) && i >= 0 ? i : null };
    }
    return null;
  }, []);

  useEffect(() => {
    const onDown = (ev: Event) => {
      const row = (ev.target as Element).closest?.('[role="row"]');
      if (row && !row.closest('[role="dialog"]')) {
        const i = Number(row.getAttribute("aria-rowindex")) - 1;
        lastRow.current = Number.isFinite(i) && i >= 0 ? i : null;
      }
      if ((ev.target as Element).closest?.(".cmsPv")) return;
      const f = resolve(ev.target as Element);
      if (f) setFocus(f);
    };
    const onFocus = (ev: FocusEvent) => {
      const t = ev.target as Element;
      if (!t?.closest || t.closest(".cmsPv")) return;
      const f = resolve(t);
      if (!f) return;
      setFocus(f);
      const v = (t as HTMLInputElement).value;
      const id = idOf(f);
      if (typeof v === "string" && !drafts.current.has(id)) drafts.current.set(id, { base: v, value: v });
    };
    const onInput = (ev: Event) => {
      const t = ev.target as HTMLInputElement;
      if (!t?.closest || t.closest(".cmsPv")) return;
      const f = resolve(t) ?? focusRef.current;
      if (!f) return;
      const id = idOf(f);
      if (t.type === "file") {
        const file = t.files?.[0];
        if (file && file.type.startsWith("image/")) drafts.current.set(id, { base: "", value: URL.createObjectURL(file), image: true });
      } else {
        const d = drafts.current.get(id);
        drafts.current.set(id, { base: d?.base ?? t.value, value: t.value });
      }
      setFocus({ ...f });
      apply();
    };
    document.addEventListener("pointerdown", onDown, true);
    document.addEventListener("focusin", onFocus, true);
    document.addEventListener("input", onInput, true);
    document.addEventListener("change", onInput, true);
    return () => {
      document.removeEventListener("pointerdown", onDown, true);
      document.removeEventListener("focusin", onFocus, true);
      document.removeEventListener("input", onInput, true);
      document.removeEventListener("change", onInput, true);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolve]);

  // ── What the focus means on the site ───────────────────────────────────
  const info = useMemo(() => {
    if (!entry) return null;
    const all = fieldsOf(entry);
    const f: Field | undefined = focus ? all[focus.key] : undefined;
    const places: Place[] = f ? f.where : uniq(Object.values(all).flatMap((x) => x.where));
    const pages = [...new Set(places.map((p) => p.page))];
    return { field: f, places, pages };
  }, [entry, focus]);

  // Follow the field to the page it shows on.
  useEffect(() => {
    if (info && info.pages.length && !info.pages.includes(page)) setPage(info.pages[0]);
  }, [info, page]);

  // ── Drawing on the page in the frame ───────────────────────────────────
  const doc = () => {
    try { return frame.current?.contentDocument ?? null; } catch { return null; }
  };

  const targets = useCallback((): { els: Element[]; exact: boolean } => {
    const d = doc();
    if (!d || !entry || !info) return { els: [], exact: false };
    const f = focusRef.current;
    if (f) {
      const sel = `[data-field~="${f.entry}.${f.key}"], [data-field*="${f.entry}.${f.key}."]`;
      let els = [...d.querySelectorAll(sel)].filter((el) => f.item === null || (el as HTMLElement).dataset.item === String(f.item));
      if (f.item !== null) showRow(els);
      els = els.filter(visible);
      if (els.length) return { els, exact: true };
    }
    const here = info.places.filter((p) => p.page === page);
    const blocks = here.flatMap((p) => {
      const sec = d.querySelector(`[data-section="${board === "phone" ? "m-" : ""}${p.section}"]`) ?? d.querySelector(`[data-section="${p.section}"]`);
      if (!sec) return [];
      const inside = [...sec.querySelectorAll(`[data-block="${p.block}"]`)].filter(visible);
      return inside.length ? inside : [sec];
    });
    return { els: blocks, exact: false };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entry, info, page, board]);

  const apply = useCallback(() => {
    const d = doc();
    if (!d) return;
    for (const [id, draft] of drafts.current) {
      const [key, item] = id.split("#");
      const els = [...d.querySelectorAll(`[data-field~="${key}"]`)].filter((el) => item === "" || (el as HTMLElement).dataset.item === item);
      for (const el of els as HTMLElement[]) {
        if (draft.image) {
          if (el instanceof HTMLImageElement) { el.parentElement?.querySelectorAll(":scope > source").forEach((o) => o.removeAttribute("srcset")); el.src = draft.value; }
          continue;
        }
        if (el.dataset.field?.includes(" ")) continue; // a picture with its description
        patchText(el, id, draft);
      }
    }
  }, []);

  // Scroll the field into view when it changes, then keep the outlines on it.
  useEffect(() => {
    if (!show || !loaded) return;
    const d = doc();
    const w = frame.current?.contentWindow;
    if (!d || !w) return;
    apply();
    let layer = d.getElementById("cmsPvMarks");
    if (!layer) {
      layer = d.createElement("div");
      layer.id = "cmsPvMarks";
      layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:2147483647";
      d.body.appendChild(layer);
    }
    const { els } = targets();
    const first = els.map((el) => el.getBoundingClientRect()).sort((a, b) => a.top - b.top)[0];
    if (first) {
      const y = w.scrollY + first.top - Math.max(24, (w.innerHeight - Math.min(first.height, w.innerHeight * 0.6)) / 2);
      w.scrollTo({ top: Math.max(0, y), behavior: "auto" });
    }
    let raf = 0;
    const draw = () => {
      const k = 1 / scaleRef.current; // marks keep their size on screen, whatever the frame's scale
      const { els: now, exact } = targets();
      const boxes = now.map((el) => el.getBoundingClientRect());
      const html = boxes
        .map((r, i) => {
          const pad = (exact ? 6 : 2) * k;
          const chip = i === 0 && focusRef.current && info?.field
            ? `<span style="position:absolute;left:-2px;bottom:100%;margin-bottom:${4 * k}px;background:${PINK};color:#fff;font:600 ${12 * k}px/1.2 system-ui,sans-serif;padding:${3 * k}px ${7 * k}px;border-radius:${4 * k}px;white-space:nowrap">${esc(info.field.label)}</span>`
            : "";
          return `<div style="position:absolute;left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px;border:${2 * k}px ${exact ? "solid" : "dashed"} ${PINK};border-radius:${6 * k}px;background:${exact ? "rgba(225,23,104,.08)" : "rgba(225,23,104,.04)"}">${chip}</div>`;
        })
        .join("");
      if (layer!.innerHTML !== html) layer!.innerHTML = html;
      raf = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(raf);
  }, [show, loaded, focus, targets, apply, info]);

  // ── The panel ──────────────────────────────────────────────────────────
  const setOpenSaved = (v: boolean) => {
    setOpen(v);
    try { localStorage.setItem(OPEN_KEY, v ? "1" : "0"); } catch {}
  };
  const setBoardSaved = (b: Board) => {
    setBoard(b);
    setLoaded(0);
    try { localStorage.setItem(BOARD_KEY, b); } catch {}
  };

  if (!entry) return null;
  if (!open)
    return (
      <button type="button" className="cmsPvTab" onClick={() => setOpenSaved(true)}>
        Xem trước
      </button>
    );

  const inner = width - 32;
  const scale = Math.min(1, inner / BOARD_W[board]);
  const offset = Math.max(0, Math.round((inner - BOARD_W[board] * scale) / 2));
  scaleRef.current = scale;
  // Never as tall as it is wide: a standing window has the phone board (lib/board.ts).
  const tall = Math.round((innerHeight - 190) / scale);
  const frameH = board === "desktop" ? Math.min(tall, BOARD_W.desktop - 64) : tall;
  const f = info?.field;
  const where = info?.places ?? [];
  const canvasOnly = !!f && where.length > 0 && !!focus && loaded > 0 && !targets().exact;
  const text = f && (f.type === "text" || f.type === "longText");

  return (
    <aside className="cmsPv" style={{ width }} data-no-track>
      <header className="cmsPv__head">
        <strong>Xem trước</strong>
        <div className="cmsPv__seg" role="group" aria-label="Board">
          {(["desktop", "phone"] as Board[]).map((b) => (
            <button key={b} type="button" aria-pressed={board === b} onClick={() => setBoardSaved(b)}>
              {b === "desktop" ? "Máy tính" : "Điện thoại"}
            </button>
          ))}
        </div>
        <button type="button" className="cmsPv__close" aria-label="Đóng xem trước" onClick={() => setOpenSaved(false)}>×</button>
      </header>

      <div className="cmsPv__field">
        {f ? (
          <>
            <span className="cmsPv__label">{f.label}{focus?.item !== null && focus?.item !== undefined ? ` · dòng ${focus.item + 1}` : ""}</span>
            <span>{where.length ? `hiện ở ${where.map((p) => p.name).join(", ")}` : "không nằm trên trang: tab trình duyệt, Google và link chia sẻ"}</span>
          </>
        ) : (
          <span>Bấm vào một ô bên trái để thấy nó nằm ở đâu trên website.</span>
        )}
      </div>

      {info && info.pages.length > 1 && (
        <div className="cmsPv__pages">
          {info.pages.map((p) => (
            <button key={p} type="button" aria-pressed={page === p} onClick={() => { setPage(p); setLoaded(0); }}>
              {PAGE_NAME[p] ?? p}
            </button>
          ))}
        </div>
      )}

      <div className="cmsPv__stage" style={{ height: Math.round(frameH * scale) }}>
        <iframe
          key={`${board}${page}`}
          ref={frame}
          name={PREVIEW_NAME}
          title="Xem trước website"
          src={page}
          onLoad={() => setLoaded((n) => n + 1)}
          style={{ width: BOARD_W[board], height: frameH, transform: `scale(${scale})`, ["--pv-x" as string]: `${offset}px` }}
        />
        {!loaded && <div className="cmsPv__wait">Đang mở website…</div>}
      </div>

      <p className="cmsPv__note">
        {canvasOnly
          ? "Ô này được vẽ trên poster bay: khung nét đứt là vùng nó hiện. Ảnh và chữ mới thấy trên website sau khi Save."
          : text
            ? "Chữ bạn gõ hiện ngay ở đây, chỉ trên máy bạn. Bấm Save để đưa lên website."
            : "Chỉ xem trên máy bạn. Bấm Save để đưa lên website."}
      </p>
    </aside>
  );
}

function idOf(f: Focus) {
  return `${f.entry}.${f.key}#${f.item ?? ""}`;
}

function uniq(places: Place[]) {
  const seen = new Set<string>();
  return places.filter((p) => (seen.has(p.name) ? false : (seen.add(p.name), true)));
}

function esc(s: string) {
  return s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
}

function visible(el: Element) {
  const r = el.getBoundingClientRect();
  if (r.width < 2 || r.height < 2) return false;
  const w = el.ownerDocument.defaultView!;
  if (r.right < 0 || r.left > w.innerWidth) return false;
  const cs = w.getComputedStyle(el);
  return cs.visibility !== "hidden" && cs.display !== "none" && !el.closest("[aria-hidden='true'].sr-only");
}

/**
 * Puts the words being typed into the element that shows the field — only
 * where it shows the field's words as they are (not a design that spells the
 * email its own way). Masks and line splits wrap the words in spans of their
 * own; the words go into the first text and the rest is emptied.
 */
function patchText(el: HTMLElement, id: string, draft: Draft) {
  // A button sets its word twice, one under the other (components/Roll.tsx).
  const faces = [...el.querySelectorAll<HTMLElement>(".rollFace")];
  if (faces.length) {
    for (const f of faces) patchText(f, id, draft);
    return;
  }
  if (el.dataset.cmsDraft !== id) {
    if (norm(el.textContent ?? "") !== norm(draft.base)) return;
    el.dataset.cmsDraft = id;
  }
  const d = el.ownerDocument;
  const texts: Text[] = [];
  const walk = d.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  while (walk.nextNode()) texts.push(walk.currentNode as Text);
  const plain = [...el.childNodes].every((n) => n.nodeType === 3 || (n as Element).tagName === "BR");
  const lead = texts[0]?.data.match(/^\s*/)?.[0] ?? "";
  const tail = texts[texts.length - 1]?.data.match(/\s*$/)?.[0] ?? "";
  if (plain) {
    el.replaceChildren(
      ...draft.value.split("\n").flatMap((line, k, a) => {
        const t = d.createTextNode(`${k === 0 ? lead : ""}${line}${k === a.length - 1 ? tail : ""}`);
        return k ? [d.createElement("br"), t] : [t];
      }),
    );
    return;
  }
  if (!texts.length) return;
  texts[0].data = `${lead}${draft.value.replace(/\n/g, " ")}${tail}`;
  for (const t of texts.slice(1)) t.data = "";
}

/** A row kept hidden behind the one on stage (Works › Projects): bring it forward. */
function showRow(els: Element[]) {
  for (const el of els) {
    const row = el.closest<HTMLElement>("[data-rowitem]");
    if (!row || row.ownerDocument.defaultView!.getComputedStyle(row).visibility !== "hidden") continue;
    for (const sib of row.parentElement?.children ?? []) (sib as HTMLElement).style.visibility = sib === row ? "visible" : "hidden";
    // Its pieces wait lowered behind their masks (reel() in lib/scroll.ts).
    for (const p of row.querySelectorAll<HTMLElement>("*")) if (p.style.transform) p.style.transform = "none";
  }
}
