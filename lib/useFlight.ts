"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { posters } from "./content";
import { prefersReducedMotion } from "./motion";
import { flightPose, slotsOf, visibleSpan, type FlightPath } from "./flight";
import { paperMesh } from "./paper3d";
import { makePainter } from "./railGL";
import { railTuning } from "./railTuning";
import { tokens } from "./tokens";
import { arrivedAt } from "./arrival";
import { loadArt } from "./art";
import { handedOn } from "./handoff";

const TAU = Math.PI * 2;

/**
 * Runs ExtraPoster: the passage between Hero and About.
 *
 * WHICH POSTERS
 * Every poster in Hero › Posters (owner, 2026-12-17), in the list's order,
 * starting from the one the hero let go last: when the reader starts to
 * scroll the hero stops dealing and the sheets on its screen go out past its
 * right edge (lib/handoff.ts says which was nearest the way out); the run
 * picks up from that one and carries on through the whole list. Poster k
 * stands at place u = at − k on the line (lib/flight.ts: 0 the top-right
 * slot, 3 the bottom-left one, −1 past the right edge, 4 past the left), one
 * slot apart. A page opened part-way down starts from the list's first.
 *
 * ONE RUN, HELD, NOT REPLAYED
 * The section is taller than it draws by its run (one step per poster,
 * lib/flightRun.ts) and its layer is sticky, held in the middle of the
 * window, so the page stays on it until the last poster has gone. `at` is set
 * by the scroll: at the top of the page the first poster is just past the
 * right edge, at the end of the hold the last has just gone past the left
 * (visibleSpan), evenly between. Once the hold is over the run is done: the
 * reader scrolling back up finds the line empty and nothing plays again
 * (owner, 2026-12-17). Only going all the way back to the top of the page,
 * where the hero deals again, sets it up for a new run.
 *
 * THE PHYSICS (the Works rail's, lib/useRail.ts)
 * The deck follows the scroll through two springs in a row (a guide eases to
 * the scroll, the deck follows the guide): it sets off gently and settles
 * gently. In flight a sheet tips into the air and the air curls it a little
 * further, both levelling off (tanh); at rest it floats. Spring, lean, curl
 * and float read the Works rail's live values (lib/railTuning.ts). Nothing
 * fades: a sheet comes in past the screen's right edge and goes out past its
 * left. Reduced motion holds Frame 5.
 */
