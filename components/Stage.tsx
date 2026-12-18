import { r } from "@/lib/px";

/**
 * The board the design is drawn on.
 *
 * Both compositions are drawn at an exact pixel size in Figma, so they are
 * laid out at that size rather than reflowed — nothing moves relative to
 * anything else. The size is expressed in rem, and the root font size makes
 * one rem 16 design pixels at whatever width the page happens to be
 * (components/RootScale.tsx), so the board always fills the viewport.
 */
export default function Stage({
  width,
  height,
  className,
  cut = 0,
  children,
}: {
  width: number;
  height: number;
  className?: string;
  /** How much shorter the board gets once ExtraPoster has been passed (html.flightGone). */
  cut?: number;
  children: React.ReactNode;
}) {
  return (
    <div className={`stageWrap ${className ?? ""}`}>
      <div
        className="stage"
        style={{ width: r(width), height: `calc(${r(height)} - var(--flight-cut, 0rem))`, "--flight-d": r(cut) } as React.CSSProperties}
      >
        {children}
      </div>
    </div>
  );
}
