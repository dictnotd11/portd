"use client";

import { useEffect } from "react";
import gsap from "gsap";
import { posters } from "./content";
import { prefersReducedMotion } from "./motion";
import { flightPose, type Bend, type FlightPath } from "./flight";
import type { Pose } from "./paper3d";
import { paperMesh } from "./paper3d";
import { makePainter } from "./railGL";
import { railTuning } from "./railTuning";
import { tokens } from "./tokens";
import { useCrossed } from "./useCrossed";
import { arrivedAt } from "./arrival";
import { loadArt } from "./art";
import { handedOn } from "./handoff";
import { flutter } from "./paperFly";
import { aimOf, isGuided, jumpTo, lock, smoothScrolling, unlock } from "./smoothScroll";
import { flightCopy } from "./flightCopy";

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
 * spring, so nothing drifts once the reader stops, either way. Its bends are
 * the line's own, by its place on it, never by how fast the reader scrolls
 * (2027-01-02). Through the run nothing else moves it: a reader who
 * stops part-way finds the posters standing. Once the run is over (owner,
 * 2026-12-24; motion.flight.idle) the posters left on the line go on flying
 * where they are: a slow wave runs through the paper and bends it in an S
 * (flutter in lib/paperFly.ts), its centre staying put. Scrolling back into
 * the run lets it die down. The flutter has its own live values
 * (lib/railTuning.ts). Nothing fades: a sheet comes in past the screen's
 * right edge and goes out past its left. Reduced motion holds Frame 5.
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
  const crossed = useCrossed();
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
    /** Every other poster is arched, and stays so all the way (bug I14); at DESIGN this is the frame. */
    const bendOf = (m: number): Bend => (((DESIGN - m) % 2 + 2) % 2) as Bend;
    const BENDS: Bend[] = [0, 1];
    /** A poster's pose at place u, with the size contrast applied (motion.flight.contrast). */
    const poseOf = (u: number, bend: Bend): Pose => {
      const pose = flightPose(u, path, bend);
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
        if (BENDS.every((b) => paperMesh(poseOf(u, b), focal).x0 > x1)) from = u; else break;
      }
      for (let u = n + 5; u >= -6; u -= 0.01) {
        if (BENDS.every((b) => paperMesh(poseOf(u, b), focal).x1 < x0)) to = u; else break;
      }
      // Where a poster is half out past the left edge: its middle on the edge.
      let half = to;
      for (let u = 0; u <= to; u += 0.01) {
        if (BENDS.every((b) => { const m = paperMesh(poseOf(u, b), focal); return (m.x0 + m.x1) / 2 < x0; })) { half = u; break; }
      }
      // Where a poster is wholly left of Skills (path.copyLeft).
      let clear = to;
      for (let u = 0; u <= to; u += 0.01) {
        if (BENDS.every((b) => paperMesh(poseOf(u, b), focal).x1 < path.copyLeft)) { clear = u; break; }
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
    /** Scroll the page is given to set off, px: by then the hero has handed its posters on. */
    const SET_OFF = 8;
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
      // Never before the scroll has set off (2027-01-02, bug I15): in a
      // window taller than the hero the first poster already stood in view at
      // the top of the page, and the first touch of the scroll, when the hero
      // says which picture comes first (lib/handoff.ts), changed it on the spot.
      const start = Math.max(SET_OFF, top - window.innerHeight);
      const end = top + sec.offsetHeight - board.offsetHeight - stickTop;
      holdEnd = end;
      q = Math.max(0, Math.min(1, (y - start) / Math.max(1, end - start)));
      // The first poster sets off from just past the right edge; at the end
      // the last stands on the line (endOf), brought to rest over the last
      // stretch rather than stopped dead.
      const E = tokens.motion.flight.idle.brake;
      const pace = 2 / (2 - E);
      const run = q < 1 - E ? pace * q : 1 - (pace * (1 - q) * (1 - q)) / (2 * E);
      return SPAN.from + (endOf(count, gap) - SPAN.from) * run;
    };
    /**
     * How far below the layer the posters are drawn as it comes to be held,
     * window px (2027-01-02, bug I12). The layer rides up with the page and
     * stops dead; the posters are on it, so all of them lost the page's speed
     * in one frame, a jolt just as the section arrives. Within `arrive` of
     * that point, either side, they follow a curve that eases from the page's
     * speed to rest and meets both ends. By the scroll alone, so the way back
     * up is the same.
     */
    const ease = () => {
      if (reduced) return 0;
      const stickTop = parseFloat(getComputedStyle(board).top) || 0;
      const left = sec.getBoundingClientRect().top - stickTop;
      const B = tokens.motion.flight.arrive * board.offsetHeight;
      if (Math.abs(left) >= B) return 0;
      return ((left + B) * (left + B)) / (4 * B) - Math.max(0, left);
    };
    /** Places between one poster and the next (motion.flight.spacing). */
    const gapOf = () => (reduced ? 1 : Math.max(0.2, railTuning.flightSpacing)) * path.spacing;

    let pics_ = run();
    let target = aim(pics_.length, gapOf());
    let at = target;
    /** How far the flutter has come up: 0 through the run, 1 once it is over (eased twice, `coming` first, so it sets off and stops without a jolt). */
    let coming = 0, still = 0;
    /** The flutter's clock, in waves: a change of its pace never jumps it. */
    let turns = 0;
    let last = performance.now();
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
      if (sec.offsetParent === null) return; // the other board is showing now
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
      const low = ease();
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
        at = target = DESIGN;
      } else {
        // Scrubbed (owner, 2026-12-18): the deck stands exactly where the
        // scroll puts it, every frame, and so does each sheet's shape. The
        // speed of the scroll used to tip and curl the sheets on top of the
        // line's own bends: each swipe threw all of them over and let them
        // fall back (2027-01-02, bug I13).
        at = target;
      }

      // Under the page transition it holds the drawn frame; the flutter
      // comes up gently once the page is there (lib/arrival.ts).
      // The flutter waits for the end of the run (owner, 2026-12-24). It used
      // to come up whenever the scroll slowed, and between two turns of a
      // wheel it does: every sheet eased toward the flutter's pose and was
      // thrown back, and the deck shook.
      const I = tokens.motion.flight.idle;
      if (arrivedAt() < 0) coming = still = 0;
      else {
        const over = q > 0.999;
        const k = 1 - Math.exp(-dt / Math.max(0.05, (over ? I.settle : I.leave) / 2));
        coming += ((over ? 1 : 0) - coming) * k;
        still += (coming - still) * k;
        if (!over && still < 0.0005) coming = still = 0;
      }
      // The wave sets off from rest, each time from where it follows the bow
      // the sheets are standing in.
      if (still === 0) turns = 0;
      else turns += railTuning.flightFlutterHz * still * dt;

      paint.begin(dpr * s, dpr * (sr.left - cr.left), dpr * (sr.top - cr.top + low));
      const mid = path.slots[1].s;

      // Poster m stands at place u = at − m: the run moves right to left as
      // the reader scrolls down. The one going out is drawn first, the one
      // coming in last, so the deck overlaps the way it flies.
      for (let m = 0; m < pics_.length; m++) {
        const u = at - m * gap;
        if (u <= SPAN.from || u >= SPAN.to) continue;
        const pose = poseOf(u, bendOf(m));
        if (!reduced) {
          if (still > 0) flutter(pose, turns, m, pose.s / mid, still, railTuning.flightFlutter, I);
        }
        const mesh = paperMesh(pose, focal);
        if (mesh.x0 > vx1 || mesh.x1 < vx0 || mesh.y0 + low / s > vy1 || mesh.y1 + low / s < vy0) continue;
        paint.sheet(mesh, pics_[m], railTuning.shade);
      }
    };

    frame();
    gsap.ticker.add(frame);
    art.forEach((img) => img.decode().then(frame).catch(() => {}));
    // Every picture is on the GPU before the run needs it, one at a time.
    let dead = false;
    void (async () => {
      for (let i = 0; i < art.length && !dead; i++) {
        await art[i].decode().catch(() => {});
        if (!dead) await paint.warm(i);
      }
    })();
    return () => {
      dead = true;
      if (lockedAt >= 0) unlock(LOCK);
      gsap.ticker.remove(frame);
      paint.dispose();
      copy.dispose();
      ro.disconnect();
      io.disconnect();
    };
  }, [path, refs.section, refs.stick, refs.canvas, refs.band, crossed]);
}
