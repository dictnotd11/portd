import { intro } from "@/lib/content";
import { r } from "@/lib/px";

/** Showcase, as drawn for 390: the line, the billboard, and who wrote it. */
export default function ShowcaseMobile({ top }: { top: number }) {
  const y = (v: number) => r(v - 3041.91);
  return (
    <section data-section="m-showcase" className="msec" style={{ top: r(top), height: r(800) }}>
      <h2 className="mt m78" style={{ left: r(24), top: y(3114.31) }}>Make</h2>
      <p className="mt m90" style={{ left: r(184.3), top: y(3105.91) }}>Your</p>
      <p className="mt m78" style={{ left: r(24), top: y(3182.91) }}>Product</p>
      <p className="mt m90" style={{ left: r(46.77), top: y(3241.91) }}>on</p>
      <p className="mt m78" style={{ left: r(166.64), top: y(3250.31) }}>Brand</p>

      <span className="depthLayer" data-depth="-0.03">
      <div data-fig="mshot" style={{ position: "absolute", left: r(44.7), top: y(3311.2), width: r(300), height: r(317) }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img decoding="async" src="/figma/m-billboard.png" alt="Mooni billboard campaign" style={{ width: "100%", height: "100%", display: "block" }} />
      </div>
      </span>

      <p className="mt mcap11" style={{ left: r(24), top: y(3673.19) }}>About</p>
      <p className="mt mbody21 wrapText" style={{ left: r(24), top: y(3666.2), width: r(343.9), textIndent: r(120) }}>
        {intro.lead}
        <span style={{ opacity: 0.55 }}>{intro.quiet}</span>
        {intro.rest}
      </p>
    </section>
  );
}
