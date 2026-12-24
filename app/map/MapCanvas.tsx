"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { liveSha, phaseOf, short, STEPS, stepOf, type Phase } from "../keystatic/notices/github";
import { applyEdits, keyOf, saveEdits, SignedOut, type Edit, type Prop } from "./save";

// ── Data shapes (design/sections.json, written from design/site.yaml, and design/map.json)

type Field = { label: string; hint?: string; item?: string };
type Block = {
  id: string;
  name: string;
  cms: string | null;
  what: string;
  fields?: Record<string, Field>;
  uses?: string[];
  phone?: string;
};
type Section = { id: string; no: string; name: string; onPage: string; desktop: string; phone: string; blocks: Block[] };
export type Sections = {
  rules: string[];
  global: { id: string; no: string; name: string; what: string; fields: Record<string, Field> };
  sections: Section[];
};
type Frame = { id: string; width: number; height: number; image: string; blocks: Record<string, number[][]>; check: Record<string, string> };
export type Shots = { taken: string; commit: string; boards: Record<string, Frame[]> };

type Board = "desktop" | "phone";
type Pick = { section: string; block?: string } | null;

// ── Canvas geometry, in design pixels ──────────────────────────────────────

const GAP_Y = 220; // between one section's frames and the next
const GAP_X = 240; // between the desktop column and the phone column
const PHONE_X = 1440 + GAP_X;

const KIND = {
  cms: "#0d99ff", // edited in the CMS
  code: "#9747ff", // fixed in code
  warn: "#f24822", // should read the CMS and does not
} as const;

const cmsTitle = (S: Sections, id: string) => {
  if (id === "site") return `${S.global.no} · ${S.global.name}`;
  const owner = S.sections.find((s) => s.id === id);
  return owner ? `${owner.no} · ${owner.name}` : id;
};

