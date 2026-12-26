import { fromContent } from "@/lib/contentNow";
import { tokens } from "@/lib/tokens";
import { words, works } from "@/lib/content";
import { canvasOf } from "@/lib/pictures";

import RedButton from "@/components/RedButton";
import { r } from "@/lib/px";
import { type ReelGeo, reelRun } from "@/lib/track";

/**
 * Projects, as drawn for 390 — and then the same reel the desktop runs.
 *
 * The frame stops at the headline; the desktop answers it with a reel of the
 * projects that the page holds still for while the scroll walks it past the
 * middle slot, and so does the phone. The middle slot is as wide as the
 * column allows, its neighbours are smaller and show their inner edges at
 * both sides of the screen, and the row under the reel says which project is
 * standing in the middle. It opens the way the desktop's does: one project
 * uncovered in the middle, then the rest of the reel out from behind it with
 * the headline coming up at the same moment, then the hold.
 *
 * The motion is read from the geometry below; see reel() in lib/scroll.ts.
 */
/**
 * 4:3 across (owner, 2026-12-22; the frame drew 300 × 168): the same width,
 * taller, so the row under the reel and the section move down by GROW.
 */
const SLOT = { w: 300, h: 225, top: 356, cx: 195 } as const;
const GROW = SLOT.h - 168;
/** The neighbours are this much of the middle slot. */
const SMALL = 0.72;
/** Centre to centre: a neighbour's inner edge sits 20 inside the screen. */
const PITCH = 390 - 20 - SLOT.cx + (SLOT.w * SMALL) / 2;

export let M_REEL_GEO: ReelGeo = fromContent(() => ({
  pitch: PITCH,
  small: SMALL,
  count: works.length,
  ...tokens.motion.reel.phoneRun,
  hold: tokens.motion.reel.hold,
  spread: tokens.motion.reel.spread,
  stagger: 0,
}), (x) => (M_REEL_GEO = x));

export let M_REEL_RUN: number = fromContent(() => reelRun(M_REEL_GEO), (x) => (M_REEL_RUN = x));

/** The frame's height plus the taller slots; the run is room made below it. */
export const M_WORKS_H = 701.91 + GROW;

const BAND = { left: 24, top: 548 + GROW, width: 342, height: 88 } as const;

/** Every project, plus a copy of the last before the first and the first after the last. */
let SLOTS: { i: number; w: (typeof works)[number] }[] = fromContent(() => [
  { i: -1, w: works[works.length - 1] },
  ...works.map((w, i) => ({ i, w })),
  { i: works.length, w: works[0] },
], (x) => (SLOTS = x));

export default function WorksMobile({ top }: { top: number }) {
  const y = (v: number) => r(v - 2340);
  return (
    <section
      id="m-works"
      data-section="m-works"
      data-reelgeo={JSON.stringify(M_REEL_GEO)}
      data-run={M_REEL_RUN}
      data-focus={`19,${636 + GROW}`}
      className="msec held"
      style={{ top: r(top), height: r(M_WORKS_H + M_REEL_RUN) }}
    >
      <div data-stick className="worksStick" style={{ height: r(M_WORKS_H) }}>
        <p className="mt m37i" style={{ left: r(24), top: y(2364) }} data-field="worksText.headline.small1">{words.worksText.headline.small1}</p>
        <h2 className="mt m78" style={{ left: r(24), top: y(2431.4) }} data-field="worksText.headline.big1">{words.worksText.headline.big1}</h2>
        <p className="mt m78" style={{ left: r(24), top: y(2506.3) }} data-field="worksText.phone.big4">{words.worksText.phone.big4}</p>
        <p className="mt m90" style={{ left: r(24), top: y(2570.9) }} data-field="worksText.headline.big5">{words.worksText.headline.big5}</p>
        <p className="mt m78" style={{ left: r(164.3), top: y(2579.3) }} data-field="worksText.phone.big6">{words.worksText.phone.big6}</p>

        <div className="reelFly" data-reelfly data-block="projects">
          <div className="reel" data-reel>
            {SLOTS.map(({ i, w }, k) => (
              <div
                key={k}
                className="reelSlot"
                data-slot={i}
                style={{
                  left: r(SLOT.cx + i * PITCH - SLOT.w / 2),
                  top: r(SLOT.top),
                  width: r(SLOT.w),
                  height: r(SLOT.h),
                  transform: i === 0 ? undefined : `scale(${SMALL})`,
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img decoding="async" src={canvasOf(w.image)} alt={i >= 0 && i < works.length ? w.title : ""} aria-hidden={i < 0 || i >= works.length} {...(i >= 0 && i < works.length ? { "data-field": "works.items.image", "data-item": i } : {})} />
              </div>
            ))}
          </div>
        </div>

        {/* What the hand takes hold of to drag the reel (reel() in lib/scroll.ts):
            the posters' own band, as wide as the window. */}
        <div className="reelDrag" data-reeldrag data-cursor="hot" aria-hidden style={{ top: r(SLOT.top), height: r(SLOT.h) }} />

        {/* One row on stage, the rest hidden behind it; each data-part is its own mask (reel() in lib/scroll.ts). */}
        <div data-rows data-block="projects" style={{ position: "absolute", left: r(BAND.left), top: r(BAND.top), width: r(BAND.width), height: r(BAND.height) }}>
          {works.map((w, i) => (
            <div
              key={w.title}
              className="workRow"
              data-rowitem={i}
              style={{ display: "flex", gap: r(18), alignItems: "center", visibility: i === 0 ? undefined : "hidden" }}
            >
              <p className="mcap11" data-part data-field="works.items.year" data-item={i} style={{ margin: 0, width: r(44), flex: "none" }}>{w.year}</p>
              <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: r(6) }}>
                <p className="mcap11" data-part data-field="works.items.kind" data-item={i} style={{ margin: 0 }}>{w.kind}</p>
                <p className="m24 wrapText" data-part data-field="works.items.title" data-item={i} style={{ margin: 0 }}>{w.title}</p>
              </div>
              <span data-part style={{ display: "block", flex: "none" }}>
                <RedButton href={w.href} track={`VIEW · ${w.title}`} pageName={w.head} pageTail={w.tail} field="worksText.view">{words.worksText.view}</RedButton>
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
