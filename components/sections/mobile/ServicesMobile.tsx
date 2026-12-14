import { services } from "@/lib/content";

import { r } from "@/lib/px";

/**
 * Services, as drawn for 390 — the headline and the two notes — and then the
 * three services themselves.
 *
 * The frame says "Include (3) Focus Areas" and stops. On the desktop board
 * that line is answered by a track of three columns the page holds still for
 * while they run past; a phone has neither the width for a track nor a
 * pointer to make holding the page worth the reader's while, so the three
 * are stacked and read in the order the track would have brought them in.
 * Each keeps what its column has: its name, what it means, and its picture.
 */
const LIST = {
  top: 662,
  left: 24,
  width: 342,
  shot: 180,
  step: 354,
} as const;

/** The section is as tall as the frame draws it plus the list it carries. */
export const M_SERVICES_H = LIST.top + services.length * LIST.step + 40;

export default function ServicesMobile({ top }: { top: number }) {
  const y = (v: number) => r(v - 1560);
  return (
    <section id="m-services" data-section="m-services" className="msec" style={{ top: r(top), height: r(M_SERVICES_H) }}>
      <h2 className="mt m78" style={{ left: r(24), top: y(1584) }}>Client finds</h2>
      <p className="mt mcap11 wrapText" style={{ left: r(24), top: y(1643.8), width: r(44) }}>Freelance from 2024</p>
      <p className="mt m90" style={{ left: r(71.33), top: y(1646.8) }}>Me For</p>
      <p className="mt m78" style={{ left: r(110.23), top: y(1716.8) }}>Services</p>
      <p className="mt m37i" style={{ left: r(242.73), top: y(1790.6) }}>(such as)</p>

      <p className="mt mcap11" style={{ left: r(24), top: y(2022.59) }}>Currently,</p>
      <p className="mt mbody14 wrapText" style={{ left: r(24), top: y(2018.6), width: r(342), textIndent: r(120) }}>
        I am pursuing a Master&apos;s degree in Applied Fine Arts at Van Lang University, right
        after graduation. Based in Graphic Design, loving tech solution so much that bridge me
        to an UI/UX Designer.
      </p>

      <p className="mt mcap11 wrapText" style={{ left: r(24), top: y(2149.97), width: r(60) }}>Include (3) Focus Areas</p>
      <p className="mt mcap11 wrapText" style={{ left: r(232), top: y(2149.97), width: r(134) }}>
        Combining creativity with data-driven insights to develop engaging digital products.
      </p>

      {services.map((s, i) => (
        <div
          key={`${s.title}-${i}`}
          className="msvc"
          style={{ left: r(LIST.left), top: r(LIST.top + i * LIST.step), width: r(LIST.width) }}
        >
          <p className="mcap11" style={{ margin: 0 }}>Service ({i + 1})</p>
          <p className="m24 wrapText" style={{ margin: 0, width: r(LIST.width) }}>{s.title}</p>
          <p className="mbody14 wrapText" style={{ margin: 0, width: r(LIST.width) }}>{s.body}</p>
          <div data-fig={`msvc-${i}`} style={{ width: r(LIST.width), height: r(LIST.shot), overflow: "hidden" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.image} alt={s.alt} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
        </div>
      ))}
    </section>
  );
}
