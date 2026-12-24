import { Picture } from "@/components/Picture";
import { about, bio, graduation, words } from "@/lib/content";
import RedButton from "../RedButton";

import { HEIGHTS } from "./meta";
import { r } from "@/lib/px";
import { capTop } from "@/lib/capline";

const HEIGHT = HEIGHTS.about;

/**
 * The photo. The frame holds it in a 491 x 371 window centred on
 * (349.2935, 446.3945) and tilted -8.14 degrees, with the picture itself a
 * little larger than the window so the tilt never shows an edge. Measured
 * back off the frame: the card really is 491 x 371 at that angle.
 *
 * Positioned by its corner rather than with translate(-50%, -50%): a
 * transform tween on top of a percentage translate loses the centring and
 * drops the card half its own size.
 */
const CARD = { w: 491, h: 371, deg: 8.14, cx: 349.2935, cy: 446.3945 };
const COS = Math.cos((CARD.deg * Math.PI) / 180);
const SIN = Math.sin((CARD.deg * Math.PI) / 180);
/**
 * The export already holds the tilt: its opaque area is a leaning
 * parallelogram with transparent wedges at the sides, not a plain rectangle.
 * So the page draws it flat, at the size of the tilted card's bounding box -
 * rotating it again here tilts the picture twice.
 */
const SHOT = { w: CARD.w * COS + CARD.h * SIN, h: CARD.w * SIN + CARD.h * COS };
/**
 * The frame's own outline: the four corners of the 491 x 371 card at -8.14
 * degrees, as a share of that bounding box. The export's transparent wedges
 * are cut a little wider than the frame cuts them, so the page clips to the
 * frame rather than trusting the bitmap's alpha.
 *
 * The clip is laid on the plane that leans, not on the box around it. A clip
 * on the box is a fixed hole cut in the page: the plane turns inside it and
 * its corners go behind the edge, which is the corner that was being shaved
 * off whenever the pointer reached a corner of the picture. On the plane the
 * outline is part of what turns — the card leans, outline and all, and there
 * is nothing left for it to be cut against.
 */
const CLIP = `polygon(0.0% 15.917%, 90.247% 0.0%, 100.0% 84.083%, 9.753% 100.0%)`;

export default function About({ top }: { top: number }) {
  return (
    <section id="about" data-section="about" className="sec clip" style={{ top: r(top), height: r(HEIGHT) }}>
      <div style={{ position: "absolute", left: r(64), top: r(42), width: r(1312), display: "flex", justifyContent: "space-between" }}>
        <p className="cap12" style={{ margin: 0 }} data-field="about.headline.cap1">{words.about.headline.cap1}</p>
        <p className="cap12" style={{ margin: 0, textAlign: "right" }} data-field="about.headline.cap2">{words.about.headline.cap2}</p>
      </div>

      <p className="t d60" style={{ left: r(64), top: r(186) }} data-field="about.headline.small1">{words.about.headline.small1}</p>
      <p className="t d60 d60i" style={{ left: r(617), top: r(186) }} data-field="about.headline.small2">{words.about.headline.small2}</p>
      <h2 className="t d140" style={{ left: r(823), top: r(186) }} data-field="about.headline.big1">{words.about.headline.big1}</h2>
      <p className="t d160" style={{ left: r(1165), top: r(189) }} data-field="about.headline.big2">{words.about.headline.big2}</p>
      <p className="t d140" style={{ left: r(602), top: r(292) }} data-field="about.headline.big3 about.headline.big4">{`${words.about.headline.big3} ${words.about.headline.big4}`}</p>

      <span className="depthLayer" data-depth="-0.05">
      {/* data-still: the frame keeps the stacking and the parallax, but the
          picture is simply there when the section arrives — no wipe. */}
      <div data-fig="photo" data-block="photo" data-still style={{
        position: "absolute",
        left: r(CARD.cx - SHOT.w / 2), top: r(CARD.cy - SHOT.h / 2),
        width: r(SHOT.w), height: r(SHOT.h),
      }}>
        {/* The plane the pointer tilts. Its own layer so the parallax above
            can keep writing y without touching the rotation, and it carries
            the frame's outline so the outline turns with it. */}
        <div data-tilt style={{ width: "100%", height: "100%", clipPath: CLIP }}>
          <Picture src={about.photo} sizes="37.5vw" alt={about.photoAlt} data-field="about.photo about.photoAlt"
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
        <img decoding="async" src="/figma/arrow.svg" alt="" aria-hidden style={{ width: "100%", height: "100%" }} />
      </div>
      </span>

      <p className="t cap12" data-block="bio" style={{ left: r(839), top: capTop("desktop", 483, "b20", "cap12") }} data-field="site.captions.currently">{words.site.captions.currently}</p>
      <p className="t b20 wrapText indent" data-block="bio" data-field="site.bio" style={{ left: r(839), top: r(483), width: r(357) }}>{bio}</p>

      <RedButton {...graduation} field="about.button.label about.button.project" track="GRADUATION PROJECT" className="t" block="button" style={{ left: r(839), top: r(665) }}>
        {words.about.button.label.split("\n").map((line, i) => <span key={i} style={{ display: "block" }}>{line}</span>)}
      </RedButton>
      <p className="t cap12" data-block="button" style={{ left: r(728), top: r(669) }} data-field="about.button.cap">{words.about.button.cap}</p>
      <p className="t cap12" data-block="button" style={{ left: r(1171), top: r(669) }} data-field="about.button.grade">{words.about.button.grade}</p>
    </section>
  );
}
