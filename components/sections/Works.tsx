import { works } from "@/lib/content";

import RedButton from "../RedButton";

import { HEIGHTS } from "./meta";
import { r } from "@/lib/px";
import { type ReelGeo, reelRun } from "@/lib/track";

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

/**
 * The room the section holds on to.
 *
 * Works is a reel of projects and a reader cannot see a reel go past while
 * the page is also going past: one of the two has to stand still. So the
 * section holds the page the way Services does — it makes its own room in the
 * board, is fixed to the viewport while the reader scrolls through that room,
 * and lets go only once the last project has stood in the middle slot.
 *
 * `lead` is the pause before the reel starts moving, so the section settles
 * before anything in it does; `step` is a project's worth of scroll; `tail`
 * is the pause on the last one before the page goes on.
 */
export const WORKS = { lead: 160, step: 400, tail: 220 } as const;

/** How much of the page's scroll the section holds on to. */
export const WORKS_RUN = reelRun({ ...WORKS, count: works.length } as ReelGeo);

/**
 * How the thumbnails arrive, in seconds.
 *
 * One project, in the middle of the board, on its own: that is the section
 * introducing itself. `hold` is how long it has the board to itself. Then the
 * rest of the reel comes out from behind it, left and right, and the words
 * come up from behind their edges at the same moment — the row of projects
 * and the sentence about them arrive together, which is the point of the
 * section. Only once that has happened does the page start to be held and the
 * reel start to walk.
 */
export const WORKS_IN = { hold: 0.55, spread: 0.95, stagger: 0.06 } as const;


/** Centre-to-centre distance between slots: half of each outer slot, plus the gaps. */
export const PITCH = 215.232 / 2 + 420 + SLOT.w / 2;
/** The small slots are this much of the big one. */
export const SMALL = 215.232 / SLOT.w;

/** The reel as the score reads it, written into the section's markup. */
export const WORKS_GEO: ReelGeo = {
  pitch: PITCH,
  small: SMALL,
  count: works.length,
  lead: WORKS.lead,
  step: WORKS.step,
  tail: WORKS.tail,
  hold: WORKS_IN.hold,
  spread: WORKS_IN.spread,
  stagger: WORKS_IN.stagger,
};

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
  // The section does not clip; its held layer does. The layer is parked at the
  // far end of the room the section made once the reel has run, which is a
  // long way outside the section's own box — a clip on the section would take
  // the whole of Works off the page the moment it let go.
  return (
    <section
      id="works"
      data-section="works"
      data-reelgeo={JSON.stringify(WORKS_GEO)}
      data-run={WORKS_RUN}
      className="sec"
      style={{ top: r(top), height: r(HEIGHT) }}
    >
      {/* Everything the section draws rides one layer, because while the page
          is held that layer is what is fixed to the viewport. */}
      <div data-stick className="worksStick" style={{ height: r(HEIGHT) }}>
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
        in the middle slot. It is laid out and standing there the moment the
        section is reached: the thumbnails no longer fly in to it.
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
            <RedButton href={w.href}>VIEW</RedButton>
          </div>
        ))}
      </div>
      </div>
    </section>
  );
}
