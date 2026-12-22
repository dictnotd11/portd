"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import { numberOf, works, type Work } from "@/lib/content";
import { prefersReducedMotion } from "@/lib/motion";
import { intro } from "@/lib/reveal";
import { scrubLeave, type LeavePiece } from "@/lib/scrubLeave";
import { fontsReady } from "@/lib/fonts";
import { tokens } from "@/lib/tokens";
import { useStrip } from "@/lib/useStrip";
import { r } from "@/lib/px";

/** The board as drawn (Figma Port 2028 › Section 2 › 63:150): one panel. */
const W = 1440;
const H = 800;

/**
 * How far each piece of a panel sits from its place as the panel crosses the
 * window, design px at the window's edge (lib/useStrip.ts): the date furthest
 * back, the crumb and skills a little back, the picture nearer than the page,
 * the picture itself panning inside its frame.
 */
export const DEPTH = {
  desk: { date: -240, crumb: -60, picture: 90, pan: 7 },
  phone: { date: -110, crumb: -24, picture: 40, pan: 6 },
} as const;

/** A panel's type comes up as its left edge passes this far across the window. */
export const ENTER_AT = 0.8;

/** "12 . 2025": the month in purple, the rest faint; no month, the year alone. */
export function dateOf(w: Work): { lead: string; rest: string } {
  return w.month ? { lead: w.month, rest: `. ${w.year}` } : { lead: w.year, rest: "" };
}

/**
 * The house entrance for a page of panels: the headline on arrival, and each
 * panel's type armed behind its masks at once and played the first time the
 * panel comes in (`onEnter`, called by the strip).
 *
 * And the way out of the first screen (owner, 2026-12-22): the pieces marked
 * `data-leave` (Archived, the first project's DICT / SKILL ACQUIRED and its
 * skills) go up behind their masks as the reader starts to scroll, scrubbed
 * over the first `leave` design px of the strip (lib/scrubLeave.ts), and come
 * back down when the reader scrolls back. That takes over once both
 * entrances that bring them in are done (`onMove`, called by the strip).
 */
export function useCollectEntrance(
  section: RefObject<HTMLElement | null>,
  head: RefObject<HTMLElement | null>,
  leave: number,
) {
  const gates = useRef<(() => void)[]>([]);
  const early = useRef(new Set<number>());
  const along = useRef(0);
  const scrub = useRef<ReturnType<typeof scrubLeave> | null>(null);

  useEffect(() => {
    const el = section.current;
    const top = head.current;
    if (!el || !top || el.offsetParent === null) return;
    const still = prefersReducedMotion();
    let cancelled = false;
    const undo: (() => void)[] = [];

    const pieces = (): LeavePiece[] =>
      [...el.querySelectorAll<HTMLElement>("[data-leave]")].map((e) => ({
        el: e,
        kind: e.dataset.leave === "lines" ? "lines" : "lift",
      }));
    const build = () => {
      if (cancelled) return;
      scrub.current?.kill();
      scrub.current = scrubLeave(pieces(), { stagger: tokens.motion.collect.leaveStagger, still });
      scrub.current.set(along.current / leave);
    };
    // A new width re-cuts the lines: the masks are built again over the new layout.
    let resized = 0;
    const onResize = () => {
      if (!scrub.current) return;
      clearTimeout(resized);
      resized = window.setTimeout(build, 200);
    };
    window.addEventListener("resize", onResize);

    if (still) {
      el.setAttribute("data-armed", "");
      build();
    } else {
      fontsReady().then(() => {
        if (cancelled) return;
        let left = 2;
        const done = () => { if (--left === 0) build(); };
        undo.push(intro(top, { onDone: done }));
        [...el.querySelectorAll<HTMLElement>("[data-panel]")].forEach((p, i) => {
          const when = new Promise<void>((go) => {
            gates.current[i] = go;
          });
          if (early.current.has(i)) gates.current[i]();
          undo.push(intro(p, i === 0 ? { when, onDone: done } : { when }));
        });
        el.setAttribute("data-armed", "");
      });
    }
    return () => {
      cancelled = true;
      clearTimeout(resized);
      window.removeEventListener("resize", onResize);
      scrub.current?.kill();
      scrub.current = null;
      undo.forEach((u) => u());
      gates.current = [];
    };
  }, [section, head, leave]);

  const onEnter = useCallback((i: number) => {
    early.current.add(i);
    gates.current[i]?.();
  }, []);
  const onMove = useCallback((x: number) => {
    along.current = x;
    scrub.current?.set(x / leave);
  }, [leave]);
  return { onEnter, onMove };
}

/**
 * The Collect page on the desktop board (10 · Collect).
 *
 * Every project in Works › Projects is a panel the frame's size, laid side by
 * side; the ordinary scroll runs the strip sideways (lib/useStrip.ts) while
 * (collect) Archived stays put over it. A panel at rest in the window is the
 * frame exactly; on its way in and out its date, crumb and picture drift at
 * their own depths. The picture opens the project's page.
 *
 * A window too short for 800 scales the board down (`--k`), and the strip
 * then fills the wider design width it leaves.
 */
