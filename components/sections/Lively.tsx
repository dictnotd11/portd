import { bio, notes } from "@/lib/content";

import { HEIGHTS } from "./meta";
import { r } from "@/lib/px";

const HEIGHT = HEIGHTS.lively;


/** The card is 491 wide in the design; Figma gives its centre, not its corner. */
const CARD_W = 491;
/**
 * Where the title and body column starts inside the card, measured off the
 * frame: 171.2 from the card's left edge on all four notes. The label takes
 * whatever is left, so the column's width is what fixes it.
 */
const COL_X = 171.2;
const COL_W = CARD_W - 23 - COL_X;

/** Where the design puts each note, and how far it leans. */
const PLACES = [
  { cx: -21.064, cy: 257.792, rot: -6.74, h: 291.983, titleW: 260 },
  { cx: 353.0925, cy: 362.3425, rot: -9.98, h: 291.983, titleW: 260 },
  { cx: 702.1295, cy: 481.477, rot: 4.56, h: 286.804, titleW: 278.501 },
  { cx: 1258.7835, cy: 579.5345, rot: -6.31, h: 286.804, titleW: 278.501 },
] as const;

/**
 * The rail repeats: drag it far enough and the chain comes round again, which
 * is what the storyboard draws - a note leaves at the top left and the next
 * one arrives at the bottom right. One period is the run of the four notes
 * plus a gap the size of the average step between them, so the seam reads as
 * just another step. Every note is rendered twice, a period apart, so the
 * wrap always happens off the board rather than in front of the reader.
 */
const STEPS = PLACES.slice(1).map((p, i) => p.cx - PLACES[i].cx);
const SLOPE =
  (PLACES[PLACES.length - 1].cy - PLACES[0].cy) /
  (PLACES[PLACES.length - 1].cx - PLACES[0].cx);
export const RAIL_PERIOD = {
  x: PLACES[PLACES.length - 1].cx - PLACES[0].cx + STEPS.reduce((a, b) => a + b, 0) / STEPS.length,
  get y() { return this.x * SLOPE; },
};

/**
 * A note card.
 *
 * Positioned by its corner rather than with translate(-50%, -50%): the rail
 * these sit on is dragged, and a transform tween on top of a percentage
 * translate loses the centring and drops the card half its own size.
 */
function Note({
  cx, cy, rot, h, tone, label, title, body, bodyW = 260, titleW = 260, ghost = false,
}: {
  cx: number; cy: number; rot: number; h: number;
  tone: "lime" | "cream";
  label: string; title: React.ReactNode; body: string;
  bodyW?: number; titleW?: number; ghost?: boolean;
}) {
  return (
    <div
      className="cardSlot"
      data-cardslot
      aria-hidden={ghost || undefined}
      style={{ left: r(cx - CARD_W / 2), top: r(cy - h / 2), height: r(h) }}
    >
      <div
        className="card"
        data-card
        // Thrown in from the side it leans towards: a card tilted anticlockwise
        // came in from the left, one tilted the other way from the right.
        data-from={rot < 0 ? "left" : "right"}
        style={{
          height: r(h),
          background: tone === "lime" ? "var(--lime)" : "var(--cream)",
          transform: `rotate(${rot}deg)`,
        }}
      >
        <p className="cardLabel">{label}</p>
        <div className="cardBody" style={{ width: r(COL_W) }}>
          <div className="h40" style={{ width: r(titleW), textWrap: "pretty" }}>{title}</div>
          <p className="b16" style={{ width: r(bodyW), margin: 0, textWrap: "pretty" }}>{body}</p>
        </div>
      </div>
    </div>
  );
}

export default function Lively({ top }: { top: number }) {
  return (
    <section data-section="lively" className="sec" style={{ top: r(top), height: r(HEIGHT) }}>
      <h2 className="t d140" style={{ left: r(325), top: r(117) }}>Make</h2>
      <p className="t d140" style={{ left: r(632), top: r(117) }}>It</p>
      <p className="t d160" style={{ left: r(541), top: r(237), width: r(323) }}>Lively</p>
      <p className="t" style={{ left: r(64), top: r(657), fontSize: r(20), lineHeight: 0.7, letterSpacing: r(-1), color: "#000" }}>
        (creative builder)
      </p>

      <div className="cardRail" data-cardrail data-period={`${RAIL_PERIOD.x},${RAIL_PERIOD.y}`}>
        {[0, 1].map((lap) =>
          PLACES.map((place, i) => (
            <Note
              key={`${lap}-${i}`}
              ghost={lap > 0}
              cx={place.cx + lap * RAIL_PERIOD.x}
              cy={place.cy + lap * RAIL_PERIOD.y}
              rot={place.rot}
              h={place.h}
              titleW={place.titleW}
              tone={notes[i].tone}
              label={notes[i].label}
              title={i < 2 ? <>Website, Apps<br />Responsive</> : notes[i].title}
              body={notes[i].body}
            />
          )),
        )}
      </div>

      <p className="t cap12" style={{ left: r(912), top: r(176), color: "var(--maroon)" }}>My partner</p>
      <div style={{ position: "absolute", left: r(1060.04), top: r(176.42), width: r(278.501), display: "flex", flexDirection: "column", gap: r(32), color: "var(--maroon)" }}>
        <div className="h40">
          <span style={{ display: "block", textWrap: "pretty" }}>The best is yet</span>
          <span style={{ display: "block", textWrap: "pretty" }}>to come.</span>
        </div>
        <p className="b16" style={{ margin: 0, width: r(260), textWrap: "pretty" }}>{bio}</p>
      </div>
    </section>
  );
}
