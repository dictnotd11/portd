import { works } from "@/lib/content";
import { paperMesh } from "@/lib/paper3d";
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
 * On the phone board the name stands on its own lens (RailName.tsx), so the
 * cursor of a narrow window does not say it again (`named`).
 *
 * Every project is also listed for a screen reader, in order, each with its
 * link where it has one.
 */
export default function RailHit({ path, index, named = true }: { path: RailPath; index: number; named?: boolean }) {
  const m = paperMesh(path.slots.current, path.focal);
  const box = { left: m.x0, top: m.y0, width: m.x1 - m.x0, height: m.y1 - m.y0 };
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
        <a className="railHit" data-block="posters" data-work={index} data-cursor-label={named ? wk.title : undefined} href={wk.href} data-click={`VIEW · ${wk.title}`} data-page-name={wk.head} data-page-tail={wk.tail} aria-label={wk.title} style={style} />
      ) : (
        <span className="railHit" data-block="posters" data-work={index} data-cursor-label={named ? wk.title : undefined} aria-hidden style={style} />
      )}
      <ol className="sr-only">
        {works.map((w) => (
          <li key={w.title}>{w.href && w.href !== "#" ? <a href={w.href}>{w.title}</a> : w.title}</li>
        ))}
      </ol>
    </>
  );
}
