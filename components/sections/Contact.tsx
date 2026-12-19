import { bio, email, socials, zalo } from "@/lib/content";

import RedButton from "../RedButton";

import { HEIGHTS } from "./meta";
import { r } from "@/lib/px";

const HEIGHT = HEIGHTS.contact;

export default function Contact({ top }: { top: number }) {
  return (
    <section id="contact" data-section="contact" className="sec" style={{ top: r(top), height: r(HEIGHT), left: r(-1), width: r(1441) }}>
      <h2 className="t d140" style={{ left: r(65), top: r(134) }}>This could be a</h2>
      <p className="t d160" style={{ left: r(315), top: r(253) }}>GoodBye</p>
      <p className="t d140" style={{ left: r(206), top: r(370) }}>A Chance</p>
      <p className="t d60 d60i" style={{ left: r(87), top: r(427) }}>(or)</p>
      <p className="t d160" style={{ left: r(315), top: r(493) }}>For Us</p>
      <p className="t d140" style={{ left: r(677), top: r(490) }}>to say</p>
      <p className="t d60 d60i" style={{ left: r(1172), top: r(493) }}>(hola!)</p>

      {/* contact card. It rides a parallax layer of its own, the same way the
          photograph does in About and the note card does on the mobile board:
          the drift is never written on the card itself, which is placed with
          translate(-50%, -50%) and would be dropped half its own height by a
          transform tween landing on top of that. */}
      <span className="depthLayer" data-depth="-0.04">
      <div data-card data-from="right" data-block="card" style={{
        position: "absolute", left: r(999.5175), top: r(312.9065), width: r(474),
        transform: "translate(-50%, -50%) rotate(3.3deg)",
      }}>
        {/* The plane the pointer turns. It is a layer of its own because the
            card itself is placed with translate(-50%, -50%) and a rotation of
            the design's own: a tilt written on top of that would take the
            placement with it and drop the card half its height. */}
        <div data-tilt style={{
          display: "flex", flexDirection: "column", gap: r(24), alignItems: "flex-end",
        }}>
        <p className="label" style={{ margin: 0, width: "100%", textAlign: "right" }}>contact</p>
        <div style={{
          width: "100%", background: "var(--color-cream)", color: "var(--color-maroon)", overflow: "hidden",
          display: "flex", gap: r(81), alignItems: "flex-start", padding: `${r(26)} ${r(23)}`,
        }}>
          <p className="cap12" style={{ margin: 0, color: "var(--color-maroon)" }}>This is my core</p>
          <div style={{ width: r(260), display: "flex", flexDirection: "column", gap: r(32) }}>
            <a href={`mailto:${email}`} data-field="site.email" className="h40" style={{ display: "flex", flexDirection: "column", gap: r(8) }}>
              <span>ngannguyen11</span>
              <span>.design@</span>
            </a>
            {/* The width is the design's and must be stated: as a flex item
                with no width of its own it collapses to its longest word the
                moment the reveal measures it. */}
            <p className="b16" data-field="site.bio" style={{ margin: 0, width: r(260) }}>{bio}</p>
          </div>
        </div>
        </div>
      </div>
      </span>

      <p className="t cap12" data-block="links" style={{ left: r(65), top: r(643.5) }}>Go to</p>
      <div className="navRow" data-block="links" style={{ left: r(286), top: r(636), width: r(537) }}>
        {socials.map((s, i) => (
          <span key={s.label} data-field="site.socials.label site.socials.href" data-item={i} style={{ flex: "none", width: r(171) }}>
            <RedButton href={s.href} external>{s.label}</RedButton>
          </span>
        ))}
      </div>
      <p className="t cap12" data-block="links" data-field="site.zalo" style={{ left: r(1062), top: r(643.5) }}>{zalo}</p>
    </section>
  );
}
