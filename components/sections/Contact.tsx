import { bio, email, socials, zalo } from "@/lib/content";

import { HEIGHTS } from "./meta";

const HEIGHT = HEIGHTS.contact;

export default function Contact({ top }: { top: number }) {
  return (
    <section id="contact" className="sec" style={{ top, height: HEIGHT, left: -1, width: 1441 }}>
      <h2 className="t d140" style={{ left: 65, top: 134 }}>This could be a</h2>
      <p className="t d160" style={{ left: 315, top: 253 }}>GoodBye</p>
      <p className="t d140" style={{ left: 206, top: 370 }}>A Chance</p>
      <p className="t d60 d60i" style={{ left: 87, top: 427 }}>(or)</p>
      <p className="t d160" style={{ left: 315, top: 493 }}>For Us</p>
      <p className="t d140" style={{ left: 677, top: 490 }}>to say</p>
      <p className="t d60 d60i" style={{ left: 1172, top: 493 }}>(hola!)</p>

      {/* small mascot */}
      <div style={{ position: "absolute", left: 87, top: 260, width: 89, height: 82.294, transform: "rotate(180deg) scaleY(-1)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/figma/mascot.svg" alt="" aria-hidden
          style={{ position: "absolute", left: 0, top: 0, width: 89, height: 119.81 }} />
      </div>
      <div style={{ position: "absolute", left: 117, top: 267, width: 40, height: 46, transform: "rotate(180deg) scaleY(-1)" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/figma/eye.svg" alt="" aria-hidden style={{ width: "100%", height: "100%" }} />
      </div>

      {/* contact card */}
      <div style={{
        position: "absolute", left: 999.5175, top: 312.9065, width: 474,
        transform: "translate(-50%, -50%) rotate(3.3deg)",
        display: "flex", flexDirection: "column", gap: 24, alignItems: "flex-end",
      }}>
        <p className="label" style={{ margin: 0, width: "100%", textAlign: "right" }}>contact</p>
        <div style={{
          width: "100%", background: "var(--cream)", color: "var(--maroon)", overflow: "hidden",
          display: "flex", gap: 81, alignItems: "flex-start", padding: "26px 23px",
        }}>
          <p className="cap12" style={{ margin: 0, color: "var(--maroon)" }}>This is my core</p>
          <div style={{ width: 260, display: "flex", flexDirection: "column", gap: 32 }}>
            <a href={`mailto:${email}`} className="h40" style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              <span>ngannguyen11</span>
              <span>.design@</span>
            </a>
            <p className="b16" style={{ margin: 0, textWrap: "pretty" }}>{bio}</p>
          </div>
        </div>
      </div>

      <p className="t cap12" style={{ left: 65, top: 640 }}>Go to</p>
      <div className="navRow" style={{ left: 286, top: 636, width: 537 }}>
        {socials.map((s) => (
          <span key={s.label} style={{ flex: "none", width: 171 }}>
            <a className="label" href={s.href} target="_blank" rel="noreferrer">{s.label}</a>
          </span>
        ))}
      </div>
      <p className="t cap12" style={{ left: 1062, top: 640 }}>{zalo}</p>
    </section>
  );
}
