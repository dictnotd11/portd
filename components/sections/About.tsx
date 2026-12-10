import { bio } from "@/lib/content";

import { HEIGHTS } from "./meta";
import { r } from "@/lib/px";

const HEIGHT = HEIGHTS.about;

export default function About({ top }: { top: number }) {
  return (
    <section data-section="about" className="sec clip" style={{ top: r(top), height: r(HEIGHT) }}>
      <div style={{ position: "absolute", left: r(64), top: r(42), width: r(1312), display: "flex", justifyContent: "space-between" }}>
        <p className="cap12" style={{ margin: 0 }}>(DictnotD)</p>
        <p className="cap12" style={{ margin: 0, textAlign: "right" }}>(aka NganNguyen)</p>
      </div>

      <p className="t d60" style={{ left: r(64), top: r(186) }}>Greeting,</p>
      <p className="t d60 d60i" style={{ left: r(617), top: r(186) }}>(hello)</p>
      <h2 className="t d140" style={{ left: r(823), top: r(186) }}>This is</h2>
      <p className="t d160" style={{ left: r(1165), top: r(189) }}>Me</p>
      <p className="t d140" style={{ left: r(602), top: r(292) }}>just graduated,</p>

      {/* photo */}
      <span className="depthLayer" data-depth="-0.05">
      <div data-fig="photo" style={{
        position: "absolute", left: r(349.2935), top: r(446.3945), width: r(491), height: r(371),
        transform: "translate(-50%, -50%) rotate(-8.14deg)", background: "var(--paper)", overflow: "hidden",
      }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/figma/photo.png" alt="Ngan with family on graduation day"
          // The export is already the crop Figma renders: 510 x 414, centred in
          // the 491 x 371 window. Forcing it into a 510 square was scaling the
          // picture up by a quarter and losing two of the four faces.
          style={{ position: "absolute", left: "50%", top: "50%", width: r(510), height: r(414), transform: "translate(-50%, -50%)" }} />
      </div>
      </span>

      {/* mascot */}
      <span className="depthLayer" data-depth="0.07">
      <div data-fig="mascot" style={{
        position: "absolute", left: r(463.701), top: r(626.557), width: r(279.868), height: r(275.806),
        transform: "translate(-50%, -50%) rotate(-176.77deg) scaleY(-1)",
      }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/figma/mascot.svg" alt="" aria-hidden style={{ width: "100%", height: "100%" }} />
      </div>
      </span>

      {/* arrow */}
      <span className="depthLayer" data-depth="0.03">
      <div data-fig="arrow" style={{
        position: "absolute", left: r(682.968), top: r(471.352), width: r(34.552), height: r(52.33),
        transform: "translate(-50%, -50%) rotate(-145.93deg) scaleY(-1)",
      }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/figma/arrow.svg" alt="" aria-hidden style={{ width: "100%", height: "100%" }} />
      </div>
      </span>

      <p className="t cap12" style={{ left: r(839), top: r(483) }}>Currently,</p>
      <p className="t b20 wrapText indent" style={{ left: r(839), top: r(483), width: r(357) }}>{bio}</p>

      <div className="t label" style={{ left: r(839), top: r(665) }}>
        <span style={{ display: "block" }}>graduation</span>
        <span style={{ display: "block" }}>project</span>
      </div>
      <p className="t cap12" style={{ left: r(728), top: r(669) }}>View detail</p>
      <p className="t cap12" style={{ left: r(1171), top: r(669) }}>(Grade 3.48/4)</p>
    </section>
  );
}
