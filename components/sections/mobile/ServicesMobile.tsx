import { r } from "@/lib/px";

/** Services, as drawn for 390: the headline and two notes, nothing else. */
export default function ServicesMobile({ top }: { top: number }) {
  const y = (v: number) => r(v - 1560);
  return (
    <section id="m-services" data-section="m-services" className="msec" style={{ top: r(top), height: r(780) }}>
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
    </section>
  );
}
