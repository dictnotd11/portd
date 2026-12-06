import { bio, services } from "@/lib/content";

import { HEIGHTS } from "./meta";

const HEIGHT = HEIGHTS.services;

export default function Services({ top }: { top: number }) {
  return (
    <section id="services" className="sec" style={{ top, height: HEIGHT }}>
      <p className="t cap12" style={{ left: 728, top: 74.58, color: "#000" }}>Service</p>
      <h2 className="t d140" style={{ left: 64, top: 75 }}>Clients find</h2>
      <p className="t d160" style={{ left: 265, top: 203 }}>Me For</p>
      <p className="t d140" style={{ left: 185, top: 322 }}>Services</p>
      <p className="t d60 d60i" style={{ left: 443, top: 561 }}>(such as)</p>

      <div style={{ position: "absolute", left: 839.04, top: 75, width: 260, display: "flex", flexDirection: "column", gap: 32, color: "#000" }}>
        <p className="h40" style={{ margin: 0, textWrap: "pretty" }}>{services[0].title}</p>
        <p className="b16" style={{ margin: 0, textWrap: "pretty" }}>{services[0].body}</p>
      </div>
      <div style={{ position: "absolute", left: 1282.04, top: 75, width: 260, opacity: 0.2, color: "#000" }}>
        <p className="h40" style={{ margin: 0, textWrap: "pretty" }}>{services[0].title}</p>
      </div>

      <div style={{ position: "absolute", left: 839, top: 360.99, width: 279, height: 242, overflow: "hidden" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/figma/work-tall.png" alt="Mooni billboard campaign" style={{ width: "100%", height: "100%", objectFit: "cover" }} />
      </div>

      <div style={{
        position: "absolute", left: 271, top: 612.403, width: 280, height: 264.806,
        transform: "translate(-50%, -50%) rotate(180deg) scaleY(-1)",
      }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/figma/mascot.svg" alt="" aria-hidden style={{ width: "100%", height: "100%" }} />
      </div>

      <p className="t cap12" style={{ left: 728, top: 681 }}>Currently,</p>
      <p className="t b20 wrapText indent" style={{ left: 728, top: 681, width: 427 }}>{bio}</p>
    </section>
  );
}
