import { r } from "@/lib/px";

/** Projects, as drawn for 390: the count and what they are. */
export default function ProjectsMobile({ top }: { top: number }) {
  const y = (v: number) => r(v - 2340);
  return (
    <section id="m-works" data-section="m-projects" className="msec" style={{ top: r(top), height: r(701.91) }}>
      <p className="mt m37i" style={{ left: r(24), top: y(2359) }}>(works)</p>
      <h2 className="mt m78" style={{ left: r(24), top: y(2432) }}>8+ Projects</h2>
      <p className="mt m78" style={{ left: r(24), top: y(2506.8) }}>Websites</p>
      <p className="mt m90" style={{ left: r(24), top: y(2571.59) }}>and</p>
      <p className="mt m78" style={{ left: r(164.3), top: y(2580) }}>Apps</p>
    </section>
  );
}
