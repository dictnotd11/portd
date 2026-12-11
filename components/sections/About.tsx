import { bio } from "@/lib/content";

import { HEIGHTS } from "./meta";
import { r } from "@/lib/px";

const HEIGHT = HEIGHTS.about;

/**
 * The photo card: 491 x 371, centred on (349.2935, 446.3945), tilted -8.14deg.
 * The bitmap is that card already rendered, so what the page needs is the
 * tilted card's bounding box.
 */
const CARD = { w: 491, h: 371, deg: 8.14, cx: 349.2935, cy: 446.3945 };
const COS = Math.cos((CARD.deg * Math.PI) / 180);
const SIN = Math.sin((CARD.deg * Math.PI) / 180);
const PHOTO = {
  cx: CARD.cx,
  cy: CARD.cy,
  w: CARD.w * COS + CARD.h * SIN,
  h: CARD.w * SIN + CARD.h * COS,
};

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

      {/*
        The photo. The export is the finished card - the tilt, the white border
        and the shadow are all baked into the bitmap - so it is drawn flat at
        the size of the tilted card's bounding box. Rotating it again here was
        tilting the picture twice, which is what pulled the faces out of place.
      */}
      <span className="depthLayer" data-depth="-0.05">
      <div data-fig="photo" style={{
        position: "absolute",
        left: r(PHOTO.cx - PHOTO.w / 2), top: r(PHOTO.cy - PHOTO.h / 2),
        width: r(PHOTO.w), height: r(PHOTO.h),
      }}>
        {/* The plane the pointer tilts. Its own layer so the parallax above
            can keep writing y without touching the rotation. */}
        <div data-tilt style={{ width: "100%", height: "100%" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/figma/photo.png" alt="Ngan with family on graduation day"
            style={{ width: "100%", height: "100%", display: "block" }} />
        </div>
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
