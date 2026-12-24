import RedButton from "@/components/RedButton";
import { Picture } from "@/components/Picture";
import { about, bio, graduation, words } from "@/lib/content";
import { r } from "@/lib/px";
import { capTopAt } from "@/lib/capline";

/**
 * About, as drawn for 390.
 *
 * The photograph is the desktop's card at a little over half the size: the
 * same 491 x 371 picture leaning the same 8.14 degrees, drawn from the same
 * export and cut by the same outline. The display runs behind it. The frame
 * had "Me" half hidden and only "st" of "just" showing; the owner opened it up
 * (2026-12-22): the card moved PHOTO_DOWN lower and "just", "graduated" and
 * all below SPREAD lower, so about 80% of "Me" and 70% of "just" show and the
 * section is SPREAD taller.
 *
 * It used to be the phone frame's own export shown through an upright window
 * a little smaller than the picture. The export is the leaning card on a
 * flat grey ground, and the window cut the card's four corners off.
 */
const K = 258.5 / 491;
/** Owner, 2026-12-22: the card a little lower, the words after "Me" lower still. */
const PHOTO_DOWN = 23;
const SPREAD = 73;
/** The section's height on the phone: the frame's 780 plus the spread. */
export const M_ABOUT_H = 780 + SPREAD;
const COS = Math.cos((8.14 * Math.PI) / 180);
const SIN = Math.sin((8.14 * Math.PI) / 180);
/** The leaning card's bounding box, centred where the frame puts the card. */
const SHOT = (() => {
  const w = (491 * COS + 371 * SIN) * K;
  const h = (491 * SIN + 371 * COS) * K;
  const cx = 197.28, cy = 339.76 + PHOTO_DOWN;
  return { x: cx - w / 2, y: cy - h / 2, w, h };
})();
/** The card's outline as a share of that box — the desktop's, see About.tsx. */
const CLIP = `polygon(0.0% 15.917%, 90.247% 0.0%, 100.0% 84.083%, 9.753% 100.0%)`;

export default function AboutMobile({ top }: { top: number }) {
  const y = (v: number) => r(v - 780);
  /** Below "Me": moved down by the spread. */
  const yb = (v: number) => y(v + SPREAD);
  return (
    <section id="m-about" data-section="m-about" className="msec" style={{ top: r(top), height: r(M_ABOUT_H) }}>
      <p className="mt mcap11" style={{ left: r(24), top: y(844) }} data-field="about.headline.cap1">{words.about.headline.cap1}</p>
      <p className="mt mcap11" style={{ left: r(283.14), top: y(844) }} data-field="about.headline.cap2">{words.about.headline.cap2}</p>

      <p className="mt m37" style={{ left: r(24), top: y(892.8) }} data-field="about.headline.small1">{words.about.headline.small1}</p>
      <p className="mt m37i" style={{ left: r(186.02), top: y(892.8) }} data-field="about.headline.small2">{words.about.headline.small2}</p>

      <h2 className="mt m78" style={{ left: r(24), top: y(952.8) }} data-field="about.headline.big1">{words.about.headline.big1}</h2>
      <p className="mt m90" style={{ left: r(24), top: y(1011.79) }} data-field="about.headline.big2">{words.about.headline.big2}</p>
      <p className="mt m78" style={{ left: r(266.16), top: yb(1134.83) }} data-field="about.headline.big3">{words.about.headline.big3}</p>
      <p className="mt m78" style={{ left: r(66.39), top: yb(1202.83) }} data-field="about.headline.big4">{words.about.headline.big4.replace(/,$/, "")}</p>

      <span className="depthLayer" data-depth="-0.035">
      <div
        data-fig="mphoto"
        data-block="photo"
        data-still
        style={{ position: "absolute", left: r(SHOT.x), top: r(SHOT.y), width: r(SHOT.w), height: r(SHOT.h) }}
      >
        {/* The plane a finger tilts, carrying the outline so it turns with it. */}
        <div data-tilt style={{ width: "100%", height: "100%", clipPath: CLIP }}>
          <Picture src={about.photo} sizes="min(73vw, 380px)" alt={about.photoAlt} data-field="about.photo about.photoAlt"
            style={{ width: "100%", height: "100%", display: "block" }} />
        </div>
      </div>
      </span>

      <p className="mt mcap11" data-block="bio" style={{ left: r(107.66), top: capTopAt("phone", 1296.4 + SPREAD, 780, "mbody16", "mcap11") }} data-field="site.captions.currently">{words.site.captions.currently}</p>
      <p className="mt mbody16 wrapText" data-block="bio" data-field="site.bio" style={{ left: r(107.66), top: yb(1296.4), width: r(259), textIndent: r(100) }}>
        {bio}
      </p>

      <p className="mt mcap11" data-block="button" style={{ left: r(24), top: yb(1445.46) }} data-field="about.button.cap">{words.about.button.cap}</p>
      <RedButton {...graduation} field="about.button.label about.button.project" track="GRADUATION PROJECT" className="mt" block="button" style={{ left: r(107.66), top: yb(1444.3) }}>{words.about.button.label.replace(/\s+/g, " ").toUpperCase()}</RedButton>
      <p className="mt mcap11" data-block="button" style={{ left: r(300.9), top: yb(1445.46) }} data-field="about.button.grade">{words.about.button.grade}</p>
    </section>
  );
}
