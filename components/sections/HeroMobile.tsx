import { email, intro, socials } from "@/lib/content";
import Pinky from "../Pinky";
import Tab from "../Tab";
import { r } from "@/lib/px";

/** The hero as drawn for 390px. Its own composition, not a reflow of desktop. */
export const WIDTH = 390;
export const HEIGHT = 780;

/**
 * The two rows of links. The frame gives each a slot 84.5 wide with 10 between
 * them, which is what the nav row's flex already does, so only the row's own
 * box is placed here.
 */
const ROW = { left: 92.4, width: 273.6 } as const;

const PLACES = [
  { label: "ABOUT", href: "#m-about" },
  { label: "ARCHIVES", href: "#m-works" },
  { label: "WORKS", href: "#m-works" },
];

export default function HeroMobile() {
  return (
    <section id="m-home" data-msection="hero" className="msec" style={{ top: 0, height: r(HEIGHT) }}>
      <p className="mt mi37" data-reveal="eyebrow" style={{ left: r(24), top: r(24) }}>(dict)</p>
      <h1 className="mt m78" data-reveal="display" style={{ left: r(24), top: r(80) }}>Interface</h1>
      <p className="mt m90" data-reveal="display" style={{ left: r(24), top: r(138.8) }}>Designer</p>

      {/* Where to go. The character stands between the two rows. */}
      <p className="mt mcap11" data-reveal="micro" style={{ left: r(24), top: r(235.1) }}>Go to</p>
      <nav className="navRow mnav" data-reveal="micro" style={{ left: r(ROW.left), top: r(232.8), width: r(ROW.width) }}>
        {PLACES.map((n) => (
          <Tab key={n.label} label={n.label} href={n.href} />
        ))}
      </nav>

      <Pinky left={127} top={278} width={138.2} />

      <p className="mt mcap11" data-reveal="micro" style={{ left: r(24), top: r(446.2) }}>(Others)</p>
      <nav className="navRow mnav" data-reveal="micro" style={{ left: r(ROW.left), top: r(443.9), width: r(ROW.width) }}>
        {socials.map((s) => (
          <span className="tab" key={s.label}>
            <a className="label tabLink" href={s.href} target="_blank" rel="noreferrer">{s.label}</a>
          </span>
        ))}
      </nav>

      <h2 className="mt m78" data-reveal="display" style={{ left: r(24), top: r(519.05) }}>Make Your</h2>
      <p className="mt m78" data-reveal="display" style={{ left: r(24), top: r(585.84) }}>Product</p>
      <p className="mt m90" data-reveal="display" style={{ left: r(24), top: r(644.64) }}>on Brand</p>

      {/* The bio runs past the bottom of the hero frame, as the design draws it. */}
      <p className="mt mcap11" data-reveal="micro" style={{ left: r(24), top: r(738.64) }}>About</p>
      <p className="mt mbody18 wrapText" data-reveal="body" style={{ left: r(24), top: r(734.64), width: r(285.8), textIndent: r(120) }}>
        {intro.lead}
        <span style={{ color: "rgba(76,60,53,0.5)" }}>{intro.quiet}</span>
        {intro.rest}
      </p>

      <a className="sr-only" href={`mailto:${email}`}>{email}</a>
    </section>
  );
}
