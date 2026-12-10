import { bio, services } from "@/lib/content";

import { HEIGHTS } from "./meta";
import { r } from "@/lib/px";

const HEIGHT = HEIGHTS.services;

export default function Services({ top }: { top: number }) {
  return (
    <section id="services" data-section="services" className="sec" style={{ top: r(top), height: r(HEIGHT) }}>
      <p className="t cap12" style={{ left: r(728), top: r(74.58), color: "#000" }}>Service</p>
      <h2 className="t d140" style={{ left: r(64), top: r(75) }}>Clients find</h2>
      <p className="t d160" style={{ left: r(265), top: r(203) }}>Me For</p>
      <p className="t d140" style={{ left: r(185), top: r(322) }}>Services</p>
      <p className="t d60 d60i" style={{ left: r(443), top: r(561) }}>(such as)</p>

      <div style={{ position: "absolute", left: r(839.04), top: r(75), width: r(260), display: "flex", flexDirection: "column", gap: r(32), color: "#000" }}>
        <p className="h40" style={{ margin: 0, textWrap: "pretty" }}>{services[0].title}</p>
        <p className="b16" style={{ margin: 0, textWrap: "pretty" }}>{services[0].body}</p>
      </div>
      <div data-echo style={{ position: "absolute", left: r(1282.04), top: r(75), width: r(260), opacity: 0.2, color: "#000" }}>
        <p className="h40" style={{ margin: 0, textWrap: "pretty" }}>{services[0].title}</p>
      </div>

      <span className="depthLayer" data-depth="-0.045">
      <div data-fig="shot" style={{ position: "absolute", left: r(839), top: r(360.99), width: r(279), height: r(242), overflow: "hidden" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/figma/work-tall.png" alt="Mooni billboard campaign" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </div>
      </span>

      <span className="depthLayer" data-depth="0.06">
      <div data-fig="mascot" style={{
        position: "absolute", left: r(271), top: r(612.403), width: r(280), height: r(264.806),
        transform: "translate(-50%, -50%) rotate(180deg) scaleY(-1)",
      }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/figma/mascot.svg" alt="" aria-hidden style={{ width: "100%", height: "100%" }} />
      </div>
      </span>

      <p className="t cap12" style={{ left: r(728), top: r(681) }}>Currently,</p>
      <p className="t b20 wrapText indent" style={{ left: r(728), top: r(681), width: r(427) }}>{bio}</p>
    </section>
  );
}
