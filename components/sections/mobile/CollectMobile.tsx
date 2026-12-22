"use client";

import { useRef } from "react";
import { numberOf, works } from "@/lib/content";
import { useStrip } from "@/lib/useStrip";
import { tokens } from "@/lib/tokens";
import { r } from "@/lib/px";
import { DEPTH, ENTER_AT, dateOf, useCollectEntrance } from "../Collect";

/**
 * A panel on the phone board, design px. There is no phone frame: this is the
 * desktop's panel told in the 390 column. The window is too narrow for the
 * copy and the picture side by side, so a panel is wider than the window —
 * copy on the left, the portrait picture on the right — and the strip runs
 * through both. (collect) Archived stays at the top; the copy hangs from 166,
 * the date stands 28 above the window's bottom, the picture is 444 tall or as
 * tall as the window leaves.
 */
const PANEL = 680;
const TOP = 166;

/** The Collect page on the phone board (10 · Collect). */
export default function CollectMobile() {
  const section = useRef<HTMLElement>(null);
  const board = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const { onEnter, onMove } = useCollectEntrance(section, head, tokens.motion.collect.phoneLeave);
  const D = DEPTH.phone;

  useStrip(
    { section, board, strip },
    { panel: PANEL, count: works.length, height: null, enterAt: ENTER_AT, fit: () => 1, onEnter, onMove },
  );

  return (
    <section ref={section} id="m-collect" data-section="m-collect" className="col colm" style={{ ["--n" as string]: works.length }}>
      <div className="colStick">
        <div ref={board} className="colBoard">
          <div ref={head} className="colHead" data-block="headline">
            <p className="mt mi37" data-reveal="display" style={{ left: r(20), top: r(24), color: "var(--color-purple)" }}>(collect)</p>
            <h1 className="mt m78" data-reveal="display" data-leave="lift" style={{ left: r(20), top: r(76) }}>Archived</h1>
          </div>

          <div ref={strip} className="colStrip" data-block="panels" style={{ width: r(PANEL * works.length) }}>
            {works.map((w, i) => {
              const date = dateOf(w);
              return (
                <article key={w.slug} className="colPanel" data-panel={i} style={{ left: r(PANEL * i), width: r(PANEL) }}>
                  <div className="pdCrumb" data-px={D.crumb} style={{ left: r(20), top: r(TOP), gap: r(14) }}>
                    <p className="pdTrim mcap11" data-reveal="micro" data-leave={i === 0 ? "lift" : undefined}>Dict</p>
                    <p className="pdTrim mcap11" data-reveal="micro" data-leave={i === 0 ? "lift" : undefined}>/</p>
                    <p className="pdTrim mcap11" data-reveal="micro" data-leave={i === 0 ? "lift" : undefined}>Skill acquired</p>
                  </div>
                  {w.skills.length > 0 && (
                    <p className="t mcap11 pdUp" data-px={D.crumb} data-reveal="body" data-leave={i === 0 ? "lines" : undefined} data-field="works.items.skills" data-item={i} style={{ left: r(170), top: r(TOP), lineHeight: 0.95 }}>
                      {w.skills.map((s, k) => (
                        <span key={k}>{k > 0 && <br />}{s}</span>
                      ))}
                    </p>
                  )}

                  <p className="t mh26" data-reveal="eyebrow" style={{ left: r(20), top: r(TOP + 64), color: "var(--color-heading)" }}>
                    ({numberOf(i)})
                  </p>
                  <div className="pdInfo" style={{ left: r(90), top: r(TOP + 64), width: r(220), gap: r(28) }}>
                    <div className="pdInfoText" style={{ gap: r(20) }}>
                      <h2 className="pdTrim mh26 wrapText" data-reveal="body" data-field="works.items.title" data-item={i}>{w.title}</h2>
                      {w.intro && (
                        <p className="pdTrim mbody14 wrapText" data-reveal="body" data-field="works.items.intro" data-item={i}>{w.intro}</p>
                      )}
                    </div>
                    <div className="pdmMeta" style={{ gridTemplateColumns: `${r(80)} 1fr`, rowGap: r(20) }}>
                      <p className="pdTrim mcap11 pdUp" data-reveal="micro">category</p>
                      <p className="pdTrim mcap11 pdUp" data-reveal="body" data-field="works.items.categories" data-item={i} style={{ lineHeight: 1 }}>
                        {w.categories.map((c, k) => (
                          <span key={k}>{k > 0 && <br />}{c}</span>
                        ))}
                      </p>
                      <p className="pdTrim mcap11 pdUp" data-reveal="micro">scope</p>
                      <p className="pdTrim mcap11 pdUp" data-reveal="micro" data-field="works.items.scope" data-item={i}>{w.scope}</p>
                    </div>
                  </div>

                  <a
                    className="colPic colmPic"
                    href={w.href}
                    data-fig
                    data-px={D.picture}
                    data-pan={D.pan}
                    data-page-name={w.head}
                    data-page-tail={w.tail}
                    data-click={`VIEW · ${w.title}`}
                    aria-label={w.title}
                    style={{ left: r(330), top: r(TOP) }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={w.poster} alt="" decoding="async" data-field="works.items.poster works.items.image" data-item={i} />
                  </a>

                  <div className="colDate" data-px={D.date} data-field="works.items.month works.items.year" data-item={i} style={{ left: r(20), bottom: r(28), gap: r(8) }}>
                    <p className="pdTrim m90" data-reveal="display">{date.lead}</p>
                    {date.rest && <p className="pdTrim m90" data-reveal="display" style={{ color: "var(--color-faint)" }}>{date.rest}</p>}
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
