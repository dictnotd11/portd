"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { posters } from "./content";
import { prefersReducedMotion } from "./motion";
import { flightPose, slotsOf, type FlightPath } from "./flight";
import { paperMesh } from "./paper3d";
import { makePainter } from "./railGL";
import { railTuning } from "./railTuning";
import { tokens } from "./tokens";
import { arrivedAt } from "./arrival";
import { loadArt } from "./art";

const TAU = Math.PI * 2;

/**
 * Runs the Flight section: the hero's posters lined up on the owner's line.
 *
 * THE PUSH (the Works rail's physics, lib/useRail.ts)
 * How far the page has been scrolled picks a whole place on the line: every
 * `step` board pixels of scroll moves the deck on by one sheet. The deck is
 * not scrubbed to the scroll; it is pushed there through two springs in a row
 * (a guide eases to the target, the deck follows the guide), so it sets off
 * gently, travels and settles gently whatever the scroll did on the way. In
 * flight a sheet tips into the air and the air curls it a little further,
 * both levelling off (tanh) however fast the reader scrolls.
 *
 * IDLE
 * At rest every sheet floats in its place: it rises and falls, rocks and its
 * curl breathes, each on its own slow beat. The spring, lean, curl and float
 * read the Works rail's live values (lib/railTuning.ts), so the two decks fly
 * the same paper in the same air.
 *
 * Nothing fades: a sheet comes in past the screen's left edge and goes out
 * past its right edge. Reduced motion holds the drawn frame.
 */
export function useFlight(
  path: FlightPath,
  stepOf: () => number,
  refs: { section: React.RefObject<HTMLElement | null>; canvas: React.RefObject<HTMLCanvasElement | null> },
) {
  useEffect(() => {
    const sec = refs.section.current, el = refs.canvas.current;
    if (!sec || !el || sec.offsetParent === null) return;
    const pics = posters.filter((p) => p.image);
    const n = pics.length;
    if (!n) return;
    const reduced = prefersReducedMotion();
    const K = slotsOf(path);
    const W = path.board.w;

    const art = pics.map((p) => loadArt(p.image).img);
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

    /** Which place the scroll asks for: one more sheet every `step` board pixels. */
    const aim = () => Math.max(0, Math.round(window.scrollY / unit / stepOf()));

    let target = aim();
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
      target = aim();
      if (!onScreen) return;

      if (reduced) {
        at = guide = target = 0; speed = guideSpeed = 0;
      } else {
        const omega = TAU * railTuning.pushFrequency * 1.6;
        const zeta = railTuning.pushDamping;
        // Far behind (a long jump down the page) it skips what would only
        // pass off screen: it never chases more than three places.
        if (Math.abs(target - at) > 3) { at = target - Math.sign(target - at) * 3; guide = at; guideSpeed = speed = 0; }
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
      const sr = sec.getBoundingClientRect(), cr = el.getBoundingClientRect();
      const s = sr.width / W;
      paint.begin(dpr * s, dpr * (sr.left - cr.left), dpr * (sr.top - cr.top));
      const vx0 = (cr.left - sr.left) / s, vy0 = (cr.top - sr.top) / s;
      const vx1 = vx0 + cr.width / s, vy1 = vy0 + cr.height / s;
      const focal = path.focal * railTuning.perspective;
      const mid = path.slots[1].s;

      // Sheet m stands at place u = m - at: the deck moves toward place 0
      // (the top right) as the reader scrolls down. The one coming in is drawn
      // first, the one going out last, so the deck overlaps the way it flies.
      const lo = Math.ceil(at - 1), hi = Math.floor(at + K);
      for (let m = hi; m >= lo; m--) {
        const u = m - at;
        if (u < -1 || u > K) continue;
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
        paint.sheet(mesh, ((m % n) + n) % n, railTuning.shade);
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
  }, [path, stepOf, refs.section, refs.canvas]);
}
