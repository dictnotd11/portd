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
  { x: -249, y: 3963, w: 290, h: 342, deg: -4.6, tone: "var(--cream)", from: 21, addr: 120, body: 198, text: 220 },
  { x: 55, y: 4034, w: 288, h: 336, deg: -3.4, tone: "var(--lime)", from: 21, addr: 120, body: 198, text: 220 },
  { x: 311, y: 4105, w: 268, h: 326, deg: -4.6, tone: "var(--cream)", from: 21, addr: 120, body: 198, text: 214 },
];

export default function SkillMobile({ top }: { top: number }) {
  const y = (v: number) => r(v - 3841.91);
  return (
    <section id="m-lively" data-section="m-skill" className="msec" style={{ top: r(top), height: r(800) }}>
      <h2 className="mt m78" style={{ left: r(90.34), top: y(3921.91) }}>Make It</h2>
      <p className="mt m90" style={{ left: r(107.92), top: y(3980.7) }}>Lively</p>

      {/* The notes drift against the type as they do on the desktop board,
          each at its own rate, so the row reads as something lying over the
          page rather than printed on it. */}
      {NOTES.map((n, i) => (
        <span className="depthLayer" data-depth={[-0.05, -0.035, -0.06][i]} key={i}>
          <NoteCard note={n} top={3841.91} />
        </span>
      ))}

      <p className="mt mcap11" style={{ left: r(24), top: y(4399.03) }}>My partner</p>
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
