"use client";

import { useRef } from "react";
import { layout, stageHeight } from "./sections";
import ScrollMotion from "./ScrollMotion";
import Stage from "./Stage";
import { r } from "@/lib/px";
import { FLIGHT_GONE } from "@/lib/flightRun";

export default function Desktop() {
  const root = useRef<HTMLDivElement>(null);

  return (
    <div ref={root}>
      <Stage width={1440} height={stageHeight} className="deskStage" cut={FLIGHT_GONE}>
        {/* column rules */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="grid" src="/figma/grid.svg" alt="" aria-hidden style={{ height: r(stageHeight) }} />

        {(() => {
          // Everything after ExtraPoster sits in one layer that moves up by the
          // section's height once it has been passed (html.flightGone,
          // lib/useFlight.ts), so the way back up has no gap.
          const all = layout();
          const cut = all.findIndex((s) => s.id === "flight") + 1;
          return (
            <>
              {all.slice(0, cut).map(({ id, top, Component }) => <Component key={id} top={top} />)}
              <div className="afterFlight">
                {all.slice(cut).map(({ id, top, Component }) => <Component key={id} top={top} />)}
              </div>
            </>
          );
        })()}
      </Stage>
      <ScrollMotion root={root} />
    </div>
  );
}
