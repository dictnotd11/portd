"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { posters } from "@/lib/content";
import { prefersReducedMotion } from "@/lib/motion";
import { AT_A, AT_B, COUNT, CYCLE, OFFSETS, buildSheet, opacityAt } from "@/lib/posters";
import { usePosterTuning } from "./PosterTuning";

/**
 * The posters flying through the hero.
 *
 * They ride a circular arc fitted through the two positions the design draws:
 * up from below the frame, over the top right, and out past the right edge.
 * The outline is interpolated between the two design shapes, so the
 * perspective warp the design already carries is what changes as a poster
 * travels — it is never scaled into a fake.
 *
 * A new poster enters every three seconds. Artwork changes while a poster is
 * off frame, so a sheet is never seen swapping its own face.
 */
export default function Posters() {
  const tuning = usePosterTuning();
  const tuningRef = useRef(tuning);
  tuningRef.current = tuning;
  const groups = useRef<(SVGGElement | null)[]>([]);
  const paths = useRef<(SVGPathElement | null)[]>([]);
  const rects = useRef<(SVGRectElement | null)[]>([]);
  const images = useRef<(SVGImageElement | null)[]>([]);

  useEffect(() => {
    const laps = new Array(COUNT).fill(-1);
    // Every poster starts on the first artwork, so the page opens on exactly
    // the composition the design draws. From then on each sheet picks up the
    // next one as it comes back round — one change every INTERVAL seconds.
    const carrying = new Array(COUNT).fill(0);
    let handedOut = 0;

    const paint = (i: number) => {
      const content = posters[carrying[i] % posters.length];
      const rect = rects.current[i];
      const img = images.current[i];
      if (rect) {
        rect.setAttribute("fill", content.color ?? "transparent");
        rect.style.display = content.image ? "none" : "";
      }
      if (img) {
        img.style.display = content.image ? "" : "none";
        if (content.image) img.setAttribute("href", content.image);
      }
    };

    const place = (i: number, p: number, time: number, alive: number) => {
      const path = paths.current[i];
      const group = groups.current[i];
      if (!path || !group) return;
      const sheet = buildSheet(p, time, i * 2.1, alive, tuningRef.current);
      path.setAttribute("d", sheet.d);
      group.style.opacity = String(opacityAt(p));
      const img = images.current[i];
      if (img && img.style.display !== "none") {
        img.setAttribute("x", String(sheet.x));
        img.setAttribute("y", String(sheet.y));
        img.setAttribute("width", String(sheet.w));
        img.setAttribute("height", String(sheet.h));
      }
    };

    // Reduced motion: hold the exact composition the design draws.
    if (prefersReducedMotion()) {
      paint(0);
      paint(1);
      place(0, AT_A, 0, 0);
      place(1, AT_B, 0, 0);
      const spare = groups.current[2];
      if (spare) spare.style.opacity = "0";
      return;
    }

    const started = performance.now();
    const tick = () => {
      const time = (performance.now() - started) / 1000;
      for (let i = 0; i < COUNT; i++) {
        const raw = time / CYCLE + OFFSETS[i];
        const p = raw % 1;
        const lap = Math.floor(raw);
        if (laps[i] !== lap) {
          if (laps[i] !== -1) {
            handedOut = (handedOut + 1) % posters.length;
            carrying[i] = handedOut;
          }
          laps[i] = lap;
          paint(i);
        }
        // The sheet only starts living once the design frame has been seen.
        const settle = tuningRef.current.settleIn;
        place(i, p, time, settle <= 0 ? 1 : Math.min(1, time / settle));
      }
    };

    tick();
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
    };
  }, []);

  return (
    <svg
      className="posters"
      width={1440}
      height={800}
      viewBox="0 0 1440 800"
      aria-hidden
      focusable="false"
    >
      <defs>
        {Array.from({ length: COUNT }, (_, i) => (
          <clipPath key={i} id={`poster-clip-${i}`}>
            <path ref={(el) => { paths.current[i] = el; }} d="" />
          </clipPath>
        ))}
      </defs>
      {Array.from({ length: COUNT }, (_, i) => (
        <g key={i} ref={(el) => { groups.current[i] = el; }} style={{ opacity: 0 }}>
          <g clipPath={`url(#poster-clip-${i})`}>
            <rect
              ref={(el) => { rects.current[i] = el; }}
              x={-700}
              y={-500}
              width={2900}
              height={2100}
              fill="transparent"
            />
            <image
              ref={(el) => { images.current[i] = el; }}
              preserveAspectRatio="xMidYMid slice"
              style={{ display: "none" }}
            />
          </g>
        </g>
      ))}
    </svg>
  );
}
