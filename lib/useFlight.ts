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
import { fly, type Fly } from "./paperFly";
import { aimOf, isGuided, jumpTo, lock, smoothScrolling, unlock } from "./smoothScroll";
import { flightCopy } from "./flightCopy";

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
 * ONE RUN, HELD, RUN BACK ON THE WAY UP
 * The section is taller than it draws by its run (one step per poster,
 * lib/flightRun.ts) and its layer is sticky, held in the middle of the
 * window. `at` is set by the scroll: until the section comes up into the
 * window every poster is past the right edge; as it does (owner, 2026-12-21:
 * one chain from the hero) the first sets off from just past it, and at the
 * end of the hold a poster and a half are left standing on the line
 * (endOf), evenly between. The section stays in the page
 * (owner, 2026-12-20; it used to leave once passed): scrolling back up runs
 * the posters back the way they came, like time wound back, out past the
 * right edge towards the hero.
 *
 * THE COPY
 * Intro and Skills on the held layer come up by the clock once the run
 * reaches them (lib/flightCopy.ts): Intro as poster `copy.introAt` comes in,
 * Skills once only `copy.skillsLeft` posters are left on screen. Once per
 * page load; they stay, whichever way the reader scrolls after.
 *
 * SCRUBBED BY THE SCROLL
 * The deck stands exactly where the scroll puts it (owner, 2026-12-18): no
 * spring, so nothing drifts once the reader stops, either way. In flight a
 * sheet tips into the air and the air curls it a little further, both
 * levelling off (tanh). Once the reader stops, every poster on screen goes
 * on flying where it is (owner, 2026-12-22; motion.flight.idle): the Works
 * flight's tip, bank, turn, wind curl and lift (lib/paperFly.ts), driven by a
 * slow wind swinging back and forth instead of by the scroll, the paper
 * flapping. It comes up as the scroll settles and gives way to the scroll's
 * own lean and curl when the reader scrolls again. Lean, curl and the flight
 * read the Works rail's live values (lib/railTuning.ts). Nothing
 * fades: a sheet comes in past the screen's right edge and goes out past its
 * left. Reduced motion holds Frame 5.
 */
