"use client";

import { useRef } from "react";
import { layout, stageHeight } from "./sections";
import ScrollMotion from "./ScrollMotion";
import Stage from "./Stage";
import { r } from "@/lib/px";

export default function Desktop() {
  const root = useRef<HTMLDivElement>(null);

  return (
    <div ref={root}>
      <Stage width={1440} height={stageHeight} className="deskStage">
        {/* column rules */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="grid" src="/figma/grid.svg" alt="" aria-hidden style={{ height: r(stageHeight) }} />

        {layout().map(({ id, top, Component }) => (
          <Component key={id} top={top} />
        ))}
      </Stage>
      <ScrollMotion root={root} />
    </div>
  );
}
