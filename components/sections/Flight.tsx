"use client";

import { useRef } from "react";
import { DESK_FLIGHT, PHONE_FLIGHT, extentOf, type FlightPath } from "@/lib/flight";
import { useFlight } from "@/lib/useFlight";
import { FLIGHT_RUN, M_FLIGHT_RUN } from "@/lib/flightRun";
import { r } from "@/lib/px";
import { flight } from "@/lib/content";

/**
 * ExtraPoster: the passage between Hero and About (Port 2028 › Frame 5).
 *
 * Posters come down past the screen's right edge where the hero's last one
 * left, and run right to left along the line the owner drew and out past the
 * left edge, once, as the reader scrolls through, with the Works rail's
 * physics (lib/flight.ts, lib/useFlight.ts).
 * The deck is one canvas that runs past the section's top and bottom
 * (`extentOf`), so a sheet going out over the hero or coming in past About is
 * never cut by the section's own edges, only by the screen's.
 *
 * Under the deck, on the held layer, the copy (Figma Section Extra, 56:450):
 * Intro (DICT / SKILL ACQUIRED and a sentence) comes up as the fourth poster
 * comes in, Skills (MOST FAVORITE PROJECTS, numbered rows, a rule under each)
 * once only the last two posters are left; each once per page load, and it
 * stays (lib/flightCopy.ts). Copy from /keystatic → 02 · ExtraPoster.
 */

/**
 * Desktop copy, at Section Extra › 2's own offsets (1440 × 817). The sentence
 * is 436 wide, not the frame's 438: the frame breaks before University. (its
 * last line measures 438.08) and the browser fitted it into 438, a line short.
 */
function DeskCopy() {
  const ROW = 85, Y0 = 164;
  return (
    <>
      <div data-cue="intro" data-block="intro">
        <p className="t up12" style={{ left: r(64), top: r(106) }}>Dict</p>
        <p className="t up12" style={{ left: r(154), top: r(106) }}>/</p>
        <p className="t up12" style={{ left: r(226), top: r(106) }}>Skill acquired</p>
        <p className="t h40 wrapText" data-cue-body data-field="flight.intro" style={{ left: r(64), top: r(154), width: r(436), color: "var(--color-black)" }}>{flight.intro}</p>
      </div>
      <div data-cue="skills" data-block="skills">
        <p className="t up12" style={{ left: r(720), top: r(106) }}>Most favorite projects</p>
        {flight.skills.map((title, i) => (
          <div key={i} data-cue-row>
            <p className="t b20" style={{ left: r(720), top: r(Y0 + i * ROW) }}>{String(i + 1).padStart(2, "0")}</p>
            <p className="t h40" data-field="flight.skills.title" data-item={i} style={{ left: r(839), top: r(Y0 + i * ROW), width: r(428), color: "var(--color-black)" }}>{title}</p>
            <span className="flightRule" style={{ left: r(839), top: r(Y0 + i * ROW + 53), width: r(428) }} />
          </div>
        ))}
      </div>
    </>
  );
}

/**
 * Phone copy (Figma Section Extra › Mobile, 390 × 500): Intro across the top,
 * Skills down the right half, so the last two posters stand on the left
 * beside it (PHONE_FLIGHT in lib/flight.ts).
 */
function PhoneCopy() {
  const ROW = 40, Y0 = 200, X = 186, W = 184;
  const up = { textTransform: "uppercase" } as const;
  return (
    <>
      <div data-cue="intro" data-block="intro">
        <p className="mt mcap11" style={{ ...up, left: r(20), top: r(32) }}>Dict</p>
        <p className="mt mcap11" style={{ ...up, left: r(110), top: r(32) }}>/</p>
        <p className="mt mcap11" style={{ ...up, left: r(182), top: r(32) }}>Skill acquired</p>
        <p className="mt mh26 wrapText" data-cue-body data-field="flight.intro" style={{ left: r(20), top: r(56), width: r(300) }}>{flight.intro}</p>
      </div>
      <div data-cue="skills" data-block="skills">
        <p className="mt mcap11" style={{ ...up, left: r(160), top: r(172) }}>Most favorite projects</p>
        {flight.skills.map((title, i) => (
          <div key={i} data-cue-row>
            <p className="mt mcap11" style={{ left: r(160), top: r(Y0 + i * ROW) }}>{String(i + 1).padStart(2, "0")}</p>
            <p className="mt mh20" data-field="flight.skills.title" data-item={i} style={{ left: r(X), top: r(Y0 + i * ROW), width: r(W) }}>{title}</p>
            <span className="flightRule" style={{ left: r(X), top: r(Y0 + i * ROW + 27), width: r(W) }} />
          </div>
        ))}
      </div>
    </>
  );
}

function Deck({ path, run, id, top, className, copy }: { path: FlightPath; run: number; id: string; top: number; className: string; copy: React.ReactNode }) {
  const section = useRef<HTMLElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  useFlight(path, { section, stick, canvas });
  const { rise, sink } = extentOf(path);
  const H = path.board.h;
  return (
    // Taller than it draws by its run: the layer inside sticks, held in the
    // middle of the window, for that much scroll (owner, 2026-12-17: hold
    // until the whole list has run out).
    <section ref={section} data-section={id} className={className} style={{ top: r(top), height: r(H + run) }}>
      <div ref={stick} className="flightStick" style={{ height: r(H), top: `calc(50vh - ${r(H / 2)})` }}>
        {copy}
        <canvas
          ref={canvas}
          className="flightDeck"
          aria-hidden
          data-block="posters"
          style={{ top: r(-rise), height: r(H + rise + sink) }}
        />
      </div>
    </section>
  );
}

export default function Flight({ top }: { top: number }) {
  return <Deck path={DESK_FLIGHT} run={FLIGHT_RUN} id="flight" top={top} className="sec flightOpen" copy={<DeskCopy />} />;
}

export function FlightMobile({ top }: { top: number }) {
  return <Deck path={PHONE_FLIGHT} run={M_FLIGHT_RUN} id="m-flight" top={top} className="msec flightOpen" copy={<PhoneCopy />} />;
}

/** Heights for the layouts, which the server reads. */
export const FLIGHT_H = DESK_FLIGHT.board.h;
export const M_FLIGHT_H = PHONE_FLIGHT.board.h;
