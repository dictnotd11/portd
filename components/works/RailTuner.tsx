"use client";

import { useEffect, useMemo, useState } from "react";
import { KNOBS, type Knob, type RailTuning, railDefaults, setRailTuning } from "@/lib/railTuning";
import { SignedOut, saveTokens } from "@/lib/tokenSave";
import { isOwner } from "@/lib/owner";

const DRAFT = "portd.railTuning.v2";

const clone = (t: RailTuning): RailTuning => ({ ...t });
const differs = (a: number, b: number) => Math.abs(a - b) > 1e-9;

/**
 * The owner's panel for the Works rail.
 *
 * Shown only to the owner: GitHub must say the account signed in to the CMS
 * in this browser can push to the repo (lib/owner.ts). Visitors never see it. Every slider moves the posters as it is dragged. Nothing leaves
 * the browser until Lưu: that commits the changed numbers to
 * design/tokens.json on main, and the site rebuilds with them (about a
 * minute; the deploy status in the corner follows it). Until then a draft is
 * kept in this browser so a reload does not lose it.
 */
export default function RailTuner({ groups: only }: { groups?: Knob["group"][] } = {}) {
  // The home page shows only ExtraPoster's knobs; /works the rest.
  const knobs = useMemo(() => KNOBS.filter((k) => (only ? only.includes(k.group) : k.group !== "ExtraPoster")), [only]);
  const live = useMemo(railDefaults, []);
  const [allowed, setAllowed] = useState(false);
  const [open, setOpen] = useState(false);
  const [t, setT] = useState<RailTuning>(() => clone(live));
  const [state, setState] = useState<{ kind: "idle" | "saving" | "saved" | "error"; text?: string }>({ kind: "idle" });

  useEffect(() => {
    // Only the owner: GitHub says the signed-in account can push (lib/owner.ts).
    let on = true;
    isOwner().then((ok) => {
    if (!on || !ok) return;
    setAllowed(true);
    try {
      const raw = localStorage.getItem(DRAFT);
      if (raw) {
        const d = JSON.parse(raw) as RailTuning;
        // Only keys the panel still has: a draft from an older panel is ignored where it no longer fits.
        const next = clone(live);
        for (const k of KNOBS) if (typeof (d as Record<string, unknown>)[k.key] === "number") next[k.key] = (d as Record<string, number>)[k.key];
        setT(next);
        setRailTuning(next);
      }
    } catch {}
    });
    return () => { on = false; };
  }, [live]);

  const change = (k: Knob, v: number) => {
    const next = clone(t);
    next[k.key] = v;
    setT(next);
    setRailTuning(next);
    setState({ kind: "idle" });
    try { localStorage.setItem(DRAFT, JSON.stringify(next)); } catch {}
  };

  const changed = knobs.filter((k) => differs(t[k.key], live[k.key]));

  const reset = () => {
    const next = clone(live);
    setT(next);
    setRailTuning(next);
    setState({ kind: "idle" });
    try { localStorage.removeItem(DRAFT); } catch {}
  };

  const save = async () => {
    if (!changed.length) return;
    setState({ kind: "saving" });
    try {
      const sha = await saveTokens(
        changed.map((k) => ({ path: k.path, value: t[k.key], ms: k.ms })),
        `${only ? "ExtraPoster" : "Works rail"}: ${changed.map((k) => k.key).join(", ")} tuned in the owner panel`,
      );
      try { localStorage.removeItem(DRAFT); } catch {}
      setState({ kind: "saved", text: `Đã lưu (${sha.slice(0, 7)}). Website đang build lại, khoảng 1 phút nữa bản mới sẽ chạy.` });
    } catch (err) {
      setState({
        kind: "error",
        text: err instanceof SignedOut
          ? "Chưa đăng nhập GitHub. Mở /keystatic, đăng nhập, rồi bấm Lưu lại."
          : `Chưa lưu được: ${String((err as Error)?.message ?? err)}`,
      });
    }
  };

  if (!allowed) return null;

  const groups = [...new Set(knobs.map((k) => k.group))];
  return (
    <div className="railTuner" data-no-track data-cursor="off">
      <button className="railTunerToggle" onClick={() => setOpen((o) => !o)}>
        {open ? "Đóng" : "Chỉnh poster"}{changed.length ? ` · ${changed.length}` : ""}
      </button>
      {open && (
        <div className="railTunerPanel">
          <p className="railTunerNote">Kéo là poster đổi ngay. Chỉ áp dụng cho trang này cho tới khi bấm Lưu.</p>
          {groups.map((g) => (
            <section key={g}>
              <h3>{g}</h3>
              {knobs.filter((k) => k.group === g).map((k) => {
                const v = t[k.key];
                const moved = differs(v, live[k.key]);
                return (
                  <label key={k.key} className={moved ? "moved" : undefined} title={k.hint}>
                    <span className="railTunerName">{k.label}</span>
                    <span className="railTunerVal">{Number(v.toFixed(3))}</span>
                    <input type="range" min={k.min} max={k.max} step={k.step} value={v} onChange={(e) => change(k, Number(e.target.value))} />
                    <span className="railTunerHint">{k.hint}</span>
                  </label>
                );
              })}
            </section>
          ))}
          <div className="railTunerActions">
            <button onClick={reset} disabled={!changed.length || state.kind === "saving"}>Về bản đang chạy</button>
            <button onClick={save} disabled={!changed.length || state.kind === "saving"} className="primary">
              {state.kind === "saving" ? "Đang lưu…" : `Lưu lên site${changed.length ? ` (${changed.length})` : ""}`}
            </button>
          </div>
          {state.text && <p className={`railTunerState ${state.kind}`}>{state.text}</p>}
        </div>
      )}
    </div>
  );
}