export default function MapCanvas({ sections: base, shots, stale }: { sections: Sections; shots: Shots; stale: boolean }) {
  const view = useRef<HTMLDivElement>(null);

  // ── Renames: kept here until saved, shown everywhere at once ─────────────
  const [edits, setEdits] = useState<Record<string, Edit>>({});
  const S = useMemo(() => applyEdits(base, Object.values(edits)).map, [base, edits]);
  const edit = useCallback(
    (e: Omit<Edit, "value">, value: string) =>
      setEdits((all) => {
        const k = keyOf(e);
        const next = { ...all };
        if (value === original(base, e)) delete next[k];
        else next[k] = { ...e, value };
        return next;
      }),
    [base],
  );
  const pending = Object.keys(edits).length;
  const [save, setSave] = useState<SaveState>({ kind: "idle" });
  const [cam, setCam] = useState({ x: 40, y: 80, z: 0.3 });
  const [pick, setPick] = useState<Pick>(null);
  const [hover, setHover] = useState<Pick>(null);
  const [labels, setLabels] = useState(true);
  const [boards, setBoards] = useState<Record<Board, boolean>>({ desktop: true, phone: true });
  const [rules, setRules] = useState(false);

  // Where every section's frames sit on the canvas.
  const rows = useMemo(() => {
    let y = 0;
    return S.sections.map((s) => {
      const d = shots.boards.desktop.find((f) => f.id === s.id);
      const p = shots.boards.phone.find((f) => f.id === s.id);
      const row = { section: s, y, desktop: d, phone: p, height: Math.max(d?.height ?? 0, p?.height ?? 0) };
      y += row.height + GAP_Y;
      return row;
    });
  }, [S, shots]);
  const worldW = boards.phone ? PHONE_X + 390 : 1440;
  const worldH = rows.length ? rows[rows.length - 1].y + rows[rows.length - 1].height : 0;

  const kindOf = useCallback(
    (sec: string, b: Block, board?: Board): keyof typeof KIND => {
      const frames = board ? [board] : (["desktop", "phone"] as Board[]);
      if (frames.some((k) => shots.boards[k].find((f) => f.id === sec)?.check[b.id] === "hard-coded")) return "warn";
      return b.cms ? "cms" : "code";
    },
    [shots],
  );

  // ── Camera ────────────────────────────────────────────────────────────────

  const fitTo = useCallback(
    (x: number, y: number, w: number, h: number, pad = 60) => {
      const el = view.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const z = Math.min((r.width - pad * 2) / w, (r.height - pad * 2) / h, 2);
      setCam({ z, x: (r.width - w * z) / 2 - x * z, y: (r.height - h * z) / 2 - y * z });
    },
    [],
  );
  const fitAll = useCallback(() => {
    const x0 = boards.desktop ? 0 : PHONE_X;
    const w = (boards.phone ? PHONE_X + 390 : 1440) - x0;
    // The whole page is long; start on its first two sections at a readable size.
    fitTo(x0, -40, w, Math.min(worldH, (rows[1]?.y ?? 0) + (rows[1]?.height ?? 900)) + 40);
  }, [boards, fitTo, rows, worldH]);

  useEffect(() => {
    fitAll();
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const zoomAt = (px: number, py: number, factor: number) =>
    setCam((c) => {
      const z = Math.min(4, Math.max(0.05, c.z * factor));
      const k = z / c.z;
      return { z, x: px - (px - c.x) * k, y: py - (py - c.y) * k };
    });

  // Wheel pans, pinch or ⌘/Ctrl + wheel zooms (the trackpad sends a pinch as Ctrl + wheel).
  useEffect(() => {
    const el = view.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      if (e.ctrlKey || e.metaKey) zoomAt(e.clientX - r.left, e.clientY - r.top, Math.exp(-Math.max(-50, Math.min(50, e.deltaY)) * 0.01));
      else setCam((c) => ({ ...c, x: c.x - e.deltaX, y: c.y - e.deltaY }));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // Drag to pan; two fingers to pinch.
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const moved = useRef(false);
  const onDown = (e: React.PointerEvent) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    moved.current = false;
  };
  const onMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const all = [...pointers.current.values()];
    if (all.length === 2) {
      const other = all.find((p) => p !== prev)!;
      const d0 = Math.hypot(prev.x - other.x, prev.y - other.y);
      const d1 = Math.hypot(e.clientX - other.x, e.clientY - other.y);
      const r = view.current!.getBoundingClientRect();
      if (d0 > 0) zoomAt((e.clientX + other.x) / 2 - r.left, (e.clientY + other.y) / 2 - r.top, d1 / d0);
    } else {
      const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
      // Capture only once it is a drag, so a plain click still reaches the outline under it.
      if (!moved.current && Math.abs(dx) + Math.abs(dy) > 2) {
        moved.current = true;
        view.current?.setPointerCapture(e.pointerId);
      }
      if (!moved.current) return;
      setCam((c) => ({ ...c, x: c.x + dx, y: c.y + dy }));
    }
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };
  const onUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
  };

  useEffect(() => {
    if (!pending) return;
    const stop = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", stop);
    return () => window.removeEventListener("beforeunload", stop);
  }, [pending]);

  // Keys as in Figma: Shift+1 fits, + and − zoom, Esc clears.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      const r = view.current?.getBoundingClientRect();
      if (e.shiftKey && e.code === "Digit1") fitAll();
      else if (r && (e.key === "+" || e.key === "=")) zoomAt(r.width / 2, r.height / 2, 1.25);
      else if (r && e.key === "-") zoomAt(r.width / 2, r.height / 2, 0.8);
      else if (e.key === "Escape") setPick(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [fitAll]);

  const focus = (p: Pick) => {
    setPick(p);
    if (!p) return;
    const row = rows.find((r) => r.section.id === p.section);
    if (!row) return;
    if (!p.block) {
      const x0 = boards.desktop ? 0 : PHONE_X;
      return fitTo(x0, row.y - 60, worldW - x0, row.height + 80);
    }
    // Frame every outline of the block on the boards in view.
    const boxes: number[][] = [];
    (["desktop", "phone"] as Board[]).forEach((k) => {
      const f = row[k];
      if (!boards[k] || !f) return;
      (f.blocks[p.block!] ?? []).forEach(([x, y, w, h]) => boxes.push([x + (k === "phone" ? PHONE_X : 0), y + row.y, w, h]));
    });
    if (!boxes.length) return;
    const x0 = Math.min(...boxes.map((b) => b[0])), y0 = Math.min(...boxes.map((b) => b[1]));
    const x1 = Math.max(...boxes.map((b) => b[0] + b[2])), y1 = Math.max(...boxes.map((b) => b[1] + b[3]));
    fitTo(x0, y0, x1 - x0, y1 - y0, 140);
  };

  const same = (a: Pick, b: Pick) => !!a && !!b && a.section === b.section && a.block === b.block;

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="map" style={{ ["--z" as string]: cam.z }}>
      <header className="bar">
        <strong>Section map</strong>
        <span className="muted">
          Ảnh chụp {new Date(shots.taken).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short" })} · commit {shots.commit}
        </span>
        {stale && <span className="stale">Bản đồ vừa đổi sau lần chụp, khung có thể lệch: nhắn Claude chụp lại.</span>}
        <span className="grow" />
        <SaveBar pending={pending} save={save} setSave={setSave} edits={edits} setEdits={setEdits} />
        <div className="seg">
          {(["desktop", "phone"] as Board[]).map((k) => (
            <button key={k} className={boards[k] ? "on" : ""} onClick={() => setBoards((b) => ({ ...b, [k]: !b[k] || !b[k === "desktop" ? "phone" : "desktop"] }))}>
              {k === "desktop" ? "Desktop" : "Phone"}
            </button>
          ))}
        </div>
        <button className={labels ? "on" : ""} onClick={() => setLabels((v) => !v)}>Nhãn</button>
        <button onClick={() => setRules((v) => !v)} className={rules ? "on" : ""}>Quy tắc</button>
        <button onClick={fitAll} title="Shift + 1">Vừa màn hình</button>
        <span className="zoom">{Math.round(cam.z * 100)}%</span>
      </header>

      <aside className="layers">
        <p className="head">Layers</p>
        <div role="button" tabIndex={0} className={`layer sec ${pick?.section === "site" ? "sel" : ""}`} onClick={() => setPick({ section: "site" })}>
          <span className="no">{S.global.no}</span>{" "}
          <InlineName value={S.global.name} onChange={(v) => edit({ scope: "site", prop: "name" }, v)} />
        </div>
        {S.sections.map((s) => (
          <div key={s.id}>
            <div role="button" tabIndex={0} className={`layer sec ${same(pick, { section: s.id }) ? "sel" : ""}`} onClick={() => focus({ section: s.id })}>
              <span className="no">{s.no}</span>{" "}
              <InlineName value={s.name} onChange={(v) => edit({ scope: s.id, prop: "name" }, v)} />
            </div>
            {s.blocks.map((b) => {
              const p = { section: s.id, block: b.id };
              return (
                <div
                  role="button"
                  tabIndex={0}
                  key={b.id}
                  className={`layer blk ${same(pick, p) ? "sel" : ""} ${same(hover, p) ? "hov" : ""}`}
                  onClick={() => focus(p)}
                  onMouseEnter={() => setHover(p)}
                  onMouseLeave={() => setHover(null)}
                >
                  <i style={{ background: KIND[kindOf(s.id, b)] }} />{" "}
                  <InlineName value={b.name} onChange={(v) => edit({ scope: s.id, block: b.id, prop: "name" }, v)} />
                </div>
              );
            })}
          </div>
        ))}
        <div className="legend">
          <span><i style={{ background: KIND.cms }} /> Sửa trong CMS</span>
          <span><i style={{ background: KIND.code }} /> Cố định trong code</span>
          <span><i style={{ background: KIND.warn }} /> Viết cứng, chưa đọc CMS</span>
        </div>
      </aside>

      <div
        ref={view}
        className="view"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        onClick={(e) => {
          if (!moved.current && e.target === e.currentTarget) setPick(null);
        }}
      >
        <div className="world" style={{ transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.z})` }}>
          {rows.map((row) => (
            <div key={row.section.id}>
              {(["desktop", "phone"] as Board[]).map((k) => {
                const f = row[k];
                if (!f || !boards[k]) return null;
                const left = k === "phone" ? PHONE_X : 0;
                const secPick = { section: row.section.id };
                return (
                  <div key={k} className={`frame ${same(pick, secPick) ? "sel" : ""}`} style={{ left, top: row.y, width: f.width, height: f.height }}>
                    <button className="ftitle" onClick={() => focus(secPick)}>
                      {row.section.no} · {row.section.name} <span>{k === "desktop" ? "Desktop 1440" : "Phone 390"}</span>
                    </button>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={f.image} alt="" draggable={false} />
                    {row.section.blocks.map((b) => {
                      const boxes = f.blocks[b.id] ?? [];
                      const p = { section: row.section.id, block: b.id };
                      const on = same(pick, p) || same(hover, p);
                      const color = KIND[kindOf(row.section.id, b, k)];
                      return boxes.map(([x, y, w, h], i) => (
                        <div
                          key={`${b.id}-${i}`}
                          className={`box ${on ? "on" : ""} ${pick && !on ? "dim" : ""}`}
                          // Smaller outlines sit above larger ones, so a block inside the posters' area can still be picked.
                          style={{ left: x, top: y, width: w, height: h, zIndex: 2_000_000 - Math.round(w * h), ["--c" as string]: color }}
                          onMouseEnter={() => setHover(p)}
                          onMouseLeave={() => setHover(null)}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (!moved.current) setPick(p);
                          }}
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            setPick(p);
                            // Double-click, as in Figma, goes straight to renaming.
                            requestAnimationFrame(() => document.querySelector<HTMLInputElement>(".inspect .rename")?.select());
                          }}
                        >
                          {labels && i === 0 && (
                            // An outline at the frame's top edge carries its tag inside, off the frame title.
                            <span className={`tag ${y < 4 ? "inside" : ""}`}>
                              {row.section.name} › {b.name}
                            </span>
                          )}
                        </div>
                      ));
                    })}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <aside className={`inspect ${pick ? "open" : ""}`}>
        {pick ? <Inspector S={S} shots={shots} pick={pick} kindOf={kindOf} edit={edit} onClose={() => setPick(null)} /> : <Help />}
      </aside>

      {rules && (
        <div className="rules" onClick={() => setRules(false)}>
          <div onClick={(e) => e.stopPropagation()}>
            <p className="head">Quy tắc đặt tên</p>
            <ol>{S.rules.map((r) => <li key={r}>{r}</li>)}</ol>
            <p className="muted">Gọi một chỗ trên trang bằng Section › Block, ví dụ Hero › Posters. Tên ở đây là tên trong CMS, trong code và trong analytics.</p>
          </div>
        </div>
      )}
    </div>
  );
}

function Help() {
  return (
    <div className="help">
      <p className="head">Inspect</p>
      <p>Bấm một khung trên canvas hoặc một dòng trong Layers để xem tên của nó, ô nào trong CMS sửa được nó và nó có đang đọc CMS không.</p>
      <ul>
        <li>Kéo để di chuyển, cuộn hai ngón để lướt</li>
        <li>Chụm hai ngón hoặc ⌘ + cuộn để zoom</li>
        <li>Shift + 1: vừa màn hình · Esc: bỏ chọn</li>
        <li>Double-click tên trong Layers hoặc nhãn trên canvas để đổi tên</li>
      </ul>
      <p>Mọi chữ trong Inspect đều sửa được: tên, mô tả, label và hướng dẫn của ô CMS. Bấm Lưu ở thanh trên, khoảng 1 phút sau CMS và website dùng tên mới.</p>
    </div>
  );
}

function Inspector({
  S,
  shots,
  pick,
  kindOf,
  edit,
  onClose,
}: {
  S: Sections;
  shots: Shots;
  pick: NonNullable<Pick>;
  kindOf: (sec: string, b: Block, board?: Board) => keyof typeof KIND;
  edit: (e: Omit<Edit, "value">, value: string) => void;
  onClose: () => void;
}) {
  if (pick.section === "site") {
    return (
      <div>
        <Close onClose={onClose} />
        <p className="eyebrow">CMS · dùng chung</p>
        <h2>{S.global.no} · <Text className="rename" value={S.global.name} onChange={(v) => edit({ scope: "site", prop: "name" }, v)} rule="name" /></h2>
        <Text multiline value={S.global.what} onChange={(v) => edit({ scope: "site", prop: "what" }, v)} />
        <FieldList fields={S.global.fields} scope="site" edit={edit} />
        <a className="openCms" href="/keystatic/singleton/site" target="_blank" rel="noreferrer">Mở {S.global.no} · {S.global.name} trong CMS ↗</a>
      </div>
    );
  }
  const s = S.sections.find((x) => x.id === pick.section)!;
  if (!pick.block) {
    const entries = [...new Set(s.blocks.map((b) => b.cms).filter(Boolean) as string[])];
    return (
      <div>
        <Close onClose={onClose} />
        <p className="eyebrow">Section</p>
        <h2>{s.no} · <Text className="rename" value={s.name} onChange={(v) => edit({ scope: s.id, prop: "name" }, v)} rule="name" /></h2>
        <p className="muted">Trên trang:</p>
        <Text value={s.onPage} onChange={(v) => edit({ scope: s.id, prop: "onPage" }, v)} />
        <dl>
          <dt>id</dt><dd><code>{s.id}</code> · phone <code>{s.id === "hero" ? "hero" : `m-${s.id}`}</code></dd>
          <dt>Desktop</dt><dd><code>{s.desktop}</code></dd>
          <dt>Phone</dt><dd><code>{s.phone}</code></dd>
          <dt>Sửa ở CMS</dt><dd>{entries.map((e) => cmsTitle(S, e)).join(", ") || "Không có"}</dd>
        </dl>
        <p className="sub">Blocks</p>
        <ul className="blocks">
          {s.blocks.map((b) => (
            <li key={b.id}><i style={{ background: KIND[kindOf(s.id, b)] }} /> <b>{b.name}</b> <span className="muted">{b.what}</span></li>
          ))}
        </ul>
      </div>
    );
  }
  const b = s.blocks.find((x) => x.id === pick.block)!;
  const shared = (b.uses ?? []).map((k) => [k, S.global.fields[k]] as const).filter(([, f]) => f);
  const status = (k: Board) => {
    const st = shots.boards[k].find((f) => f.id === s.id)?.check[b.id];
    const found = !!shots.boards[k].find((f) => f.id === s.id)?.blocks[b.id]?.length;
    if (!found) return <span className="warn">Không thấy trên board</span>;
    if (st === "ok") return <span className="ok">Đang đọc CMS</span>;
    if (st === "hard-coded") return <span className="warn">Viết cứng trong code, sửa CMS không đổi được</span>;
    return <span className="muted">{b.cms ? "Có trên board" : "Cố định trong code"}</span>;
  };
  return (
    <div>
      <Close onClose={onClose} />
      <p className="eyebrow" style={{ color: KIND[kindOf(s.id, b)] }}>
        {b.cms ? "Block · sửa trong CMS" : "Block · hình vẽ của thiết kế"}
      </p>
      <h2>{s.name} › <Text className="rename" value={b.name} onChange={(v) => edit({ scope: s.id, block: b.id, prop: "name" }, v)} rule="name" /></h2>
      <Text multiline value={b.what} onChange={(v) => edit({ scope: s.id, block: b.id, prop: "what" }, v)} />
      <dl>
        <dt>Desktop</dt><dd>{status("desktop")}</dd>
        <dt>Phone</dt><dd>{status("phone")}</dd>
        <dt>Ghi chú phone</dt>
        <dd><Text multiline placeholder="Không có" value={b.phone ?? ""} onChange={(v) => edit({ scope: s.id, block: b.id, prop: "phone" }, v)} /></dd>
        <dt>Trong code</dt><dd><code>data-block=&quot;{b.id}&quot;</code>{b.id === "headline" ? " (tự nhận theo cỡ chữ display)" : ""}</dd>
      </dl>
      {b.fields && (
        <>
          <p className="sub">Ô trong CMS · {cmsTitle(S, b.cms!)}</p>
          <FieldList fields={b.fields} scope={s.id} block={b.id} edit={edit} />
        </>
      )}
      {shared.length > 0 && (
        <>
          <p className="sub">Ô trong CMS · {S.global.no} · {S.global.name}</p>
          <FieldList fields={Object.fromEntries(shared)} scope="site" edit={edit} />
        </>
      )}
      {b.cms ? (
        <a className="openCms" href={`/keystatic/singleton/${b.cms}`} target="_blank" rel="noreferrer">Mở {cmsTitle(S, b.cms)} trong CMS ↗</a>
      ) : (
        <p className="muted">Chữ trên trang của block này được đặt tay theo khung Figma nên nằm trong code, không có ô CMS. Tên và mô tả của block thì sửa ngay ở trên.</p>
      )}
    </div>
  );
}

function FieldList({
  fields,
  scope,
  block,
  edit,
}: {
  fields: Record<string, Field>;
  scope: string;
  block?: string;
  edit: (e: Omit<Edit, "value">, value: string) => void;
}) {
  const rows = Object.entries(fields);
  const at = (field: string, prop: Prop) => ({ scope, block, field, prop });
  return (
    <ul className="fields">
      {rows.map(([k, f]) => (
        <li key={k} className={k.includes(".") ? "nested" : ""}>
          <div>
            <Text className="flabel" value={f.label} onChange={(v) => edit(at(k, "label"), v)} rule="label" />
            <code>{k}</code>
          </div>
          {/\.(lime|cream)$/.test(k) ? null : (
            <Text multiline className="fhint" placeholder="Thêm hướng dẫn" value={f.hint ?? ""} onChange={(v) => edit(at(k, "hint"), v)} />
          )}
          {f.item !== undefined && (
            <p className="muted">
              Tên một dòng: <Text value={f.item} onChange={(v) => edit(at(k, "item"), v)} rule="label" />
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

// ── Editing ──────────────────────────────────────────────────────────────

/** The value a prop has before any edit, to tell a change from an undo. */
function original(S: Sections, e: Omit<Edit, "value">): string {
  const owner = e.scope === "site" ? (S.global as unknown as Record<string, unknown>) : (S.sections.find((x) => x.id === e.scope) as unknown as Record<string, unknown>);
  let t = owner as Record<string, unknown> | undefined;
  if (t && e.block) t = (t.blocks as Record<string, unknown>[]).find((b) => b.id === e.block);
  if (t && e.field) t = (t.fields as Record<string, Record<string, unknown>>)[e.field];
  return String(t?.[e.prop] ?? "");
}

/** The naming rules, as soft warnings under a field. */
function ruleNote(rule: "name" | "label" | undefined, v: string): string | null {
  const words = v.trim().split(/\s+/).filter(Boolean).length;
  if (!v.trim()) return "Không được để trống";
  if (rule === "name" && words > 2) return "Quy tắc: tên section, block nên 1 từ";
  if (rule === "label" && words > 3) return "Quy tắc: label tối đa 3 chữ";
  return null;
}

/** Text that reads as text and edits in place, like a layer name in Figma. */
function Text({
  value,
  onChange,
  multiline,
  className = "",
  placeholder,
  rule,
}: {
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
  className?: string;
  placeholder?: string;
  rule?: "name" | "label";
}) {
  const note = rule ? ruleNote(rule, value) : null;
  const common = {
    className: `edit ${className} ${note ? "flag" : ""}`,
    value,
    placeholder,
    spellCheck: false,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === "Enter" && !multiline) (e.target as HTMLElement).blur();
      e.stopPropagation();
    },
  };
  return (
    <span className={`editWrap ${multiline ? "wide" : ""}`} title={note ?? undefined}>
      {multiline ? (
        <textarea {...common} rows={Math.max(1, Math.ceil(value.length / 34))} />
      ) : (
        <input {...common} size={Math.max(4, value.length + 3)} />
      )}
      {note && <span className="note">{note}</span>}
    </span>
  );
}

/** A layer name: double-click to rename, Enter or click away to keep, Esc to drop. */
function InlineName({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [on, setOn] = useState(false);
  const [draft, setDraft] = useState(value);
  if (!on)
    return (
      <span
        onDoubleClick={(e) => {
          e.stopPropagation();
          setDraft(value);
          setOn(true);
        }}
      >
        {value}
      </span>
    );
  return (
    <input
      className="inline"
      autoFocus
      value={draft}
      onFocus={(e) => e.target.select()}
      onClick={(e) => e.stopPropagation()}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (draft.trim()) onChange(draft.trim());
        setOn(false);
      }}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter") (e.target as HTMLInputElement).blur();
        if (e.key === "Escape") setOn(false);
      }}
    />
  );
}

// ── Saving ───────────────────────────────────────────────────────────────

type SaveState =
  | { kind: "idle" }
  | { kind: "saving" }
  | { kind: "deploying"; sha: string; phase: Phase; since: number }
  | { kind: "live"; sha: string }
  | { kind: "signedOut" }
  | { kind: "error"; message: string };

function SaveBar({
  pending,
  save,
  setSave,
  edits,
  setEdits,
}: {
  pending: number;
  save: SaveState;
  setSave: (s: SaveState) => void;
  edits: Record<string, Edit>;
  setEdits: (e: Record<string, Edit>) => void;
}) {
  // Follow the commit to the website, as the CMS does.
  useEffect(() => {
    if (save.kind !== "deploying") return;
    let stop = false;
    const tick = async () => {
      try {
        const live = await liveSha();
        if (!live) return;
        const { phase } = await phaseOf(save.sha, live);
        if (stop) return;
        if (phase === "live") setSave({ kind: "live", sha: save.sha });
        else if (phase !== save.phase) setSave({ ...save, phase });
      } catch {}
    };
    const id = setInterval(tick, 4000);
    void tick();
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, [save, setSave]);

  const blocked = Object.values(edits).some((e) => (e.prop === "name" || e.prop === "label") && !e.value.trim());

  const doSave = async () => {
    setSave({ kind: "saving" });
    const list = Object.values(edits);
    const first = list[0];
    const headline = list.length === 1 ? `Map: rename ${first.scope}${first.block ? ` › ${first.block}` : ""}${first.field ? ` › ${first.field}` : ""} ${first.prop}` : `Map: ${list.length} renames`;
    try {
      const sha = await saveEdits(list, headline);
      setEdits({});
      setSave({ kind: "deploying", sha, phase: "queued", since: Date.now() });
    } catch (err) {
      if (err instanceof SignedOut) setSave({ kind: "signedOut" });
      else setSave({ kind: "error", message: String((err as Error).message ?? err) });
    }
  };

  if (save.kind === "saving") return <span className="saveMsg">Đang lưu lên GitHub…</span>;
  if (save.kind === "deploying") {
    const at = stepOf(save.phase);
    if (save.phase === "failed" || save.phase === "canceled")
      return <span className="saveMsg bad">Build lỗi ở commit {short(save.sha)}. Website vẫn chạy bản cũ.</span>;
    return <span className="saveMsg">Đã lưu {short(save.sha)} · Bước {Math.min(at + 1, STEPS.length)}/{STEPS.length}: {STEPS[Math.min(at, STEPS.length - 1)]}…</span>;
  }
  if (save.kind === "live" && !pending) return <span className="saveMsg good">Đã lên website ✓ · tải lại trang để thấy bản mới</span>;
  if (save.kind === "signedOut")
    return (
      <span className="saveMsg bad">
        Chưa đăng nhập GitHub. <a href="/keystatic" target="_blank" rel="noreferrer">Đăng nhập ở CMS</a> rồi bấm Lưu lại.
        <button onClick={doSave}>Lưu</button>
      </span>
    );
  if (!pending) return save.kind === "error" ? <span className="saveMsg bad">{save.message}</span> : null;
  return (
    <span className="saveMsg">
      {save.kind === "error" && <span className="bad">{save.message} · </span>}
      {pending} thay đổi chưa lưu
      <button onClick={() => setEdits({})}>Huỷ</button>
      <button className="primary" disabled={blocked} onClick={doSave}>Lưu</button>
    </span>
  );
}

function Close({ onClose }: { onClose: () => void }) {
  return <button className="close" onClick={onClose} aria-label="Đóng">×</button>;
}
