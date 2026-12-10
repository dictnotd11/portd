"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Stage from "../Stage";
import Hero from "../sections/Hero";
import { PosterTuningProvider } from "../PosterTuning";
import { HEIGHTS } from "../sections/meta";
import { DEFAULT_TUNING, TUNING_RANGE, type PosterTuning } from "@/lib/posterTuning";

const STORE = "portd.posterTuning";

const LABELS: Record<keyof PosterTuning, string> = {
  waveAmp: "Wave amplitude",
  waveK: "Wave crests on the sheet",
  waveSpeed: "Wave speed",
  waveRamp: "Tail bias",
  bendBreath: "Bend breathing",
  bendSpeed: "Breathing speed",
  tiltAmp: "Turn away from viewer",
  tiltSpeed: "Turning speed",
  tiltRipple: "Edge-on ripple",
  spinWobble: "Spin wobble",
  settleIn: "Settle in (s)",
  scaleBack: "Size far away",
  scaleFront: "Size close up",
};

const KEYS = Object.keys(DEFAULT_TUNING) as (keyof PosterTuning)[];

export default function Lab() {
  const [tuning, setTuning] = useState<PosterTuning>(DEFAULT_TUNING);
  const [run, setRun] = useState(0);
  const [copied, setCopied] = useState(false);

  // Keep edits across reloads so a long session of nudging is not lost.
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORE);
      if (saved) setTuning({ ...DEFAULT_TUNING, ...JSON.parse(saved) });
    } catch {}
  }, []);
  useEffect(() => {
    try { localStorage.setItem(STORE, JSON.stringify(tuning)); } catch {}
  }, [tuning]);

  const dirty = useMemo(
    () => KEYS.some((k) => tuning[k] !== DEFAULT_TUNING[k]),
    [tuning],
  );

  const snippet = useMemo(
    () =>
      "// lib/posterTuning.ts\nexport const DEFAULT_TUNING: PosterTuning = {\n" +
      KEYS.map((k) => `  ${k}: ${Number(tuning[k].toFixed(3))},`).join("\n") +
      "\n};",
    [tuning],
  );

  // The board is laid out in rem and so is exactly as wide as the viewport.
  // The lab gives it a column narrower than that, so the preview alone is
  // scaled down to fit — the page itself never is.
  const board = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = board.current;
    if (!el) return;
    let lastW = -1;
    const fit = () => {
      const avail = el.clientWidth;
      if (avail === lastW || !avail) return;
      lastW = avail;
      const root = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const inner = el.firstElementChild as HTMLElement | null;
      const scale = Math.min(1, avail / (90 * root));
      el.style.setProperty("--labS", String(scale));
      el.style.height = inner ? `${inner.offsetHeight * scale}px` : "";
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    window.addEventListener("resize", fit);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", fit);
    };
  }, [run]);

  return (
    <div className="lab">
      <div className="labStage">
        <div className="labBar">
          <strong>Poster flight</strong>
          <span>Live hero. Changes apply as you drag.</span>
          <button onClick={() => setRun((r) => r + 1)}>Replay from the design frame</button>
        </div>
        <div className="labBoard" ref={board}>
        <PosterTuningProvider value={tuning}>
          <Stage key={run} width={1440} height={HEIGHTS.hero}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="grid" src="/figma/grid.svg" alt="" aria-hidden />
            <Hero top={0} />
          </Stage>
        </PosterTuningProvider>
        </div>
      </div>

      <aside className="labPanel">
        <header>
          <h1>Lab</h1>
          <p>
            Only judgement calls are here. The silhouette, the arc and the spin
            rate are measured off the Figma file and are not adjustable.
          </p>
        </header>

        <h2 className="labGroup">Poster flight</h2>
        {KEYS.map((k) => {
          const [min, max, step] = TUNING_RANGE[k];
          const changed = tuning[k] !== DEFAULT_TUNING[k];
          return (
            <label key={k} className={changed ? "row changed" : "row"}>
              <span className="name">{LABELS[k]}</span>
              <input
                type="range"
                min={min}
                max={max}
                step={step}
                value={tuning[k]}
                onChange={(e) =>
                  setTuning((t) => ({ ...t, [k]: Number(e.target.value) }))
                }
              />
              <span className="val">{Number(tuning[k].toFixed(3))}</span>
            </label>
          );
        })}

        <div className="labActions">
          <button onClick={() => setTuning(DEFAULT_TUNING)} disabled={!dirty}>
            Back to what is live
          </button>
          <button
            onClick={() => {
              navigator.clipboard?.writeText(snippet);
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            }}
          >
            {copied ? "Copied" : "Copy to apply"}
          </button>
        </div>

        <p className="labNote">
          Applying means pasting the block below over the default it names.
          Until that happens these values live only in this browser.
        </p>
        <textarea className="labOut" readOnly value={snippet} rows={17} />
      </aside>
    </div>
  );
}
