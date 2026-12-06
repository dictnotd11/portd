import { bio } from "@/lib/content";

import { HEIGHTS } from "./meta";

const HEIGHT = HEIGHTS.about;

export default function About({ top }: { top: number }) {
  return (
    <section className="sec clip" style={{ top, height: HEIGHT }}>
      <div style={{ position: "absolute", left: 64, top: 42, width: 1312, display: "flex", justifyContent: "space-between" }}>
        <p className="cap12" style={{ margin: 0 }}>(DictnotD)</p>
        <p className="cap12" style={{ margin: 0, textAlign: "right" }}>(aka NganNguyen)</p>
      </div>

      <p className="t d60" style={{ left: 64, top: 186 }}>Greeting,</p>
      <p className="t d60 d60i" style={{ left: 617, top: 186 }}>(hello)</p>
      <h2 className="t d140" style={{ left: 823, top: 186 }}>This is</h2>
      <p className="t d160" style={{ left: 1165, top: 189 }}>Me</p>
      <p className="t d140" style={{ left: 602, top: 292 }}>just graduated,</p>

      {/* photo */}
      <div style={{
        position: "absolute", left: 349.2935, top: 446.3945, width: 491, height: 371,
        transform: "translate(-50%, -50%) rotate(-8.14deg)", background: "var(--paper)", overflow: "hidden",
      }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/figma/photo.png" alt="Ngan with family on graduation day"
          style={{ position: "absolute", left: "50%", top: "50%", width: 510, height: 510, transform: "translate(-50%, -50%)", objectFit: "cover" }} />
      </div>

      {/* mascot */}
      <div style={{
        position: "absolute", left: 463.701, top: 626.557, width: 279.868, height: 275.806,
        transform: "translate(-50%, -50%) rotate(-176.77deg) scaleY(-1)",
      }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/figma/mascot.svg" alt="" aria-hidden style={{ width: "100%", height: "100%" }} />
      </div>

      {/* arrow */}
      <div style={{
        position: "absolute", left: 682.968, top: 471.352, width: 34.552, height: 52.33,
        transform: "translate(-50%, -50%) rotate(-145.93deg) scaleY(-1)",
      }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/figma/arrow.svg" alt="" aria-hidden style={{ width: "100%", height: "100%" }} />
      </div>

      <p className="t cap12" style={{ left: 839, top: 483 }}>Currently,</p>
      <p className="t b20 wrapText indent" style={{ left: 839, top: 483, width: 357 }}>{bio}</p>

      <div className="t label" style={{ left: 839, top: 665 }}>
        <span style={{ display: "block" }}>graduation</span>
        <span style={{ display: "block" }}>project</span>
      </div>
      <p className="t cap12" style={{ left: 728, top: 669 }}>View detail</p>
      <p className="t cap12" style={{ left: 1171, top: 669 }}>(Grade 3.48/4)</p>
    </section>
  );
}
