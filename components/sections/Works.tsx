import { fromContent } from "@/lib/contentNow";
import { tokens } from "@/lib/tokens";
import { words, works } from "@/lib/content";
import { canvasOf } from "@/lib/pictures";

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
 * section holds the page the way Services does — it is taller than what it
 * draws by this much, its layer sticks while the reader scrolls through the
 * difference, and it lets go only once the last project has stood in the
 * middle slot.
 *
 * `lead` is the pause before the reel starts moving, so the section settles
 * before anything in it does; `step` is a project's worth of scroll; `tail`
 * is the pause on the last one before the page goes on.
 */
export const WORKS = tokens.motion.reel.desktopRun;

/** How much of the page's scroll the section holds on to. */
export let WORKS_RUN: number = fromContent(() => reelRun({ ...WORKS, count: works.length } as ReelGeo), (x) => (WORKS_RUN = x));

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
export const WORKS_IN = { hold: tokens.motion.reel.hold, spread: tokens.motion.reel.spread, stagger: 0 } as const;


/** Centre-to-centre distance between slots: half of each outer slot, plus the gaps. */
export const PITCH = 215.232 / 2 + 420 + SLOT.w / 2;
/** The small slots are this much of the big one. */
export const SMALL = 215.232 / SLOT.w;

/** The reel as the score reads it, written into the section's markup. */
export let WORKS_GEO: ReelGeo = fromContent(() => ({
  pitch: PITCH,
  small: SMALL,
  count: works.length,
  lead: WORKS.lead,
  step: WORKS.step,
  tail: WORKS.tail,
  hold: WORKS_IN.hold,
  spread: WORKS_IN.spread,
  stagger: WORKS_IN.stagger,
}), (x) => (WORKS_GEO = x));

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
  // The section does not clip; its held layer does. A clipping section would
  // become the thing its sticky layer sticks to, and it never scrolls.
  return (
    <section
      id="works"
      data-section="works"
      data-reelgeo={JSON.stringify(WORKS_GEO)}
      data-run={WORKS_RUN}
      data-focus="176,793"
      className="sec"
      style={{ top: r(top), height: r(HEIGHT + WORKS_RUN) }}
    >
      {/* Everything the section draws rides one layer: the one that sticks
          while the page is held. */}
      <div data-stick className="worksStick" style={{ height: r(HEIGHT) }}>
      <p className="t d60 d60i" style={{ left: r(64), top: r(176) }} data-field="worksText.headline.small1">{words.worksText.headline.small1}</p>
      <h2 className="t d140" style={{ left: r(506), top: r(176) }} data-field="worksText.headline.big1">{words.worksText.headline.big1}</h2>
      <p className="t d140" style={{ left: r(361), top: r(292) }} data-field="worksText.headline.big2">{words.worksText.headline.big2}</p>
      <p className="t d160" style={{ left: r(643), top: r(295) }} data-field="worksText.headline.big3">{words.worksText.headline.big3}</p>
      <p className="t d60 d60i" style={{ left: r(287), top: r(408) }} data-field="worksText.headline.small2">{words.worksText.headline.small2}</p>
      <p className="t d140" style={{ left: r(506), top: r(408) }} data-field="worksText.headline.big4">{words.worksText.headline.big4}</p>
      <p className="t d160" style={{ left: r(287), top: r(524) }} data-field="worksText.headline.big5">{words.worksText.headline.big5}</p>
      <p className="t d140" style={{ left: r(521), top: r(521) }} data-field="worksText.headline.big6">{words.worksText.headline.big6}</p>

      {/*
        The reel. Every project is laid out on one line at the design pitch,
        and the line is slid so that whichever project the section is on sits
        in the middle slot. It is laid out and standing there the moment the
        section is reached: the thumbnails no longer fly in to it.
      */}
      <div className="reelFly" data-reelfly data-block="projects">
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
              <img decoding="async" src={canvasOf(w.image)} alt={i >= 0 && i < works.length ? w.title : ""} aria-hidden={i < 0 || i >= works.length} {...(i >= 0 && i < works.length ? { "data-field": "works.items.image", "data-item": i } : {})} />
            </div>
          ))}
        </div>
      </div>

      {/* What the hand takes hold of to drag the reel (reel() in lib/scroll.ts):
          the posters' own band, as wide as the window. */}
      <div className="reelDrag" data-reeldrag data-cursor="hot" aria-hidden style={{ top: r(326), height: r(SLOT.h) }} />

      {/* One row on stage, the rest stacked behind it and hidden, so with
          script off the frame still shows exactly one project. Each piece
          (data-part) is its own mask for the change: see reel() in
          lib/scroll.ts. */}
      <div data-rows data-block="projects" style={{ position: "absolute", left: r(287), top: r(697), width: r(796), height: r(96) }}>
        {works.map((w, i) => (
          <div
            key={i}
            className="workRow"
            data-rowitem={i}
            style={{ display: "flex", gap: r(98), alignItems: "center",
                     visibility: i === 0 ? undefined : "hidden" }}
          >
            <p className="cap20" data-part data-field="works.items.year" data-item={i} style={{ margin: 0 }}>{w.year}</p>
            <div style={{ width: r(311), display: "flex", flexDirection: "column", gap: r(10) }}>
              <p className="cap20" data-part data-field="works.items.kind" data-item={i} style={{ margin: 0 }}>{w.kind}</p>
              <p data-part data-field="works.items.title" data-item={i} style={{ margin: 0, fontSize: r(32), lineHeight: 0.9, letterSpacing: r(-0.64), color: "var(--color-ink)" }}>
                {w.title}
              </p>
            </div>
            <div data-part style={{ width: r(105), height: r(96), overflow: "hidden", flex: "none" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img decoding="async" src={canvasOf(w.image)} alt="" aria-hidden data-field="works.items.image" data-item={i} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </div>
            {/* A project with no case study yet is not a link: an href of "#"
                would send the reader back to the top of the page. */}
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
