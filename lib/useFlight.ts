"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { posters } from "./content";
import { prefersReducedMotion } from "./motion";
import { flightPose, type FlightPath } from "./flight";
import type { Pose } from "./paper3d";
import { paperMesh } from "./paper3d";
import { makePainter } from "./railGL";
import { railTuning } from "./railTuning";
import { tokens } from "./tokens";
import { arrivedAt } from "./arrival";
import { loadArt } from "./art";
import { handedOn } from "./handoff";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { extentOf } from "./flight";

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
 * stands at place u = at − k·spacing on the line (lib/flight.ts: 0 the
 * top-right slot, 3 the bottom-left one, −1 past the right edge, 4 past the
 * left), `motion.flight.spacing` slots apart (1 in Frame 5). A poster farther
 * from the middle of the screen is smaller by `motion.flight.contrast`. A page opened part-way down starts from the list's first.
 *
 * ONE RUN, HELD, NOT REPLAYED
 * The section is taller than it draws by its run (one step per poster,
 * lib/flightRun.ts) and its layer is sticky, held in the middle of the
 * window, so the page stays on it until the last poster has gone. `at` is set
 * by the scroll: until the layer is held every poster is past the right
 * edge (owner, 2026-12-18: none over the hero's lower half), as the hold
 * begins the first is just past it, at the end of the hold the last has just gone past the left
 * (spanFor), evenly between. The posters fly on until the section is
 * wholly out of sight above the window; only then is the run over, and the
 * section leaves the page (owner, 2026-12-18): it goes, everything after it
 * moves up by its height and the scroll moves up by the same amount in the
 * same frame (html.flightGone, app/globals.css), so nothing on screen moves
 * and the way back up has no gap and nothing plays again. Going back up
 * into the hero (it fills the top half of the window) puts it back for a
 * new run. A reload keeps it gone (sessionStorage, read by the head script),
 * so the page lands where it was.
 *
 * SCRUBBED BY THE SCROLL
 * The deck stands exactly where the scroll puts it (owner, 2026-12-18): no
 * spring, so nothing drifts once the reader stops, either way. Seen only
 * while the layer is held: before the hold every poster is past the right
 * edge, after it the last has gone past the left. In flight a sheet tips into the air and the air curls it a little
 * further, both levelling off (tanh). No idle float (owner, 2026-12-18):
 * without a scroll the posters stand still. Lean and curl read the
 * Works rail's live values (lib/railTuning.ts). Nothing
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
    /** A poster's pose at place u, with the size contrast applied (motion.flight.contrast). */
    const poseOf = (u: number): Pose => {
      const pose = flightPose(u, path);
      if (!reduced && railTuning.flightContrast > 0) {
        const d = (pose.x - W / 2) / (W / 2);
        pose.s /= 1 + railTuning.flightContrast * d * d;
      }
      return pose;
    };
    /**
     * Where a poster can be seen at all (owner, 2026-12-18): from the last
     * place where it is still wholly past the canvas's right edge to the first
     * where it is wholly past its left, worked out with the lens, size
     * contrast and canvas in force (lib/flight.ts' visibleSpan used the
     * designed lens and board, and with the owner's flatter lens a sliver of
     * the first poster stood at the right edge, riding up and down with the
     * page before the hold). Cached until one of them changes.
     */
    let SPAN = { from: -1, to: 4 };
    let spanKey = "";
    const spanFor = (focal: number, x0: number, x1: number) => {
      const key = `${focal}|${railTuning.flightContrast}|${x0.toFixed(1)}|${x1.toFixed(1)}`;
      if (key === spanKey) return SPAN;
      spanKey = key;
      const n = path.slots.length;
      let from = -6, to = n + 5;
      for (let u = -6; u <= n + 5; u += 0.01) {
        if (paperMesh(poseOf(u), focal).x0 > x1) from = u; else break;
      }
      for (let u = n + 5; u >= -6; u -= 0.01) {
        if (paperMesh(poseOf(u), focal).x1 < x0) to = u; else break;
      }
      SPAN = { from, to };
      return SPAN;
    };
    /** The place the scroll asks for: −1 at the top, the last poster out at the end of the hold. */
    /**
     * Gone: the run is over and the section has left the page. Set once the
     * whole section, the canvas's reach below it included, is above the
     * window; cleared back at the very top of the page.
     */
    const GONE_KEY = "portd:flightGone";
    const root = document.documentElement;
    let gone = root.classList.contains("flightGone");
    const { sink } = extentOf(path);
    const goAway = () => {
      const k = board.getBoundingClientRect().width / W;
      const d = sec.offsetHeight;
      if (sec.getBoundingClientRect().bottom + sink * k >= 0) return;
      gone = true;
      root.classList.add("flightGone");
      window.scrollTo(0, window.scrollY - d);
      try { sessionStorage.setItem(GONE_KEY, "1"); } catch {}
      ScrollTrigger.refresh();
    };
    const comeBack = () => {
      gone = false;
      root.classList.remove("flightGone");
      try { sessionStorage.removeItem(GONE_KEY); } catch {}
      ScrollTrigger.refresh();
    };
    const aim = (count: number, gap: number) => {
      const y = window.scrollY;
      const top = sec.getBoundingClientRect().top + y;
      const stickTop = parseFloat(getComputedStyle(board).top) || 0;
      // The run spans the hold only (owner, 2026-12-18): it used to start at
      // the top of the page, and a reader resting on the hero's lower half
      // saw the first posters standing at the bottom right, over the hero.
      // Now they are all past the right edge until the layer is held.
      const start = top - stickTop;
      const end = top + sec.offsetHeight - board.offsetHeight - stickTop;
      const q = Math.max(0, Math.min(1, (y - start) / Math.max(1, end - start)));
      // The first poster sets off from just past the right edge; the last
      // has just gone past the left one as the hold ends.
      return SPAN.from + ((count - 1) * gap + SPAN.to - SPAN.from) * q;
    };
    /** Places between one poster and the next (motion.flight.spacing). */
    const gapOf = () => (reduced ? 1 : Math.max(0.2, railTuning.flightSpacing));

    let pics_ = run();
    let target = aim(pics_.length, gapOf());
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
      if (gone) {
        // Back on the hero, it is put back for a new run (owner, 2026-12-18:
        // after passing it once and scrolling up to the hero, scrolling down
        // again found no ExtraPoster, unless one had gone all the way to the
        // very top). Once the hero fills the top half of the window: what
        // it adds below the hero then replaces only the part of About at
        // the bottom, as the very top of the page always did.
        const hero = [...document.querySelectorAll<HTMLElement>('[data-section="hero"]')].find((e) => e.offsetParent !== null);
        const heroBottom = hero ? hero.getBoundingClientRect().bottom : 0;
        if (window.scrollY < 4 || heroBottom >= 0.5 * window.innerHeight) comeBack();
        else return;
      } else if (!reduced) goAway();
      if (gone) return;
      pics_ = run();
      const gap = gapOf();
      // Board pixels → canvas pixels, read off the section as it is laid out.
      const sr = board.getBoundingClientRect(), cr = el.getBoundingClientRect();
      const s = sr.width / W;
      const vx0 = (cr.left - sr.left) / s, vy0 = (cr.top - sr.top) / s;
      const vx1 = vx0 + cr.width / s, vy1 = vy0 + cr.height / s;
      const focal = path.focal * railTuning.perspective;
      spanFor(focal, vx0, vx1);
      target = aim(pics_.length, gap);
      if (!onScreen) return;

      if (reduced) {
        at = guide = target = DESIGN; speed = guideSpeed = 0;
      } else {
        // Scrubbed (owner, 2026-12-18): the deck stands exactly where the
        // scroll puts it, every frame. It used to follow through two springs,
        // and the posters kept drifting after the reader stopped, most of all
        // on the way back up. Speed is only read, for the lean and curl.
        const was = at;
        at = guide = target;
        guideSpeed = 0;
        speed = dt > 0 ? (at - was) / dt : 0;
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
      // No idle float: a poster moves only when the scroll moves it.
      const alive = 0;
      void time;

      paint.begin(dpr * s, dpr * (sr.left - cr.left), dpr * (sr.top - cr.top));
      const mid = path.slots[1].s;

      // Poster m stands at place u = at − m: the run moves right to left as
      // the reader scrolls down. The one going out is drawn first, the one
      // coming in last, so the deck overlaps the way it flies.
      for (let m = 0; m < pics_.length; m++) {
        const u = at - m * gap;
        if (u <= SPAN.from || u >= SPAN.to) continue;
        const pose = poseOf(u);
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
