import RedButton from "@/components/RedButton";
import { r } from "@/lib/px";

/**
 * About, as drawn for 390.
 *
 * The photograph is exported with its tilt already in it and transparent
 * corners around it — the frame holds an upright window and the lean lives
 * in the picture — so it is placed flat at the window the frame draws and
 * nothing is rotated here. The display runs behind it: "just" is all but
 * covered and only "st" shows, which is the frame's own composition.
 */
/**
 * The window and the picture in it.
 *
 * The frame's own numbers are the bounding boxes of leaning nodes, which is
 * not what a flat window wants, so these are fitted to the render instead:
 * the picture's ink lands on the frame's ink to within a pixel or two.
 */
const SHOT = {
  x: 67.5, y: 1014.2 - 780, w: 256.8, h: 208.1,
  ix: -11.27, iy: -8.69, iw: 282.1, ih: 228.5,
} as const;

export default function AboutMobile({ top }: { top: number }) {
  const y = (v: number) => r(v - 780);
  return (
    <section id="m-about" data-section="m-about" className="msec" style={{ top: r(top), height: r(780) }}>
      <p className="mt mcap11" style={{ left: r(24), top: y(844) }}>(DictnotD)</p>
      <p className="mt mcap11" style={{ left: r(288.14), top: y(844) }}>(aka NganNguyen)</p>

      <p className="mt m37" style={{ left: r(24), top: y(892.8) }}>Greeting,</p>
      <p className="mt m37i" style={{ left: r(186.02), top: y(892.8) }}>(hello)</p>

      <h2 className="mt m78" style={{ left: r(24), top: y(952.8) }}>This is</h2>
      <p className="mt m90" style={{ left: r(24), top: y(1011.79) }}>Me</p>
      <p className="mt m78" style={{ left: r(266.16), top: y(1134.83) }}>just</p>
      <p className="mt m78" style={{ left: r(66.39), top: y(1202.83) }}>graduated</p>

      <span className="depthLayer" data-depth="-0.035">
      <div
        data-fig="mphoto"
        data-still
        style={{ position: "absolute", left: r(SHOT.x), top: r(SHOT.y), width: r(SHOT.w), height: r(SHOT.h), overflow: "hidden" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img decoding="async"
          src="/figma/m-photo.png"
          alt="Dict at her graduation"
          style={{ position: "absolute", left: r(SHOT.ix), top: r(SHOT.iy), width: r(SHOT.iw), height: r(SHOT.ih), display: "block" }}
        />
      </div>
      </span>

      <p className="mt mcap11" style={{ left: r(114), top: y(1299.82) }}>Currently,</p>
      <p className="mt mbody16 wrapText" style={{ left: r(114), top: y(1296.4), width: r(251.9), textIndent: r(100) }}>
        I am pursuing a Master&apos;s degree in Applied Fine Arts at Van Lang University, right
        after graduation. Based in Graphic Design, loving tech solution so much that bridge me
        to an UI/UX Designer.
      </p>

      <p className="mt mcap11" style={{ left: r(24), top: y(1445.46) }}>View detail</p>
      <RedButton className="mt" style={{ left: r(107.66), top: y(1444.3) }}>GRADUATION PROJECT</RedButton>
      <p className="mt mcap11" style={{ left: r(304.77), top: y(1445.46) }}>(Grade 3.48/4)</p>
    </section>
  );
}
