import { email, nav } from "@/lib/content";
import Pinky from "../Pinky";
import Tab from "../Tab";
import { r } from "@/lib/px";

/** The hero as drawn for 390px. Its own composition, not a reflow of desktop. */
export const WIDTH = 390;
export const HEIGHT = 812;

export default function HeroMobile() {
  return (
    <section className="msec">
      <p className="mt mi36" data-reveal="eyebrow" style={{ left: r(59), top: r(36), color: "var(--purple)" }}>(dict)</p>
      <h1 className="mt m78" data-reveal="display" style={{ left: r(24), top: r(85) }}>Interface</h1>
      <p className="mt m90" data-reveal="display" style={{ left: r(88), top: r(153) }}>Designer</p>

      <p className="mt mi36" data-reveal="eyebrow" style={{ left: r(61.5), top: r(239) }}>(that)</p>

      <Pinky left={114} top={194} />

      <p className="mt mcap10" data-reveal="micro" style={{ left: r(24), top: r(366) }}>Go to</p>
      <nav className="navRow mnav" style={{ left: r(124), top: r(366), width: r(242) }}>
        {nav.map((n) => (
          <Tab key={n.label} label={n.label} href={n.href} state={n.state} />
        ))}
      </nav>

      <h2 className="mt m78" data-reveal="display" style={{ left: r(24), top: r(409) }}>Make Your</h2>
      <p className="mt m78" data-reveal="display" style={{ left: r(24), top: r(476) }}>Product</p>
      <p className="mt m90" data-reveal="display" style={{ left: r(24), top: r(543), width: r(285) }}>on Brand</p>

      <p className="mt mcap10" data-reveal="micro" style={{ left: r(24), top: r(633) }}>About</p>
      <p className="mt mbody16 wrapText" data-reveal="body" style={{ left: r(24), top: r(633), width: r(266), textIndent: r(100) }}>
        Dict <span style={{ color: "rgba(76,60,53,0.5)" }}>(aka Ngan)</span> is an UIUX Designer with
        huge love for clean visual, micro-interaction and user-centric product for end-users.
      </p>

      <a className="mt mi36" data-reveal="eyebrow" href={`mailto:${email}`} style={{ left: r(195), top: r(751), color: "var(--plum)" }}>
        (say hola!)
      </a>
    </section>
  );
}
