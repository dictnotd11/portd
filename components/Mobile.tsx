"use client";

import { useEffect, useRef } from "react";
import { M_FLIGHT_GONE } from "@/lib/flightRun";
import HeroMobile from "./sections/HeroMobile";
import { FlightMobile } from "./sections/Flight";
import AboutMobile from "./sections/mobile/AboutMobile";
import ServicesMobile from "./sections/mobile/ServicesMobile";
import WorksMobile from "./sections/mobile/WorksMobile";
import LivelyMobile from "./sections/mobile/LivelyMobile";
import ContactMobile from "./sections/mobile/ContactMobile";
import { M_WIDTH, mLayout, mStageHeight } from "./sections/mobile/meta";
import ScrollMotion from "./ScrollMotion";
import Stage from "./Stage";
import { prefersReducedMotion } from "@/lib/motion";
import { intro } from "@/lib/reveal";
import { onScreen } from "@/lib/onscreen";
import { fontsReady } from "@/lib/fonts";

const PARTS = {
  hero: HeroMobile,
  flight: FlightMobile,
  about: AboutMobile,
  services: ServicesMobile,
  works: WorksMobile,
  lively: LivelyMobile,
  contact: ContactMobile,
} as const;

/**
 * The board as drawn for 390.
 *
 * Eight sections of its own composition — not a reflow of the desktop one —
 * laid out at the frame's own offsets on a stage as tall as the frame.
 */
export default function Mobile() {
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = root.current;
    // Both heroes are in the page at every width; only one of them is shown.
    // Animating the hidden one costs a timeline nobody sees and, worse, it
    // finishes on its own schedule and would hand the stage to the board
    // while the hero on screen is still writing itself.
    if (!el || prefersReducedMotion() || !onScreen(el)) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;
    fontsReady().then(() => {
      if (!cancelled) cleanup = intro(el);
    });
    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, []);

  return (
    <div ref={root}>
      <ScrollMotion root={root} />
      <Stage width={M_WIDTH} height={mStageHeight} className="mobStage" cut={M_FLIGHT_GONE}>
        {(() => {
          // As on the desktop: what follows ExtraPoster moves up by its height
          // once it has been passed (html.flightGone).
          const all = mLayout();
          const cut = all.findIndex((s) => s.id === "flight") + 1;
          const part = ({ id, top }: (typeof all)[number]) => {
            const Part = PARTS[id];
            return id === "hero" ? <HeroMobile key={id} /> : <Part key={id} top={top} />;
          };
          return (
            <>
              {all.slice(0, cut).map(part)}
              <div className="afterFlight">
                {all.slice(cut).map(part)}
              </div>
            </>
          );
        })()}
      </Stage>
    </div>
  );
}
