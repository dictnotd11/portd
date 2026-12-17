"use client";

import { useRef } from "react";
import { DESK_FLIGHT, PHONE_FLIGHT, extentOf, type FlightPath } from "@/lib/flight";
import { useFlight } from "@/lib/useFlight";
import { railTuning } from "@/lib/railTuning";
import { tokens } from "@/lib/tokens";
import { r } from "@/lib/px";

const deskStep = () => tokens.motion.flight.desktopStep;
const phoneStep = () => tokens.motion.flight.phoneStep;
// railTuning is read each frame inside the hook; imported here so the module
// is in the bundle with the section that flies by its values.
void railTuning;

/**
 * Flight: the section between Hero and About (Port 2028 › Frame 5).
 *
 * The hero's posters, lined up on the line the owner drew and pushed along it
 * by the scroll with the Works rail's physics (lib/flight.ts, lib/useFlight.ts).
 * The section is empty paper; the deck is one canvas that runs past its top
 * and bottom (`extentOf`), so a sheet going out over the hero or coming in
 * past About is never cut by the section's own edges, only by the screen's.
 */
function Deck({ path, step, id, top, className }: { path: FlightPath; step: () => number; id: string; top: number; className: string }) {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useFlight(path, step, { section, canvas });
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
  return <Deck path={DESK_FLIGHT} step={deskStep} id="flight" top={top} className="sec flightOpen" />;
}

export function FlightMobile({ top }: { top: number }) {
  return <Deck path={PHONE_FLIGHT} step={phoneStep} id="m-flight" top={top} className="msec flightOpen" />;
}

/** Heights for the layouts, which the server reads. */
export const FLIGHT_H = DESK_FLIGHT.board.h;
export const M_FLIGHT_H = PHONE_FLIGHT.board.h;
