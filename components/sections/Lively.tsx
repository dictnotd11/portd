import { bio, notes } from "@/lib/content";

import { HEIGHTS } from "./meta";

const HEIGHT = HEIGHTS.lively;


const px = (n: number) => `${n}px`;

/** A note card: Figma centres the rotated 491px card inside a bounding box. */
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
      style={{
        left: px(cx), top: px(cy), height: px(h),
        background: tone === "lime" ? "var(--lime)" : "var(--cream)",
        transform: `translate(-50%, -50%) rotate(${rot}deg)`,
      }}
    >
      <p className="cardLabel">{label}</p>
      <div className="cardBody" style={{ width: px(Math.max(bodyW, titleW)) }}>
        <div className="h40" style={{ width: px(titleW), textWrap: "pretty" }}>{title}</div>
        <p className="b16" style={{ width: px(bodyW), margin: 0, textWrap: "pretty" }}>{body}</p>
      </div>
    </div>
  );
}

export default function Lively({ top }: { top: number }) {
  return (
    <section className="sec" style={{ top, height: HEIGHT }}>
      <h2 className="t d140" style={{ left: 325, top: 117 }}>Make</h2>
      <p className="t d140" style={{ left: 632, top: 117 }}>It</p>
      <p className="t d160" style={{ left: 541, top: 237, width: 323 }}>Lively</p>
      <p className="t" style={{ left: 64, top: 657, fontSize: 20, lineHeight: 0.7, letterSpacing: "-1px", color: "#000" }}>
        (creative builder)
      </p>

      <Note cx={-21.064} cy={257.792} rot={-6.74} h={291.983} tone={notes[0].tone}
        label={notes[0].label} title={<>Website, Apps<br />Responsive</>} body={notes[0].body} />
      <Note cx={353.0925} cy={362.3425} rot={-9.98} h={291.983} tone={notes[1].tone}
        label={notes[1].label} title={<>Website, Apps<br />Responsive</>} body={notes[1].body} />
      <Note cx={702.1295} cy={481.477} rot={4.56} h={286.804} tone={notes[2].tone}
        label={notes[2].label} title={notes[2].title} body={notes[2].body} titleW={278.501} />
      <Note cx={1258.7835} cy={579.5345} rot={-6.31} h={286.804} tone={notes[3].tone}
        label={notes[3].label} title={notes[3].title} body={notes[3].body} titleW={278.501} />

      <p className="t cap12" style={{ left: 912, top: 176, color: "var(--maroon)" }}>My partner</p>
      <div style={{ position: "absolute", left: 1060.04, top: 176.42, width: 278.501, display: "flex", flexDirection: "column", gap: 32, color: "var(--maroon)" }}>
        <div className="h40">
          <span style={{ display: "block", textWrap: "pretty" }}>The best is yet</span>
          <span style={{ display: "block", textWrap: "pretty" }}>to come.</span>
        </div>
        <p className="b16" style={{ margin: 0, width: 260, textWrap: "pretty" }}>{bio}</p>
      </div>
    </section>
  );
}
