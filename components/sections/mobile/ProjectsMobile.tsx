import { works } from "@/lib/content";

import Roll from "@/components/Roll";
import { r } from "@/lib/px";

/**
 * Projects, as drawn for 390 — and then the projects themselves.
 *
 * The frame stops at the headline. The desktop board answers it with a reel
 * of six running past a fixed slot, which is a gesture for a pointer and a
 * wide screen: on a phone the same six are a list you scroll, which is the
 * thing the phone is already doing. So the reel is transposed rather than
 * shrunk — each project keeps exactly what the desktop row gives it (the
 * year, what it is, its name, its picture and the way in) in the order a
 * narrow column reads them.
 */
const LIST = {
  /** where the list starts under the headline, inside the section */
  top: 372,
  left: 24,
  width: 342,
  /** the picture that leads each row */
  shot: { w: 110, h: 96 },
  gap: 18,
  /** one row, and the air after it */
  row: 108,
  step: 138,
} as const;

const TEXT = LIST.width - LIST.shot.w - LIST.gap;

/** The section is as tall as its headline plus the list it now carries. */
export const M_PROJECTS_H =
  LIST.top + works.length * LIST.step - (LIST.step - LIST.row) + 64;

export default function ProjectsMobile({ top }: { top: number }) {
  const y = (v: number) => r(v - 2340);
  return (
    <section id="m-works" data-section="m-projects" className="msec" style={{ top: r(top), height: r(M_PROJECTS_H) }}>
      <p className="mt m37i" style={{ left: r(24), top: y(2359) }}>(works)</p>
      <h2 className="mt m78" style={{ left: r(24), top: y(2432) }}>8+ Projects</h2>
      <p className="mt m78" style={{ left: r(24), top: y(2506.8) }}>Websites</p>
      <p className="mt m90" style={{ left: r(24), top: y(2571.59) }}>and</p>
      <p className="mt m78" style={{ left: r(164.3), top: y(2580) }}>Apps</p>

      {works.map((w, i) => (
        <div
          key={w.title}
          className="mrow"
          style={{ left: r(LIST.left), top: r(LIST.top + i * LIST.step), width: r(LIST.width), height: r(LIST.row) }}
        >
          <div data-fig={`mwork-${i}`} style={{ width: r(LIST.shot.w), height: r(LIST.shot.h), flex: "none", overflow: "hidden" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={w.image} alt={w.title} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
          </div>
          <div style={{ width: r(TEXT), display: "flex", flexDirection: "column", gap: r(7) }}>
            <p className="mcap11" style={{ margin: 0 }}>{w.year} · {w.kind}</p>
            <p className="m24 wrapText" style={{ margin: 0, width: r(TEXT) }}>{w.title}</p>
            {/* A project with no case study yet is not a link: an href of "#"
                would send the reader back to the top of the board. */}
            {w.href && w.href !== "#"
              ? <a className="mproj" href={w.href}><Roll>VIEW</Roll></a>
              : <span className="mproj" aria-hidden>VIEW</span>}
          </div>
        </div>
      ))}
    </section>
  );
}
