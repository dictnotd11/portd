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

/**
 * A note card.
 *
 * Positioned by its corner rather than with translate(-50%, -50%): the rail
 * these sit on is dragged, and a transform tween on top of a percentage
 * translate loses the centring and drops the card half its own size.
 */
function Note({
  cx, cy, rot, h, tone, label, title, body, bodyW = 260, titleW = 260,
}: {
  cx: number; cy: number; rot: number; h: number;
  tone: "lime" | "cream";
  label: string; title: React.ReactNode; body: string;
  bodyW?: number; titleW?: number;
}) {
  return (
    <div
      className="card"
      data-card
      // Thrown in from the side it leans towards: a card tilted anticlockwise
      // came in from the left, one tilted the other way from the right.
      data-from={rot < 0 ? "left" : "right"}
      style={{
        left: r(cx - CARD_W / 2), top: r(cy - h / 2), height: r(h),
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

      <div className="cardRail" data-cardrail>
      <Note cx={-21.064} cy={257.792} rot={-6.74} h={291.983} tone={notes[0].tone}
        label={notes[0].label} title={<>Website, Apps<br />Responsive</>} body={notes[0].body} />
      <Note cx={353.0925} cy={362.3425} rot={-9.98} h={291.983} tone={notes[1].tone}
        label={notes[1].label} title={<>Website, Apps<br />Responsive</>} body={notes[1].body} />
      <Note cx={702.1295} cy={481.477} rot={4.56} h={286.804} tone={notes[2].tone}
        label={notes[2].label} title={notes[2].title} body={notes[2].body} titleW={278.501} />
      <Note cx={1258.7835} cy={579.5345} rot={-6.31} h={286.804} tone={notes[3].tone}
        label={notes[3].label} title={notes[3].title} body={notes[3].body} titleW={278.501} />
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
