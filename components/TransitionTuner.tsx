"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  DRAFT_KEY, EASES, KNOBS, PREVIEW_EVENT, type Knob, type PreviewDetail, type TransitionTuning,
  readDraft, setTransitionTuning, transitionDefaults,
} from "@/lib/transitionTuning";
import { SignedOut, saveTokens, type TokenChange } from "@/lib/tokenSave";
import { isOwner } from "@/lib/owner";

const clone = (t: TransitionTuning): TransitionTuning => ({ ...t });
const same = (a: number | string, b: number | string) =>
  typeof a === "number" && typeof b === "number" ? Math.abs(a - b) < 1e-9 : a === b;

/** How the panel prints a value. */
function shown(k: Knob, v: number | string): string {
  if (k.kind === "ease") return String(v);
  const n = v as number;
  if (k.unit === "s") return `${Number(n.toFixed(3))} s`;
  if (k.unit === "%") return `${Math.round(n * 100)}%`;
  if (k.unit === "px") return `${Number(n.toFixed(1))} px`;
  return String(Number(n.toFixed(3)));
}

/** The page's own name, as its current tab says it, for Chạy thử. */
function hereName(): string {
  const tab = Array.from(document.querySelectorAll<HTMLElement>(".tabLink[aria-current], .tabLink.current"))
    .find((el) => el.offsetParent !== null);
  const words = (tab?.textContent ?? "").replace(/\s+/g, " ").trim();
  if (words) return words.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase());
  return location.pathname.startsWith("/works") ? "Works" : "Home";
}

/**
 * The owner's panel for the page transition.
 *
 * Shown only to the owner: GitHub must say the account signed in to the CMS
 * in this browser can push to the repo (lib/owner.ts). Visitors never see it. A change takes effect on the next run: Chạy thử plays the whole
 * transition here without leaving the page, and a press on any button that
 * goes to another page plays it for real (the draft is kept in this browser,
 * so the page it lands on uses it too). Nothing leaves the browser until Lưu:
 * that commits the changed values to design/tokens.json on main, and the
 * site rebuilds with them (about a minute; the deploy status follows it).
 */
export default function TransitionTuner() {
  const live = useMemo(transitionDefaults, []);
  const [allowed, setAllowed] = useState(false);
  const [open, setOpen] = useState(false);
  const [t, setT] = useState<TransitionTuning>(() => clone(live));
  const [state, setState] = useState<{ kind: "idle" | "saving" | "saved" | "error"; text?: string }>({ kind: "idle" });
  const runRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // Only the owner: GitHub says the signed-in account can push (lib/owner.ts).
    let live = true;
    isOwner().then((ok) => {
      if (!live || !ok) return;
      setAllowed(true);
      try { setOpen(sessionStorage.getItem("portd.transitionTuner.open") === "1"); } catch {}
      const d = readDraft();
      setT(d);
      setTransitionTuning(d);
    });
    return () => { live = false; };
  }, []);

  const keep = (next: TransitionTuning) => {
    setT(next);
    setTransitionTuning(next);
    setState({ kind: "idle" });
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(next)); } catch {}
  };

  const change = (k: Knob, v: number | string) => keep({ ...t, [k.key]: v } as TransitionTuning);

  const toggle = () => {
    setOpen((o) => {
      try { sessionStorage.setItem("portd.transitionTuner.open", o ? "0" : "1"); } catch {}
      return !o;
    });
  };

  const changed = KNOBS.filter((k) => !same(t[k.key], live[k.key]));

  const reset = () => {
    const next = clone(live);
    setT(next);
    setTransitionTuning(next);
    setState({ kind: "idle" });
    try { localStorage.removeItem(DRAFT_KEY); } catch {}
  };

  /** Plays it with this page's name, or as into the first project linked here (word by word). */
  const run = (project = false) => {
    const link = project ? document.querySelector<HTMLElement>("a[data-page-tail]") : null;
    const said = link ? { name: link.dataset.pageName ?? "", tail: link.dataset.pageTail } : { name: hereName() };
    const b = runRef.current?.getBoundingClientRect();
    const detail: PreviewDetail = b
      ? { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width + 20, h: b.height + 14, ...said }
      : { x: innerWidth / 2, y: innerHeight / 2, w: 60, h: 60, ...said };
    window.dispatchEvent(new CustomEvent(PREVIEW_EVENT, { detail }));
  };

  const save = async () => {
    if (!changed.length) return;
    setState({ kind: "saving" });
    try {
      const edits: TokenChange[] = changed.map((k) =>
        k.kind === "ease"
          ? { path: k.path, ease: t[k.key] as string, bezier: EASES[t[k.key] as string] }
          : { path: k.path, value: t[k.key] as number, ms: k.unit === "s" },
      );
      const sha = await saveTokens(
        edits,
        `Page transition: ${changed.map((k) => k.key).join(", ")} tuned on the site`,
        "Tuned in the page transition panel.",
      );
      try { localStorage.removeItem(DRAFT_KEY); } catch {}
      setState({ kind: "saved", text: `Đã lưu (${sha.slice(0, 7)}). Website đang build lại, khoảng 1 phút nữa bản mới sẽ chạy cho mọi người.` });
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

  const groups = [...new Set(KNOBS.map((k) => k.group))];
  return (
    <div className="transitionTuner" data-no-track data-cursor="off">
      <div className="transitionTunerBar">
        <button ref={runRef} className="transitionTunerRun" onClick={() => run()}>Chạy thử</button>
        <button className="transitionTunerRun" onClick={() => run(true)}>Chạy thử vào project</button>
        <button className="railTunerToggle" onClick={toggle}>
          {open ? "Đóng" : "Chỉnh chuyển trang"}{changed.length ? ` · ${changed.length}` : ""}
        </button>
      </div>
      {open && (
        <div className="railTunerPanel">
          <p className="railTunerNote">
            Đổi xong bấm Chạy thử để xem ngay tại trang này, hoặc bấm một nút chuyển trang để xem thật.
            Bản nháp chỉ chạy trong trình duyệt này cho tới khi bấm Lưu.
          </p>
          {groups.map((g) => (
            <section key={g}>
              <h3>{g}</h3>
              {KNOBS.filter((k) => k.group === g).map((k) => {
                const v = t[k.key];
                const moved = !same(v, live[k.key]);
                return (
                  <label key={k.key} className={moved ? "moved" : undefined} title={k.hint}>
                    <span className="railTunerName">{k.label}</span>
                    <span className="railTunerVal">{shown(k, v)}</span>
                    {k.kind === "ease" ? (
                      <select value={v as string} onChange={(e) => change(k, e.target.value)}>
                        {k.choices.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    ) : (
                      <input type="range" min={k.min} max={k.max} step={k.step} value={v as number} onChange={(e) => change(k, Number(e.target.value))} />
                    )}
                    <span className="railTunerHint">
                      {k.hint}{moved ? ` Đang chạy: ${shown(k, live[k.key])}.` : ""}
                    </span>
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
