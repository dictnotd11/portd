import { r } from "@/lib/px";
import NoteCard, { type Note } from "./NoteCard";

/**
 * Skill, as drawn for 390.
 *
 * Three notes lie across it, the outer two hanging off the edges of the
 * screen — the frame crops them rather than tucking them in, which is what
 * makes the row read as part of a longer one.
 */
const NOTES: Note[] = [
  // Fitted to the render: the frame's own numbers are the boxes of leaning
  // nodes before they lean, which is not where the lean puts them.
  { x: -249, y: 3963, w: 290, h: 342, deg: -4.6, tone: "var(--color-cream)", from: 21, addr: 120, body: 198, text: 220 },
  { x: 55, y: 4034, w: 288, h: 336, deg: -3.4, tone: "var(--color-lime)", from: 21, addr: 120, body: 198, text: 220 },
  { x: 311, y: 4105, w: 268, h: 326, deg: -4.6, tone: "var(--color-cream)", from: 21, addr: 120, body: 198, text: 214 },
];

/**
 * The rail the three notes ride.
 *
 * They sit on one diagonal — 304 across and 71 down from each to the next —
 * and the row repeats a lap further along so the wrap always happens off the
 * screen rather than in front of the reader. One period is the run of the
 * three plus a step, which puts the seam a step away from the last note and
 * makes it read as just another one.
 */
const STEP = { x: 304, y: 71 } as const;
const PERIOD = {
  x: NOTES[NOTES.length - 1].x - NOTES[0].x + STEP.x,
  get y() { return (NOTES[NOTES.length - 1].y - NOTES[0].y) + STEP.y; },
};

const TOP = 3841.91;

export default function LivelyMobile({ top }: { top: number }) {
  const y = (v: number) => r(v - TOP);
  return (
    <section id="m-lively" data-section="m-lively" className="msec" style={{ top: r(top), height: r(800) }}>
      <h2 className="mt m78" style={{ left: r(90.34), top: y(3921.91) }}>Make It</h2>
      <p className="mt m90" style={{ left: r(107.92), top: y(3980.9) }}>Lively</p>

      {/* The notes are dragged along their own diagonal, as they are on the
          desktop board, and the row pulls itself along every two seconds so a
          reader who never touches it still sees that it can be moved. The
          whole rail drifts against the scroll on one layer: the drag writes
          each note's place on the rail, the layer writes the drift, and the
          two never touch the same transform. */}
      <span className="depthLayer" data-depth="-0.045">
        <div className="cardRail" data-cardrail data-period={`${PERIOD.x},${PERIOD.y}`}>
          {[0, 1].map((lap) =>
            NOTES.map((n, i) => (
              <div
                key={`${lap}-${i}`}
                className="mcardSlot"
                data-cardslot
                aria-hidden={lap > 0 || undefined}
                style={{
                  left: r(n.x + lap * PERIOD.x),
                  top: r(n.y - TOP + lap * PERIOD.y),
                  width: r(n.w),
                  height: r(n.h),
                }}
              >
                <NoteCard note={{ ...n, x: 0, y: TOP }} top={TOP} index={i} />
              </div>
            )),
          )}
        </div>
      </span>

      <p className="mt mcap11" style={{ left: r(24), top: y(4402.73) }}>My partner</p>
      <p className="mt m24 wrapText" style={{ left: r(112.3), top: y(4390.9), width: r(254) }}>
        The best is yet to come.
      </p>
      <p className="mt mbody16 wrapText" style={{ left: r(112.3), top: y(4476.4), width: r(231) }}>
        I am pursuing a Master&apos;s degree in Applied Fine Arts at Van Lang University, right
        after graduation. Based in Graphic Design, loving tech solution so much that bridge me
        to an UI/UX Designer.
      </p>
    </section>
  );
}
