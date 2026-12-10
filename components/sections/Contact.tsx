import { bio, email, socials, zalo } from "@/lib/content";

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

      {/* small mascot */}
      <div data-fig="mascot" style={{ position: "absolute", left: r(87), top: r(260), width: r(89), height: r(82.294), transform: "rotate(180deg) scaleY(-1)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/figma/mascot.svg" alt="" aria-hidden
          style={{ position: "absolute", left: 0, top: 0, width: r(89), height: r(119.81) }} />
      </div>
      <div style={{ position: "absolute", left: r(117), top: r(267), width: r(40), height: r(46), transform: "rotate(180deg) scaleY(-1)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/figma/eye.svg" alt="" aria-hidden style={{ width: "100%", height: "100%" }} />
      </div>

      {/* contact card */}
      <div data-card data-from="right" style={{
        position: "absolute", left: r(999.5175), top: r(312.9065), width: r(474),
        transform: "translate(-50%, -50%) rotate(3.3deg)",
        display: "flex", flexDirection: "column", gap: r(24), alignItems: "flex-end",
      }}>
        <p className="label" style={{ margin: 0, width: "100%", textAlign: "right" }}>contact</p>
        <div style={{
          width: "100%", background: "var(--cream)", color: "var(--maroon)", overflow: "hidden",
          display: "flex", gap: r(81), alignItems: "flex-start", padding: `${r(26)} ${r(23)}`,
        }}>
          <p className="cap12" style={{ margin: 0, color: "var(--maroon)" }}>This is my core</p>
          <div style={{ width: r(260), display: "flex", flexDirection: "column", gap: r(32) }}>
            <a href={`mailto:${email}`} className="h40" style={{ display: "flex", flexDirection: "column", gap: r(8) }}>
              <span>ngannguyen11</span>
              <span>.design@</span>
            </a>
            <p className="b16" style={{ margin: 0, textWrap: "pretty" }}>{bio}</p>
          </div>
        </div>
      </div>

      <p className="t cap12" style={{ left: r(65), top: r(640) }}>Go to</p>
      <div className="navRow" style={{ left: r(286), top: r(636), width: r(537) }}>
        {socials.map((s) => (
          <span key={s.label} style={{ flex: "none", width: r(171) }}>
            <a className="label" href={s.href} target="_blank" rel="noreferrer">{s.label}</a>
          </span>
        ))}
      </div>
      <p className="t cap12" style={{ left: r(1062), top: r(640) }}>{zalo}</p>
    </section>
  );
}