export function useFlight(
  path: FlightPath,
  refs: {
    section: React.RefObject<HTMLElement | null>;
    stick: React.RefObject<HTMLElement | null>;
    canvas: React.RefObject<HTMLCanvasElement | null>;
    /**
     * Where the path's own board sits, when it is not the held layer itself
     * (the phone: the layer fills the window and the posters' band sits in
     * its middle, between Intro at the top and Skills at the bottom).
     */
    band?: React.RefObject<HTMLElement | null>;
  },
) {
  useEffect(() => {
    const sec = refs.section.current, board = refs.stick.current, el = refs.canvas.current;
    const origin = refs.band?.current ?? board;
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
      // As it is on screen: in a short window the band is drawn smaller (.is-short).
      const box = el.getBoundingClientRect();
      const w = Math.round(box.width * dpr), h = Math.round(box.height * dpr);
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
    let SPAN = { from: -1, to: 4, half: 3.5, clear: 2 };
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
      // Where a poster is half out past the left edge: its middle on the edge.
      let half = to;
      for (let u = 0; u <= to; u += 0.01) {
        const m = paperMesh(poseOf(u), focal);
        if ((m.x0 + m.x1) / 2 < x0) { half = u; break; }
      }
      // Where a poster is wholly left of Skills (path.copyLeft).
      let clear = to;
      for (let u = 0; u <= to; u += 0.01) {
        if (paperMesh(poseOf(u), focal).x1 < path.copyLeft) { clear = u; break; }
      }
      SPAN = { from, to, half, clear };
      return SPAN;
    };
    /** The copy on the held layer, and where in the run each part is due. */
    const copy = flightCopy(board, sec.dataset.section ?? "flight", reduced);
    const C = tokens.motion.flight.copy;
    /**
     * Where the run ends (owner, 2026-12-21): not with the line empty but with
     * the last poster standing in full and the one before it half out past
     * the left edge, a poster and a half left on the line, fluttering. They
     * stay there as the page goes on down, and the way back up starts them
     * from there.
     */
    // On the phone the line is short and Skills takes the right half: the
    // last poster then goes on until it is clear of the list, and the one
    // before it may be all but gone.
    const endOf = (count: number, gap: number) =>
      Math.max(SPAN.from + gap, (count - 2) * gap + SPAN.half, (count - 1) * gap + SPAN.clear);
    /** How far through the run the scroll is: 0 before it, 1 at its end. */
    let q = 0;
    /** The scroll at which the layer stops being held. */
    let holdEnd = Infinity;
    const aim = (count: number, gap: number) => {
      const y = window.scrollY;
      const top = sec.getBoundingClientRect().top + y;
      const stickTop = parseFloat(getComputedStyle(board).top) || 0;
      // The run starts as the section comes up into the window (owner,
      // 2026-12-21: one unbroken chain, the posters pushed on from the first
      // scroll). From 2026-12-18 it waited for the layer to be held, and the
      // reader scrolled a whole window with nothing moving.
      const start = top - window.innerHeight;
      const end = top + sec.offsetHeight - board.offsetHeight - stickTop;
      holdEnd = end;
      q = Math.max(0, Math.min(1, (y - start) / Math.max(1, end - start)));
      // The first poster sets off from just past the right edge; at the end
      // the last stands on the line (endOf).
      return SPAN.from + (endOf(count, gap) - SPAN.from) * q;
    };
    /** Places between one poster and the next (motion.flight.spacing). */
    const gapOf = () => (reduced ? 1 : Math.max(0.2, railTuning.flightSpacing)) * path.spacing;

    let pics_ = run();
    let target = aim(pics_.length, gapOf());
    let at = target, speed = 0;
    let guide = target, guideSpeed = 0;
    let lean = 0, curlAir = 0;
    /** 0 while the scroll moves the deck, 1 once it has settled (eased). */
    let still = 0;
    const born = performance.now();
    let last = born;
    let onScreen = true;
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }, { rootMargin: "100px 0px" });
    io.observe(el);

    /**
     * The layer is held until all of its copy is up (owner, 2026-12-22). The
     * copy comes up by the clock once the run reaches it, so a reader who
     * scrolls fast reaches the end of the hold while Skills is still rising.
     * There the page is held still — at the end of the hold, the layer in
     * place — until every part has come up, then let go. Only on the way
     * down, only while the copy is still coming up (once per page load), and
     * never longer than `LOCK_MAX` in case a cue never finishes.
     */
    const LOCK = `flight:${sec.dataset.section ?? "flight"}`;
    const LOCK_MAX = 4000;
    let lockedAt = -1;
    const holdForCopy = (now: number) => {
      if (lockedAt >= 0) {
        if (copy.finished() || now - lockedAt > LOCK_MAX) { lockedAt = -1; unlock(LOCK); }
        // The browser's own momentum can still carry the page: put it back.
        // (Smooth scroll's glide was turned to end at the hold.)
        else if (!smoothScrolling() && Math.abs(window.scrollY - holdEnd) > 1) jumpTo(holdEnd);
        return;
      }
      if (reduced || isGuided() || copy.finished() || !Number.isFinite(holdEnd)) return;
      // Where the scroll is headed, not only where it is: a smooth glide that
      // will end past the hold is caught before it gets there.
      if (Math.max(window.scrollY, aimOf()) > holdEnd && window.scrollY <= holdEnd + 400) {
        lock(LOCK, holdEnd);
        lockedAt = now;
      }
    };

    const frame = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      pics_ = run();
      const gap = gapOf();
      // Board pixels → canvas pixels, read off the section as it is laid out.
      const sr = (origin ?? board).getBoundingClientRect(), cr = el.getBoundingClientRect();
      const s = sr.width / W;
      const vx0 = (cr.left - sr.left) / s, vy0 = (cr.top - sr.top) / s;
      const vx1 = vx0 + cr.width / s, vy1 = vy0 + cr.height / s;
      const focal = path.focal * railTuning.perspective;
      spanFor(focal, vx0, vx1);
      target = aim(pics_.length, gap);

      // The copy is due once the run reaches it (owner's annotation, 2026-12-20).
      // Intro: poster introAt (1-based) has come in past the right edge.
      // Skills: every poster but the last skillsLeft has gone past the left.
      const cnt = pics_.length;
      const introAt = SPAN.from + 0.15 + Math.max(0, Math.min(cnt, C.introAt) - 1) * gap;
      const goneBefore = Math.max(0, cnt - C.skillsLeft) - 1;
      // Never later than just before the end, where a poster and a half are left.
      // And not before the last poster is clear of the list (the phone, where
      // the sheets are big and the list takes the right half): it never
      // comes up under a sheet.
      const skillsAt = Math.min(
        Math.max(introAt + gap, SPAN.to + goneBefore * gap, (cnt - 1) * gap + SPAN.clear - 0.05 * gap),
        endOf(cnt, gap) - 0.02 * gap,
      );
      const seen = onScreen && (() => { const b = board.getBoundingClientRect(); return b.bottom > 0 && b.top < window.innerHeight; })();
      if (target >= introAt) copy.reach("intro", seen);
      if (target >= skillsAt) copy.reach("skills", seen);
      holdForCopy(now);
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
      // The flutter (owner, 2026-12-21): the posters left standing at the end
      // of the run flutter in place, by the clock. It comes up over the run's
      // last stretch and goes as the reader scrolls back into it; through the
      // run a poster moves only when the scroll moves it (2026-12-18).
      // Flight in place (owner, 2026-12-22): how still the scroll is, eased.
      const I = tokens.motion.flight.idle;
      const stillNow = 1 - Math.tanh(Math.abs(speed) / 0.25);
      still += (stillNow - still) * (1 - Math.exp(-dt / Math.max(0.05, I.settle / 1000)));
      const alive = arrivedAt() < 0 ? 0 : still;
      const FLY: Fly = {
        tip: railTuning.flyTip, bank: railTuning.flyBank, turn: railTuning.flyTurn, air: railTuning.flyAir,
        flutter: I.flap, flutterHz: I.flapHz, rise: railTuning.flyRise, speedRef: 1,
      };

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
          if (alive > 0.001) {
            // A slow wind, its own phase for each poster, swinging back and
            // forth: the poster tips, banks and turns one way and back, its
            // bows deepen with the gusts and it lifts a little, all where it is.
            const w = TAU * I.sway * time + ph;
            const gust = 0.6 + 0.4 * Math.sin(w * 0.73 + ph * 1.7);
            fly(pose, { v: alive * I.amount * Math.sin(w), a: alive * I.amount * gust, phase: TAU * I.flapHz * time }, ph, pose.s / mid, FLY);
          }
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
      if (lockedAt >= 0) unlock(LOCK);
      gsap.ticker.remove(frame);
      paint.dispose();
      copy.dispose();
      ro.disconnect();
      io.disconnect();
    };
  }, [path, refs.section, refs.stick, refs.canvas, refs.band]);
}
