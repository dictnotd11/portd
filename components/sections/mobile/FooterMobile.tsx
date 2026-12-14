import { email, socials } from "@/lib/content";
import { r } from "@/lib/px";
import Roll from "@/components/Roll";
import NoteCard, { type Note } from "./NoteCard";

/** The foot of the board, as drawn for 390. */
const CARD: Note = { x: 99, y: 4870, w: 254, h: 264, deg: -2.2, tone: "var(--cream)", from: 21, addr: 60, body: 139, text: 208 };

export default function FooterMobile({ top }: { top: number }) {
  const y = (v: number) => r(v - 4641.91);
  return (
    <section id="m-contact" data-section="m-footer" className="msec" style={{ top: r(top), height: r(800) }}>
      <h2 className="mt m78" style={{ left: r(24), top: y(4705.91) }}>This could</h2>
      <p className="mt m78" style={{ left: r(130.78), top: y(4768.7) }}>be a</p>
      <p className="mt m90" style={{ left: r(72), top: y(4827.5) }}>GoodBye</p>

      <span className="depthLayer" data-depth="-0.04">
        <NoteCard note={CARD} top={4641.91} />
      </span>

      <p className="mt m37i" style={{ left: r(24), top: y(5075.98) }}>(or)</p>
      <p className="mt m78" style={{ left: r(24), top: y(5135.98) }}>A Chance</p>
      {/* The swash line's box in the frame is twice the height of its ink —
          all ascender and descender — so the number the frame gives is the top
          of the box, not of the letters. Measured off the render instead. */}
      <p className="mt m90" style={{ left: r(136), top: y(5194.8) }}>For Us</p>
      <p className="mt m78" style={{ left: r(72), top: y(5255.98) }}>to say</p>
      <p className="mt m37i" style={{ left: r(287.33), top: y(5255.98) }}>(hola!)</p>

      <p className="mt mcap11" style={{ left: r(24), top: y(5367.94) }}>Go to</p>
      <nav className="navRow mnav" style={{ left: r(114.34), top: y(5365.78), width: r(242.74) }}>
        {socials.map((s) => (
          <span className="tab" key={s.label}>
            <a className="label tabLink" href={s.href} target="_blank" rel="noreferrer"><Roll>{s.label}</Roll></a>
          </span>
        ))}
      </nav>
      <a className="sr-only" href={`mailto:${email}`}>{email}</a>
    </section>
  );
}
