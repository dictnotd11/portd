import { works } from "@/lib/content";

import { HEIGHTS } from "./meta";
import { r } from "@/lib/px";

const HEIGHT = HEIGHTS.works;

export default function Works({ top }: { top: number }) {
  return (
    <section id="works" data-section="works" className="sec clip" style={{ top: r(top), height: r(HEIGHT) }}>
      <p className="t d60 d60i" style={{ left: r(64), top: r(176) }}>(works)</p>
      <h2 className="t d140" style={{ left: r(506), top: r(176) }}>8+ Projects</h2>
      <p className="t d140" style={{ left: r(361), top: r(292) }}>Most</p>
      <p className="t d160" style={{ left: r(643), top: r(295) }}>Works</p>
      <p className="t d60 d60i" style={{ left: r(287), top: r(408) }}>(are)</p>
      <p className="t d140" style={{ left: r(506), top: r(408) }}>Website Design</p>
      <p className="t d160" style={{ left: r(287), top: r(524) }}>and</p>
      <p className="t d140" style={{ left: r(521), top: r(521) }}>Mobile Apps</p>

      <div data-band="70" style={{
        position: "absolute", left: r(720.25), top: r(326), transform: "translateX(-50%)",
        display: "flex", gap: r(420), alignItems: "center",
      }}>
        {[
          { w: 215.232, h: 120.057 },
          { w: 266.68, h: 148.755 },
          { w: 215.232, h: 120.057 },
        ].map((d, i) => (
          <div key={i} style={{ width: r(d.w), height: r(d.h), overflow: "hidden", flex: "none" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/figma/work-wide.png" alt="" aria-hidden style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
        ))}
      </div>

      {works.map((w, i) => (
        <div key={i} data-row style={{ position: "absolute", left: r(287), top: r(697 + i * 140), display: "flex", gap: r(98), alignItems: "center" }}>
          <p className="cap12" style={{ margin: 0, fontSize: r(20), letterSpacing: r(-1), color: "#000" }}>{w.year}</p>
          <div style={{ width: r(311), display: "flex", flexDirection: "column", gap: r(10) }}>
            <p style={{ margin: 0, fontSize: r(20), lineHeight: 0.7, letterSpacing: r(-1), color: "#000" }}>{w.kind}</p>
            <p style={{ margin: 0, fontSize: r(32), lineHeight: 0.9, letterSpacing: r(-0.64), color: "var(--ink)", textWrap: "pretty" }}>
              {w.title}
            </p>
          </div>
          <div style={{ width: r(105), height: r(96), overflow: "hidden", flex: "none" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={w.image} alt={w.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
          <a className="label" href={w.href}>VIEW</a>
        </div>
      ))}
    </section>
  );
}
