"use client";

import { useRef } from "react";
import { DESK_FLIGHT, PHONE_FLIGHT, extentOf, type FlightPath } from "@/lib/flight";
import { useFlight } from "@/lib/useFlight";
import { r } from "@/lib/px";

/**
 * ExtraPoster: the passage between Hero and About (Port 2028 › Frame 5).
 *
 * Posters come down past the screen's right edge where the hero's last one
 * left, and run right to left along the line the owner drew and out past the
 * left edge, once, as the reader scrolls through, with the Works rail's
 * physics (lib/flight.ts, lib/useFlight.ts).
 * The section is empty paper; the deck is one canvas that runs past its top
 * and bottom (`extentOf`), so a sheet going out over the hero or coming in
 * past About is never cut by the section's own edges, only by the screen's.
 */
function Deck({ path, id, top, className }: { path: FlightPath; id: string; top: number; className: string }) {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useFlight(path, { section, canvas });
  const { rise, sink } = extentOf(path);
  return (
    <section ref={section} data-section={id} className={className} style={{ top: r(top), height: r(path.board.h) }}>
      <canvas
        ref={canvas}
        className="flightDeck"
        aria-hidden
        data-block="posters"
        style={{ top: r(-rise), height: r(path.board.h + rise + sink) }}
      />
    </section>
  );
}

export default function Flight({ top }: { top: number }) {
  return <Deck path={DESK_FLIGHT} id="flight" top={top} className="sec flightOpen" />;
}

export function FlightMobile({ top }: { top: number }) {
  return <Deck path={PHONE_FLIGHT} id="m-flight" top={top} className="msec flightOpen" />;
}

/** Heights for the layouts, which the server reads. */
export const FLIGHT_H = DESK_FLIGHT.board.h;
export const M_FLIGHT_H = PHONE_FLIGHT.board.h;
