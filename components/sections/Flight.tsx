"use client";

import { useEffect, useRef } from "react";
import { DESK_FLIGHT, PHONE_FLIGHT, PHONE_FLIGHT_H, extentOf, type FlightPath } from "@/lib/flight";
import { useFlight } from "@/lib/useFlight";
import { FLIGHT_RUN, M_FLIGHT_RUN } from "@/lib/flightRun";
import { r } from "@/lib/px";
import { tokens } from "@/lib/tokens";
import { flight, words } from "@/lib/content";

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
        <p className="t up12" style={{ left: r(64), top: r(106) }} data-field="site.name.nick">{words.site.name.nick}</p>
        <p className="t up12" style={{ left: r(154), top: r(106) }}>/</p>
        <p className="t up12" style={{ left: r(226), top: r(106) }} data-field="flight.introCap">{words.flight.introCap}</p>
        <p className="t h40 wrapText" data-cue-body data-field="flight.intro" style={{ left: r(64), top: r(154), width: r(436), color: "var(--color-black)" }}>{flight.intro}</p>
      </div>
      <div data-cue="skills" data-block="skills">
        <p className="t up12" style={{ left: r(720), top: r(106) }} data-field="flight.skillsCap">{words.flight.skillsCap}</p>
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
 * Phone copy (owner, 2026-12-22): the held layer fills the window, Intro at
 * its top and Skills at its bottom, space between them for the posters'
 * band (PHONE_FLIGHT in lib/flight.ts). Skills runs down the right half, so
 * the posters left standing at the end of the run keep to its left.
 */
const M_ROW = 40, M_SK_TOP = 28, M_RULE = 27;
function PhoneCopy() {
  const X = 186, W = 184;
  const up = { textTransform: "uppercase" } as const;
  const skH = M_SK_TOP + Math.max(0, flight.skills.length - 1) * M_ROW + M_RULE + 2;
  return (
    <>
      <div data-cue="intro" data-block="intro">
        <p className="mt mcap11" style={{ ...up, left: r(20), top: r(32) }} data-field="site.name.nick">{words.site.name.nick}</p>
        <p className="mt mcap11" style={{ ...up, left: r(110), top: r(32) }}>/</p>
        <p className="mt mcap11" style={{ ...up, left: r(182), top: r(32) }} data-field="flight.introCap">{words.flight.introCap}</p>
        <p className="mt mh26 wrapText" data-cue-body data-field="flight.intro" style={{ left: r(20), top: r(56), width: r(300) }}>{flight.intro}</p>
      </div>
      <div data-cue="skills" data-block="skills" style={{ position: "absolute", left: 0, width: "100%", bottom: r(28), height: r(skH) }}>
        <p className="mt mcap11" style={{ ...up, left: r(160), top: 0 }} data-field="flight.skillsCap">{words.flight.skillsCap}</p>
        {flight.skills.map((title, i) => (
          <div key={i} data-cue-row>
            <p className="mt mcap11" style={{ left: r(160), top: r(M_SK_TOP + i * M_ROW) }}>{String(i + 1).padStart(2, "0")}</p>
            <p className="mt mh20" data-field="flight.skills.title" data-item={i} style={{ left: r(X), top: r(M_SK_TOP + i * M_ROW), width: r(W) }}>{title}</p>
            <span className="flightRule" style={{ left: r(X), top: r(M_SK_TOP + i * M_ROW + M_RULE), width: r(W) }} />
          </div>
        ))}
      </div>
    </>
  );
}

/** The desktop's layer never goes up past the window's top further than this:
 *  the captions, 106 down it, stay in sight in a very wide, low window. */
const CAPTION_AT = 66;

function Deck({ path, run, id, top, className, copy, fill }: { path: FlightPath; run: number; id: string; top: number; className: string; copy: React.ReactNode; fill?: number }) {
  const section = useRef<HTMLElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const band = useRef<HTMLDivElement>(null);
  useFlight(path, { section, stick, canvas, band: fill ? band : undefined });
  const words = useRef<HTMLDivElement>(null);
  // Intro hangs from the layer's top, Skills stands on its bottom: a window
  // too short for the two draws them, and the posters, smaller (.is-short in
  // globals.css).
  useEffect(() => {
    const el = words.current, layer = stick.current;
    if (!el || !layer) return;
    const fit = () => {
      const intro = el.querySelector<HTMLElement>("[data-cue-body]");
      const skills = el.querySelector<HTMLElement>('[data-cue="skills"]');
      if (!intro || !skills || !layer.offsetHeight) return;
      const u = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;
      const need = intro.offsetTop + intro.offsetHeight + skills.offsetHeight + (28 + 24) * u;
      const k = Math.min(1, layer.offsetHeight / need);
      layer.classList.toggle("is-short", k < 1);
      layer.style.setProperty("--copy-k", k.toFixed(4));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(layer);
    ro.observe(el.querySelector("[data-cue-body]") ?? el);
    return () => ro.disconnect();
  }, []);
  const { rise, sink } = extentOf(path);
  const B = path.board.h;
  // The phone's layer fills the window, up to `fill` (its section is laid out
  // for the tallest); the desktop's is its board.
  const H = fill ?? B;
  const tall = fill ? `min(${r(fill)}, 100svh)` : r(B);
  // Room under the posters for how far they are drawn below the layer as it
  // comes to be held: a quarter of the stretch they ease over (lib/useFlight.ts).
  const low = `${tall} * ${tokens.motion.flight.arrive / 4}`;
  const deck = (
    <canvas
      ref={canvas}
      className="flightDeck"
      aria-hidden
      data-block="posters"
      style={{ top: r(-rise), height: `calc(${r(B + rise + sink)} + ${low})` }}
    />
  );
  return (
    // Taller than it draws by its run: the layer inside sticks, held in the
    // middle of the window, for that much scroll (owner, 2026-12-17: hold
    // until the whole list has run out).
    <section ref={section} data-section={id} className={className} style={{ top: r(top), height: r(H + run) }}>
      <div ref={stick} className="flightStick" style={{ height: tall, top: fill ? `calc(50svh - ${tall} / 2)` : `max(calc(50vh - ${r(B / 2)}), ${r(-CAPTION_AT)})` }}>
        {fill ? <div ref={words} className="flightCopy">{copy}</div> : copy}
        {fill ? (
          <div ref={band} className="flightBand" style={{ top: `calc(50% - ${r(B / 2)})`, height: r(B) }}>{deck}</div>
        ) : deck}
      </div>
    </section>
  );
}

export default function Flight({ top }: { top: number }) {
  return <Deck path={DESK_FLIGHT} run={FLIGHT_RUN} id="flight" top={top} className="sec flightOpen" copy={<DeskCopy />} />;
}

export function FlightMobile({ top }: { top: number }) {
  return <Deck path={PHONE_FLIGHT} run={M_FLIGHT_RUN} id="m-flight" top={top} className="msec flightOpen" copy={<PhoneCopy />} fill={PHONE_FLIGHT_H} />;
}

/** Heights for the layouts, which the server reads. */
export const FLIGHT_H = DESK_FLIGHT.board.h;
export const M_FLIGHT_H = PHONE_FLIGHT_H;
