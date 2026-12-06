import { works } from "@/lib/content";

import { HEIGHTS } from "./meta";

const HEIGHT = HEIGHTS.works;

export default function Works({ top }: { top: number }) {
  return (
    <section id="works" className="sec clip" style={{ top, height: HEIGHT }}>
      <p className="t d60 d60i" style={{ left: 64, top: 176 }}>(works)</p>
      <h2 className="t d140" style={{ left: 506, top: 176 }}>8+ Projects</h2>
      <p className="t d140" style={{ left: 361, top: 292 }}>Most</p>
      <p className="t d160" style={{ left: 643, top: 295 }}>Works</p>
      <p className="t d60 d60i" style={{ left: 287, top: 408 }}>(are)</p>
      <p className="t d140" style={{ left: 506, top: 408 }}>Website Design</p>
      <p className="t d160" style={{ left: 287, top: 524 }}>and</p>
      <p className="t d140" style={{ left: 521, top: 521 }}>Mobile Apps</p>

      <div style={{
        position: "absolute", left: 720.25, top: 326, transform: "translateX(-50%)",
        display: "flex", gap: 420, alignItems: "center",
      }}>
        {[
          { w: 215.232, h: 120.057 },
          { w: 266.68, h: 148.755 },
          { w: 215.232, h: 120.057 },
        ].map((d, i) => (
          <div key={i} style={{ width: d.w, height: d.h, overflow: "hidden", flex: "none" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/figma/work-wide.png" alt="" aria-hidden style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
        ))}
      </div>

      {works.map((w, i) => (
        <div key={i} style={{ position: "absolute", left: 287, top: 697 + i * 140, display: "flex", gap: 98, alignItems: "center" }}>
          <p className="cap12" style={{ margin: 0, fontSize: 20, letterSpacing: "-1px", color: "#000" }}>{w.year}</p>
          <div style={{ width: 311, display: "flex", flexDirection: "column", gap: 10 }}>
            <p style={{ margin: 0, fontSize: 20, lineHeight: 0.7, letterSpacing: "-1px", color: "#000" }}>{w.kind}</p>
            <p style={{ margin: 0, fontSize: 32, lineHeight: 0.9, letterSpacing: "-0.64px", color: "var(--ink)", textWrap: "pretty" }}>
              {w.title}
            </p>
          </div>
          <div style={{ width: 105, height: 96, overflow: "hidden", flex: "none" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={w.image} alt={w.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
          <a className="label" href={w.href}>VIEW</a>
        </div>
      ))}
    </section>
  );
}