export default function Collect() {
  const section = useRef<HTMLElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const { onEnter, onMove } = useCollectEntrance(section, head, tokens.motion.collect.leave);
  const D = DEPTH.desk;

  useStrip(
    { section, board, strip },
    {
      panel: W,
      count: works.length,
      height: H,
      enterAt: ENTER_AT,
      fit: (u) => Math.max(tokens.motion.hold.smallest, Math.min(1, window.innerHeight / (H * u))),
      onEnter,
      onMove,
    },
  );

  return (
    <section ref={section} id="collect" data-section="collect" className="col" style={{ ["--n" as string]: works.length, ["--small" as string]: tokens.motion.hold.smallest }}>
      <div className="colStick">
        <div ref={board} className="colBoard" style={{ height: r(H) }}>
          <div ref={head} className="colHead" data-block="headline">
            <p className="t d60 d60i" data-reveal="display" style={{ left: r(64), top: r(41), color: "var(--color-purple)" }}>(collect)</p>
            <h1 className="t d140" data-reveal="display" data-leave="lift" style={{ left: r(287), top: r(41) }}>Archived</h1>
          </div>

          <div ref={strip} className="colStrip" data-block="panels" style={{ width: r(W * works.length) }}>
            {works.map((w, i) => {
              const date = dateOf(w);
              const scopeTop = 63 + (Math.max(1, w.categories.length) - 3) * 12;
              return (
                <article key={w.slug} className="colPanel" data-panel={i} style={{ left: r(W * i), width: r(W) }}>
                  <div className="pdCrumb" data-px={D.crumb} style={{ left: r(64), top: r(167), gap: r(20) }}>
                    <p className="pdTrim up12" data-reveal="micro" data-leave={i === 0 ? "lift" : undefined}>Dict</p>
                    <p className="pdTrim up12" data-reveal="micro" data-leave={i === 0 ? "lift" : undefined}>/</p>
                    <p className="pdTrim up12" data-reveal="micro" data-leave={i === 0 ? "lift" : undefined}>Skill acquired</p>
                  </div>
                  {w.skills.length > 0 && (
                    <p className="t up12" data-px={D.crumb} data-reveal="body" data-leave={i === 0 ? "lines" : undefined} data-field="works.items.skills" data-item={i} style={{ left: r(285), top: r(167), lineHeight: 0.95 }}>
                      {w.skills.map((s, k) => (
                        <span key={k}>{k > 0 && <br />}{s}</span>
                      ))}
                    </p>
                  )}

                  <p className="t h40" data-reveal="eyebrow" style={{ left: r(64), top: r(279), color: "var(--color-heading)" }}>
                    ({numberOf(i)})
                  </p>

                  <div className="pdInfo" style={{ left: r(287), top: r(279), width: r(316), gap: r(39) }}>
                    <div className="pdInfoText" style={{ gap: r(32) }}>
                      <h2 className="pdTrim h40 wrapText" data-reveal="body" data-field="works.items.title" data-item={i}>{w.title}</h2>
                      {w.intro && (
                        <p className="pdTrim b16 wrapText" data-reveal="body" data-field="works.items.intro" data-item={i}>{w.intro}</p>
                      )}
                    </div>
                    <div className="pdMeta" style={{ height: r(scopeTop + 8) }}>
                      <p className="t up12" data-reveal="micro" style={{ left: 0, top: 0 }}>category</p>
                      <p className="t up12" data-reveal="body" data-field="works.items.categories" data-item={i} style={{ left: r(111), top: 0, lineHeight: 1 }}>
                        {w.categories.map((c, k) => (
                          <span key={k}>{k > 0 && <br />}{c}</span>
                        ))}
                      </p>
                      <p className="t up12" data-reveal="micro" style={{ left: 0, top: r(scopeTop) }}>scope</p>
                      <p className="t up12" data-reveal="micro" data-field="works.items.scope" data-item={i} style={{ left: r(111), top: r(scopeTop) }}>{w.scope}</p>
                    </div>
                  </div>

                  <a
                    className="colPic"
                    href={w.href}
                    data-fig
                    data-px={D.picture}
                    data-pan={D.pan}
                    data-cursor-label={w.title}
                    data-page-name={w.head}
                    data-page-tail={w.tail}
                    data-click={`VIEW · ${w.title}`}
                    aria-label={w.title}
                    style={{ left: r(839), top: r(33), width: r(537), height: r(737) }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={w.poster} alt="" decoding="async" data-field="works.items.poster works.items.image" data-item={i} />
                  </a>

                  <div className="colDate" data-px={D.date} data-field="works.items.month works.items.year" data-item={i} style={{ left: r(64), bottom: r(28), gap: r(13) }}>
                    <p className="pdTrim d160" data-reveal="display">{date.lead}</p>
                    {date.rest && <p className="pdTrim d160" data-reveal="display" style={{ color: "var(--color-faint)" }}>{date.rest}</p>}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
