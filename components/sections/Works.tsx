import { works } from "@/lib/content";

import WorksFlight from "../WorksFlight";

import { HEIGHTS } from "./meta";
import { r } from "@/lib/px";

const HEIGHT = HEIGHTS.works;

/**
 * The three slots the design draws, measured off the Figma frame.
 *
 * The row is 1537.144 wide, centred on x 720.25, so the outer two hang off
 * both edges of the board. The middle slot is the larger one: that is the
 * project the section is currently on, and the two beside it are the one
 * before and the one after.
 */
const SLOT = { w: 266.68, h: 148.755 } as const;
/** Centre-to-centre distance between slots: half of each outer slot, plus the gaps. */
export const PITCH = 215.232 / 2 + 420 + SLOT.w / 2;
/** The small slots are this much of the big one. */
export const SMALL = 215.232 / SLOT.w;

/**
 * The slots the reel draws: every project, plus a wrap-around copy of the last
 * one before the first and of the first one after the last. The design shows a
 * project bleeding off the left edge while the first one sits in the middle, so
 * those two copies are what keeps both edges filled wherever the reel stops.
 */
export function slotList() {
  const n = works.length;
  return [
    { i: -1, w: works[n - 1] },
    ...works.map((w, i) => ({ i, w })),
    { i: n, w: works[0] },
  ];
}

export default function Works({ top }: { top: number }) {
  const slots = slotList();
  return (
    <section id="works" data-section="works" className="sec clip" style={{ top: r(top), height: r(HEIGHT) }}>
      <p className="t d60 d60i" style={{ left: r(64), top: r(176) }}>(works)</p>
      <h2 className="t d140" style={{ left: r(506), top: r(176) }}>8+ Projects</h2>
      <p className="t d140" style={{ left: r(361), top: r(292) }}>Most</p>
      <p className="t d160" style={{ left: r(643), top: r(295) }}>Works</p>
      <p className="t d60 d60i" style={{ left: r(287), top: r(408) }}>(are)</p>
      <p className="t d140" style={{ left: r(506), top: r(408) }}>Website Design</p>
      <p className="t d160" style={{ left: r(287), top: r(524) }}>and</p>
      <p className="t d140" style={{ left: r(521), top: r(521) }}>Mobile Apps</p>

      {/*
        The reel. Every project is laid out on one line at the design pitch,
        and the line is slid so that whichever project the section is on sits
        in the middle slot. It is put away while the flight is on and comes
        back when the flight lands on it — see components/WorksFlight.tsx.
      */}
      <div className="reelFly" data-reelfly>
        <div className="reel" data-reel>
          {slots.map(({ i, w }, k) => (
            <div
              key={k}
              className="reelSlot"
              data-slot={i}
              style={{
                left: r(720.25 + i * PITCH - SLOT.w / 2),
                top: r(326),
                width: r(SLOT.w),
                height: r(SLOT.h),
                // The resting size the design draws: the project the section
                // is on is full size, its neighbours are the small ones. The
                // scroll score tweens this, so with motion off the page still
                // looks exactly like the frame.
                transform: i === 0 ? undefined : `scale(${SMALL})`,
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={w.image} alt={i >= 0 && i < works.length ? w.title : ""} aria-hidden={i < 0 || i >= works.length} />
            </div>
          ))}
        </div>
      </div>

      {/* The arrival. A canvas, because a thumbnail on the way in is a sheet
          of paper rather than a rectangle; it holds the reel's place while it
          flies and hands it back at the landing. */}
      <WorksFlight />

      {/* The band is the mask: one row stands in it, the rest wait below the
          edge, so with motion off the frame still shows exactly one project. */}
      <div data-rows style={{ position: "absolute", left: r(287), top: r(697), width: r(796), height: r(96), overflow: "hidden" }}>
        {works.map((w, i) => (
          <div
            key={i}
            className="workRow"
            data-rowitem={i}
            style={{ display: "flex", gap: r(98), alignItems: "center",
                     transform: i === 0 ? undefined : "translateY(100%)" }}
          >
            <p className="cap12" style={{ margin: 0, fontSize: r(20), letterSpacing: r(-1), color: "#000" }}>{w.year}</p>
            <div style={{ width: r(311), display: "flex", flexDirection: "column", gap: r(10) }}>
              <p style={{ margin: 0, fontSize: r(20), lineHeight: 0.7, letterSpacing: r(-1), color: "#000" }}>{w.kind}</p>
              <p style={{ margin: 0, fontSize: r(32), lineHeight: 0.9, letterSpacing: r(-0.64), color: "var(--ink)", textWrap: "pretty" }}>
                {w.title}
              </p>
            </div>
            <div style={{ width: r(105), height: r(96), overflow: "hidden", flex: "none" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={w.image} alt="" aria-hidden style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
            {/* A project with no case study yet is not a link: an href of "#"
                would send the reader back to the top of the page. */}
            {w.href && w.href !== "#"
              ? <a className="label" href={w.href}>VIEW</a>
              : <span className="label" aria-hidden>VIEW</span>}
          </div>
        ))}
      </div>
    </section>
  );
}