export function useFlight(
  path: FlightPath,
  refs: {
    section: React.RefObject<HTMLElement | null>;
    stick: React.RefObject<HTMLElement | null>;
    canvas: React.RefObject<HTMLCanvasElement | null>;
  },
) {
  useEffect(() => {
    const sec = refs.section.current, board = refs.stick.current, el = refs.canvas.current;
    if (!sec || !board || !el || sec.offsetParent === null) return;
    const pics = posters.filter((p) => p.image);
    const n = pics.length;
    if (!n) return;
    const reduced = prefersReducedMotion();
    const K = slotsOf(path);
    const W = path.board.w;

    const art = pics.map((p) => loadArt(p.image).img);
    // The hero numbers its pictures over all posters; the painter over those with one.
    const artOf = new Map<number, number>();
    posters.forEach((p, i) => { if (p.image) artOf.set(i, artOf.size); });
    /** The pictures in the run: the whole list, from the one the hero let go last. */
    const run = (): number[] => {
      const said = reduced ? null : handedOn();
      const from = said && said.length ? said[0] : 0;
      const order = posters.map((_, k) => (from + k) % posters.length);
      return order.map((i) => artOf.get(i)).filter((i): i is number => i !== undefined);
    };
    // The back of a sheet is plain paper (color.paper), a shade darker.
    const paint = makePainter(el, art, [0.93, 0.93, 0.92]);

    let dpr = 1;
    let unit = 1;
    const fit = () => {
      unit = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(el.clientWidth * dpr), h = Math.round(el.clientHeight * dpr);
      if (w !== el.width || h !== el.height) { el.width = w; el.height = h; }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);

    const DESIGN = 3;
    const SPAN = visibleSpan(path);
    /** The place the scroll asks for: −1 at the top, the last poster out at the end of the hold. */
    /** Once the hold is over the run is done, and stays done on the way back up. */
    let done = false;
    const aim = (count: number) => {
      const y = window.scrollY;
      const top = sec.getBoundingClientRect().top + y;
      const end = top + sec.offsetHeight - board.offsetHeight - (parseFloat(getComputedStyle(board).top) || 0);
      if (y >= end - 1) done = true;
      else if (y < 4) done = false;
      const q = done ? 1 : Math.max(0, Math.min(1, y / Math.max(1, end)));
      // The first poster sets off from just past the right edge; the last
      // has just gone past the left one as the hold ends.
      return SPAN.from + (count - 1 + SPAN.to - SPAN.from) * q;
    };

    let pics_ = run();
    let target = aim(pics_.length);
    let at = target, speed = 0;
    let guide = target, guideSpeed = 0;
    let lean = 0, curlAir = 0;
    const born = performance.now();
    let last = born;
    let onScreen = true;
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }, { rootMargin: "100px 0px" });
    io.observe(el);

    const frame = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      pics_ = run();
      target = aim(pics_.length);
      if (!onScreen) return;

      if (done && !reduced) {
        // Done: every poster has gone out past the left; the line stays empty.
        at = guide = target; speed = guideSpeed = 0; lean = curlAir = 0;
      } else if (reduced) {
        at = guide = target = DESIGN; speed = guideSpeed = 0;
      } else {
        const omega = TAU * railTuning.pushFrequency * 1.6;
        const zeta = railTuning.pushDamping;
        // Far behind (a long jump down the page) it skips what would only
        // pass off screen: it never chases more than two places.
        if (Math.abs(target - at) > 2) { at = target - Math.sign(target - at) * 2; guide = at; guideSpeed = speed = 0; }
        let left = dt;
        while (left > 0) {
          const h = Math.min(left, 1 / 240);
          guideSpeed += (-omega * omega * (guide - target) - 2 * zeta * omega * guideSpeed) * h;
          guide += guideSpeed * h;
          speed += (-omega * omega * (at - guide) - 2 * zeta * omega * speed) * h;
          at += speed * h;
          left -= h;
        }
        if (Math.abs(at - target) < 1e-4 && Math.abs(speed) < 1e-3 && Math.abs(guideSpeed) < 1e-3) {
          at = guide = target; speed = guideSpeed = 0;
        }
        const follow = 1 - Math.exp(-dt / tokens.motion.rail.push.leanLag);
        const tip = 0.35 * Math.tanh((railTuning.pushLean * speed) / 0.35);
        const wind = 0.45 * Math.tanh((railTuning.pushCurl * Math.abs(speed)) / 0.45);
        lean += (tip - lean) * follow;
        curlAir += (wind - curlAir) * follow;
      }

      // Under the page transition it holds the drawn frame; the float comes
      // up gently once the page is there (lib/arrival.ts).
      const from = arrivedAt();
      const time = from < 0 ? 0 : (now - Math.max(born, from)) / 1000;
      const alive = reduced ? 0 : Math.min(1, time / 1.4);

      // Board pixels → canvas pixels, read off the section as it is laid out.
      const sr = board.getBoundingClientRect(), cr = el.getBoundingClientRect();
      const s = sr.width / W;
      paint.begin(dpr * s, dpr * (sr.left - cr.left), dpr * (sr.top - cr.top));
      const vx0 = (cr.left - sr.left) / s, vy0 = (cr.top - sr.top) / s;
      const vx1 = vx0 + cr.width / s, vy1 = vy0 + cr.height / s;
      const focal = path.focal * railTuning.perspective;
      const mid = path.slots[1].s;

      // Poster m stands at place u = at − m: the run moves right to left as
      // the reader scrolls down. The one going out is drawn first, the one
      // coming in last, so the deck overlaps the way it flies.
      for (let m = 0; m < pics_.length; m++) {
        const u = at - m;
        if (u <= -1 || u >= K) continue;
        const pose = flightPose(u, path);
        if (!reduced) {
          const ph = m * 2.399;
          const w = (TAU * time) / railTuning.bobPeriod;
          const a = alive;
          pose.y += a * railTuning.bobY * (pose.s / mid) * Math.sin(w + ph);
          pose.yaw += a * railTuning.bobTurn * Math.sin(w * 0.71 + ph + 1.3);
          pose.pitch += a * railTuning.bobTurn * Math.sin(w * 0.89 + ph + 2.1);
          pose.roll += a * railTuning.bobTurn * 0.6 * Math.sin(w * 0.53 + ph + 0.4);
          pose.cv += a * railTuning.bobCurl * Math.sin(w * 0.77 + ph + 2.7);
          pose.cu += a * railTuning.bobCurl * 0.6 * Math.sin(w * 0.61 + ph + 0.9);
          pose.pitch += lean;
          pose.roll += lean * 0.5;
          pose.cv += Math.tanh(pose.cv / 0.25) * curlAir;
          pose.cu += Math.tanh(pose.cu / 0.25) * curlAir * 0.5;
        }
        const mesh = paperMesh(pose, focal);
        if (mesh.x0 > vx1 || mesh.x1 < vx0 || mesh.y0 > vy1 || mesh.y1 < vy0) continue;
        paint.sheet(mesh, pics_[m], railTuning.shade);
      }
    };

    frame();
    gsap.ticker.add(frame);
    art.forEach((img) => img.decode().then(frame).catch(() => {}));
    return () => {
      gsap.ticker.remove(frame);
      paint.dispose();
      ro.disconnect();
      io.disconnect();
    };
  }, [path, refs.section, refs.stick, refs.canvas]);
}
