import { email, nav } from "@/lib/content";
import Tab from "../Tab";

/** The hero as drawn for 390px. Its own composition, not a reflow of desktop. */
export const WIDTH = 390;
export const HEIGHT = 812;

export default function HeroMobile() {
  return (
    <section className="msec">
      <p className="mt mi36" data-reveal="eyebrow" style={{ left: 59, top: 36, color: "var(--purple)" }}>(dict)</p>
      <h1 className="mt m78" data-reveal="display" style={{ left: 24, top: 85 }}>Interface</h1>
      <p className="mt m90" data-reveal="display" style={{ left: 88, top: 153 }}>Designer</p>

      <p className="mt mi36" data-reveal="eyebrow" style={{ left: 61.5, top: 239 }}>(that)</p>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/figma/mascot-eye.svg"
        alt=""
        aria-hidden
        data-reveal="mascot"
        style={{ position: "absolute", left: 114, top: 194, width: 163, height: 154.634 }}
      />

      <p className="mt mcap10" data-reveal="micro" style={{ left: 24, top: 366 }}>Go to</p>
      <nav className="navRow mnav" style={{ left: 124, top: 366, width: 242 }}>
        {nav.map((n) => (
          <Tab key={n.label} label={n.label} href={n.href} state={n.state} />
        ))}
      </nav>

      <h2 className="mt m78" data-reveal="display" style={{ left: 24, top: 409 }}>Make Your</h2>
      <p className="mt m78" data-reveal="display" style={{ left: 24, top: 476 }}>Product</p>
      <p className="mt m90" data-reveal="display" style={{ left: 24, top: 543, width: 285 }}>on Brand</p>

      <p className="mt mcap10" data-reveal="micro" style={{ left: 24, top: 633 }}>About</p>
      <p className="mt mbody16 wrapText" data-reveal="body" style={{ left: 24, top: 633, width: 266, textIndent: 100 }}>
        Dict <span style={{ color: "rgba(76,60,53,0.5)" }}>(aka Ngan)</span> is an UIUX Designer with
        huge love for clean visual, micro-interaction and user-centric product for end-users.
      </p>

      <a className="mt mi36" data-reveal="eyebrow" href={`mailto:${email}`} style={{ left: 195, top: 751, color: "var(--plum)" }}>
        (say hola!)
      </a>
    </section>
  );
}
