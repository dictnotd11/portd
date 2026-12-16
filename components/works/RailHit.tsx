import { works } from "@/lib/content";
import { DEFAULT_TUNING } from "@/lib/posterTuning";
import { sheetAt } from "@/lib/posters";
import type { RailPath } from "@/lib/rail";
import { r } from "@/lib/px";

/**
 * What the reader can press: the sheet in the middle slot.
 *
 * The deck is drawn on a canvas that lets the pointer through, so the press
 * is a plain box over where the middle sheet rests, carrying whichever
 * project is there. A project with no case study yet is not a link, as
 * everywhere else on the site: an href of "#" would only send the reader to
 * the top of the page.
 *
 * Every project is also listed for a screen reader, in order, each with its
 * link where it has one.
 */
export default function RailHit({ path, index }: { path: RailPath; index: number }) {
  const at = path.slots.current;
  const s = sheetAt(at, 0, 0, 0, DEFAULT_TUNING);
  const pad = 24 * at.scale;
  const box = { left: s.x + pad, top: s.y + pad, width: s.w - 2 * pad, height: s.h - 2 * pad };
  const wk = works[index] ?? works[0];
  const style: React.CSSProperties = {
    position: "absolute",
    left: r(box.left),
    top: r(box.top),
    width: r(box.width),
    height: r(box.height),
  };
  return (
    <>
      {wk && wk.href && wk.href !== "#" ? (
        <a className="railHit" data-block="posters" data-work={index} href={wk.href} data-click={`VIEW · ${wk.title}`} aria-label={wk.title} style={style} />
      ) : (
        <span className="railHit" data-block="posters" data-work={index} aria-hidden style={style} />
      )}
      <ol className="sr-only">
        {works.map((w) => (
          <li key={w.title}>{w.href && w.href !== "#" ? <a href={w.href}>{w.title}</a> : w.title}</li>
        ))}
      </ol>
    </>
  );
}
