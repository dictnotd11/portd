"use client";

import { play } from "@/lib/sound";
import { useEffect, useState } from "react";
import gsap from "gsap";
import { works } from "./content";
import { prefersReducedMotion } from "./motion";
import { LOOPS, eyeOn, poseAt, runOf, type Lens, type RailPath } from "./rail";
import { paperMesh, shiftMesh, type Mesh } from "./paper3d";
import { apart, outlineOf } from "./railApart";
import { makePainter } from "./railGL";
import { onRailTuning, railTuning } from "./railTuning";
import { r as rem } from "./px";
import { tokens } from "./tokens";
import { useCrossed } from "./useCrossed";
import { BREAKPOINT } from "./board";
import { arrivedAt, beforeLanding } from "./arrival";
import { loadArt } from "@/lib/art";
import { fly, flightState, type Fly } from "./paperFly";
import { shiftBy } from "./smoothScroll";

const R = tokens.motion.rail;
const TAU = Math.PI * 2;

type Refs = {
  section: React.RefObject<HTMLElement | null>;
  board: React.RefObject<HTMLElement | null>;
  canvas: React.RefObject<HTMLCanvasElement | null>;
};

/**
 * Runs the rail on the Works page and returns the project it is on.
 *
 * HOLDING THE PAGE
 * The page is one section, taller than the window by the rail's run. Its
 * layer is `position: sticky` and as tall as the window, so the browser holds
 * it still for the whole run with no script in the way. The board sits in the
 * middle of that layer and is scaled down only when the window is too short
 * for it, as the held sections on the home page are (lib/hold.ts).
 *
 * ENDLESS
 * The run is LOOPS times the deck, and the page opens in the middle of it.
 * The deck repeats every n projects, so whenever the scroll rests far from
 * the middle the page is moved back towards it by a whole number of decks:
 * the same project on the same spot, nothing on screen changes. Scrolled
 * either way, it never reaches an end. (Waiting for the scroll to rest keeps
 * the move from cutting a phone's momentum short.)
 *
 * THE PUSH
 * How far the reader has scrolled picks a whole project (aimAt): past half a
 * step, the next one. The deck is not scrubbed to the scroll. It is pushed
 * there along an S (two springs in a row): it sets off gently, travels and
 * settles gently, whatever the scroll did on the way; scroll on several
 * steps at once and it runs through them in one movement.
 *
 * ENTRANCE
 * The strip comes on after the headings: once the page has arrived
 * (lib/arrival.ts) and the display type has finished rising (the section
 * gets `data-headings`, lib/reveal.ts), it waits `enter.after` and runs in
 * from the top end of the axis as
 * a train, the farthest sheet leading, and slows at an even rate (the offset
 * is D·(1 − t/T)²) until it stands still on the project the page opened on,
 * where the float takes over. Until then nothing is drawn. Sheets the train
 * has not brought yet stay off the strip until they would come on from off
 * screen anyway, so the reader can scroll during the entrance.
 *
 * IDLE
 * Settled, every sheet floats in its place like paper held up by air: it
 * rises and falls, rocks a little and its curl breathes, each on its own slow
 * beat and out of step with the others. In flight it tips into the air and
 * the air curls it a little further, both levelling off however fast the
 * reader scrolls. However they turn, two sheets never touch: the air between
 * them keeps them apart (lib/railApart.ts). Nothing fades: a sheet comes on and goes off by crossing the
 * screen's edge.
 *
 * DRAWING
 * Each sheet is a real bent sheet of paper seen in perspective
 * (lib/paper3d.ts), drawn with WebGL (lib/railGL.ts) so the picture lies on
 * the curve without warping.
 *
 * The canvas covers the held layer, which is the window, so its backing store
 * is the window's size whatever the board does, and a sheet runs off the
 * screen's own edge, not the board's.
 */
/** The project on the strip, kept for the other board when the window crosses to it. */
let standing = -1;

export function useRail(
  path: RailPath,
  runIn: { lead: number; step: number; tail: number },
  stepKey: "desktopStep" | "phoneStep",
  { section, board, canvas }: Refs,
) {
  const [index, setIndex] = useState(0);
  const crossed = useCrossed();

  useEffect(() => {
    const sec = section.current, brd = board.current, el = canvas.current;
    if (!sec || !brd || !el || sec.offsetParent === null) return;
    const n = works.length;
    if (!n) return;
    const reduced = prefersReducedMotion();
    const { w: W, h: H } = path.board;

    // loadArt asks again for a picture whose request failed (lib/art.ts).
    const art = works.map((wk) => loadArt(wk.image).img);
    // The back of a sheet is plain paper (color.paper), a shade darker.
    const paint = makePainter(el, art, [0.93, 0.93, 0.92]);
    let curlAir = 0;
    // In flight: the air on a moving sheet (lib/paperFly.ts).
    const air = flightState();
    let flown = { v: 0, a: 0, phase: 0 };

    // --- the board in the held layer -------------------------------------
    let unit = 1;
    let secTop = 0;
    let lift = 0;
    let dpr = 1;
    const stick = el.parentElement as HTMLElement;
    /** The window changed size: the page stays on its project (a phone turned). */
    let keep = () => {};
    const fit = () => {
      if (sec.offsetParent === null) return; // the other board is showing now
      const was = unit;
      unit = (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;
      const vh = window.innerHeight;
      const sideways = window.innerWidth > vh && window.innerWidth < BREAKPOINT;
      // A phone on its side cannot be pinned: the rail would be above the
      // window for the whole hold. It is shrunk to fit instead.
      const pin = path.fit === "pin" && !sideways;
      sec.classList.toggle("pin", pin);
      let k = 1;
      if (!pin) {
        const room = vh - 2 * Math.min(24, vh * 0.03);
        k = Math.max(sideways ? 0 : tokens.motion.hold.smallest, Math.min(1, room / (H * unit)));
      }
      brd.style.transform = `translate(-50%, -50%)${k < 0.999 ? ` scale(${k.toFixed(4)})` : ""}`;
      // What lies over the canvas is laid out as the board is (works/RailName.tsx).
      stick.style.setProperty("--fit", k.toFixed(4));
      // A layer that sticks above the window's top edge needs that much
      // scroll before the hold begins.
      lift = Math.max(0, -parseFloat(getComputedStyle(stick).top) || 0);
      secTop = sec.getBoundingClientRect().top + window.scrollY;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.round(el.clientWidth * dpr), h = Math.round(el.clientHeight * dpr);
      if (w !== el.width || h !== el.height) { el.width = w; el.height = h; }
      if (unit !== was) keep();
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    window.addEventListener("resize", fit);

    // --- the run: endless ---------------------------------------------------
    const run = { ...runIn, step: railTuning[stepKey] };
    const total = n * LOOPS;
    const middle = n * Math.floor(LOOPS / 2);
    const sizeRun = () => sec.style.setProperty("--run", rem(runOf(run, n)));
    sizeRun();
    /** Which project the scroll asks for, unwrapped: 0 … n·LOOPS-1. */
    const aimRaw = () => {
      const scrolled = (window.scrollY - secTop - lift) / unit;
      return Math.max(0, Math.min(total - 1, Math.round((scrolled - run.lead) / run.step)));
    };
    /** Scroll to stand on unwrapped project p, at the same spot within its step. */
    const scrollFor = (p: number, within = 0) => secTop + lift + (run.lead + p * run.step + within) * unit;
    // By the difference, so a smooth-scroll glide under way goes on from the new place.
    const jump = (y: number) => shiftBy(y - window.scrollY);
    // Open in the middle, on the project the page was on (a reload keeps it).
    // Turned to the other board, it opens on the project that stood on this one.
    if (crossed && standing >= 0) jump(scrollFor(middle + (standing % n)));
    else {
      const p = aimRaw();
      if (p < n || p >= total - n) jump(scrollFor(middle + (p % n)));
    }
    let lastScroll = performance.now();

    // --- state ------------------------------------------------------------
    let target = aimRaw();
    let at = target;      // where the deck is, in projects
    let speed = 0;        // projects per second
    // The push runs through a guide that eases toward the target first; the
    // deck follows the guide. Two springs in a row make an S: the deck sets
    // off gently, travels, and settles gently, like an eased After Effects
    // move, and a new target mid-flight bends the curve instead of kicking it.
    let guide = target;
    let guideSpeed = 0;
    let lean = 0;
    let shownIndex = -1;
    keep = () => jump(scrollFor(target));
    const born = performance.now();

    // --- the entrance -----------------------------------------------------
    // enterAt: when the strip began to run in (-1: still waiting for the
    // page's own entrance). Projects head < m < tail are not on the strip
    // yet (gate): head is the train's lead, tail the first sheet that would
    // come on from off screen at the bottom end.
    let enterAt = reduced ? 0 : -1;
    let gate = false;
    let head = 0, tail = 0;
    let offset = 0, offSpeed = 0;
    let hidden = false;
    let named = false;
    let centred = false;
    let headingsAt = -1;
    const enterDistance = () => Math.max(4, railTuning.enterDistance);
    const begin = (now: number) => {
      enterAt = now;
      at = guide = target; speed = guideSpeed = 0;
      // The lead starts just past the top end (u = -2), so the train shows
      // from the first frame; the rest of the deck follows it on.
      head = Math.floor(target + enterDistance()) - 2;
      tail = Infinity;
      gate = true;
    };
    let last = born;
    let onScreen = true;
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; }, { rootMargin: "100px 0px" });
    io.observe(el);

    // A change of the scroll per project keeps the reader on their project.
    // A change of the entrance on the owner's panel plays it again.
    let enterKey = `${railTuning.enterDistance}/${railTuning.enterDuration}/${railTuning.enterAfter}`;
    let replay = 0;
    const offTuning = onRailTuning(() => {
      const k = `${railTuning.enterDistance}/${railTuning.enterDuration}/${railTuning.enterAfter}`;
      if (k !== enterKey && !reduced && enterAt >= 0) {
        enterKey = k;
        clearTimeout(replay);
        // Played again as on page open: the strip goes, waits `after`, runs in.
        replay = window.setTimeout(() => { enterAt = -1; gate = false; headingsAt = performance.now(); }, 350);
      }
      if (railTuning[stepKey] === run.step) return;
      run.step = railTuning[stepKey];
      sizeRun();
      jump(scrollFor(target));
    });

    /** Where the strip was asked to be a frame ago. */
    let before = 0;
    const frame = () => {
      // The other board is showing now, and the scroll is that one's.
      if (sec.offsetParent === null) return;
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // Far from the middle and at rest: move back by whole decks.
      let raw = aimRaw();
      const far = raw < n || raw >= total - n;
      if (Math.abs(raw - middle) >= 2 * n && (far || now - lastScroll > 220)) {
        const k = Math.trunc((raw - middle) / n) * n;
        const within = (window.scrollY - scrollFor(raw)) / unit;
        jump(scrollFor(raw - k, within));
        at -= k;
        guide -= k;
        target -= k;
        before -= k;
        raw -= k;
        head -= k;
        tail -= k;
      }
      target = raw;
      const shown = ((target % n) + n) % n;
      // One sound per project that comes to the middle, its own note; none for
      // the one the page opens on, and none under the pink.
      if (shown !== shownIndex) {
        if (onScreen && enterAt >= 0) play("slide", { index: shown, dir: raw - before });
        shownIndex = shown;
        setIndex(shown);
      }
      before = raw;
      standing = shown;
      if (!onScreen) return;

      // Each of the two springs is quicker than one would be, so the whole
      // move takes about as long as the single spring did.
      // Behind by more than half a project, the strip runs at least as fast
      // as the distance asks (chase, projects per second per project behind),
      // up to maxSpeed: a fast scroll reads as the strip racing past, and a
      // single step keeps the spring's own gentle pace.
      const chased = (v: number, d: number) => {
        const floor = Math.min(railTuning.pushMaxSpeed, railTuning.pushChase * (Math.abs(d) - 0.5));
        return floor > 0 && v * Math.sign(d) < floor ? Math.sign(d) * floor : v;
      };
      const omega = TAU * railTuning.pushFrequency * 1.6;
      const zeta = railTuning.pushDamping;
      if (reduced) {
        at = guide = target; speed = guideSpeed = 0;
      } else {
        // A deck far behind its target (a jump of many projects) skips the
        // ones that would only pass off screen: it never chases more than three.
        // Far behind (a fling across many projects), the deck is moved on by
        // whole decks: the pictures repeat every n, so the same picture stands
        // in the same place and nothing on screen changes. What is left, at
        // most two decks, it runs through. (It used to jump straight to three
        // short of the target, which on a fast scroll swapped the pictures in
        // place instead of running the strip.)
        while (Math.abs(target - at) > 2 * n) {
          const k = Math.sign(target - at) * n;
          at += k;
          guide += k;
          head += k;
          tail += k;
        }
        // Integrated in small steps, so a long frame cannot throw it.
        let left = dt;
        while (left > 0) {
          const h = Math.min(left, 1 / 240);
          guideSpeed += (-omega * omega * (guide - target) - 2 * zeta * omega * guideSpeed) * h;
          guideSpeed = chased(guideSpeed, target - guide);
          guide += guideSpeed * h;
          speed += (-omega * omega * (at - guide) - 2 * zeta * omega * speed) * h;
          speed = chased(speed, guide - at);
          at += speed * h;
          left -= h;
        }
        if (Math.abs(at - target) < 1e-4 && Math.abs(speed) < 1e-3 && Math.abs(guideSpeed) < 1e-3) {
          at = guide = target; speed = guideSpeed = 0;
        }
        const follow = 1 - Math.exp(-dt / R.push.leanLag);
        // Both answer the speed, and both level off: paper in a stronger wind
        // tips and curls a little more, never into a tube.
        const v = speed + offSpeed;
        const tip = 0.35 * Math.tanh((railTuning.pushLean * v) / 0.35);
        const wind = 0.45 * Math.tanh((railTuning.pushCurl * Math.abs(v)) / 0.45);
        lean += (tip - lean) * follow;
        curlAir += (wind - curlAir) * follow;
      }
      const FLY: Fly = {
        tip: railTuning.flyTip, bank: railTuning.flyBank, turn: railTuning.flyTurn, air: railTuning.flyAir,
        flutter: railTuning.flyFlutter, flutterHz: railTuning.flyFlutterHz, rise: railTuning.flyRise,
        speedRef: R.fly.speedRef,
      };

      // Under the page transition, and until a moment after the headings
      // have risen, the strip is not there (should the entrance never report,
      // it comes `enter.wait` after the page arrived).
      // Where Pinky jumps, it also waits for her to land; she jumps again on a
      // page back from the browser's cache, and the strip comes on again.
      if (enterAt >= 0 && !reduced && beforeLanding()) { enterAt = -1; gate = false; headingsAt = now; }
      if (enterAt < 0) {
        at = guide = target; speed = guideSpeed = 0; lean = curlAir = 0;
        const from = arrivedAt();
        // From the moment the type starts rising (owner, 2026-12-21: half a
        // second after the words, not after they have all come up). The
        // entrance arms the section (data-armed) as it starts, and starts on
        // arrival; until 2026-12-21 this waited for data-headings, set when
        // the display type had finished.
        if (headingsAt < 0 && from >= 0 && (sec.hasAttribute("data-armed") || sec.hasAttribute("data-headings") || sec.hasAttribute("data-entered"))) headingsAt = now;
        const ready = headingsAt >= 0 && now - headingsAt >= railTuning.enterAfter * 1000;
        if (from >= 0 && !beforeLanding() && (ready || now - Math.max(born, from) > R.enter.wait * 1000)) begin(now);
      }
      offset = offSpeed = 0;
      if (enterAt >= 0 && !reduced) {
        const D = enterDistance();
        const T = Math.max(0.2, railTuning.enterDuration);
        const p = Math.min(1, (now - enterAt) / (T * 1000));
        offset = D * (1 - p) * (1 - p);
        offSpeed = (-2 * D / T) * (1 - p);
      }
      // The sheet in the middle is now the project the page is on: its name
      // may show (works/RailName.tsx).
      const home = enterAt >= 0 && offset < 0.5;
      if (home !== named) { named = home; sec.toggleAttribute("data-rail-home", home); }
      // And it has come to its place there: on the move, the name's lens is a small circle.
      const off = Math.abs(at - target) + offset;
      const inPlace = home && off < (centred ? R.push.centred * 2 : R.push.centred);
      if (inPlace !== centred) { centred = inPlace; sec.toggleAttribute("data-rail-centred", inPlace); }
      const shownAt = at + offset;
      flown = reduced ? { v: 0, a: 0, phase: 0 } : air.step(enterAt < 0 ? 0 : speed + offSpeed, dt, R.fly.lag, FLY);
      if (gate) {
        // A sheet past the bottom end may join: it comes on from off screen.
        tail = Math.min(tail, Math.ceil(shownAt + 2 - 1e-6));
        // Gone once nothing is missing, or all that is missing is off the top.
        if (tail <= head + 1 || tail - 1 - shownAt <= -2) gate = false;
      }
      const away = enterAt < 0 || gate;
      if (away !== hidden) { hidden = away; sec.toggleAttribute("data-rail-entering", away); }
      const time = enterAt < 0 ? 0 : (now - enterAt) / 1000;
      // The float comes up gently as the strip runs in.
      const alive = reduced ? 0 : Math.min(1, time / 1.4);

      // Board pixels → canvas pixels, read off the board as it is laid out.
      const br = brd.getBoundingClientRect(), cr = el.getBoundingClientRect();
      const s = br.width / W;
      paint.begin(dpr * s, dpr * (br.left - cr.left), dpr * (br.top - cr.top));
      // What of the board the canvas shows, for skipping what is off it.
      const vx0 = (cr.left - br.left) / s, vy0 = (cr.top - br.top) / s;
      const vx1 = vx0 + cr.width / s, vy1 = vy0 + cr.height / s;
      const focal = path.focal * railTuning.perspective;
      const lens: Lens = { perspective: railTuning.perspective, shared: railTuning.lensShared, x: railTuning.lensX, y: railTuning.lensY };
      const sizing = { contrast: railTuning.sizeContrast, falloff: railTuning.sizeFalloff, swing: railTuning.flySwing, flex: railTuning.flyFlex };
      const mid = path.slots.current.s;

      if (enterAt < 0) return;
      const base = Math.floor(shownAt);
      const f = shownAt - base;
      // The one leaving is drawn first, the one arriving last: the deck
      // overlaps the way it travels.
      const strip: { m: number; u: number; x: number; y: number; mesh: Mesh }[] = [];
      for (let o = -1; o <= 2; o++) {
        const m = base + o;              // which project, unwrapped
        const u = o - f;                 // where on the rail
        if (u <= -2 || u > 2) continue;
        if (gate && m > head && m < tail) continue;
        const pose = poseAt(u, path, sizing, lens);
        if (!reduced) {
          // Idle: each sheet floats on its own slow cycle, out of step with
          // the others (the golden angle apart), and every part of the float
          // on a different beat, so it never reads as a loop.
          const ph = m * 2.399;
          const w = (TAU * time) / railTuning.bobPeriod;
          const a = alive;
          pose.y += a * railTuning.bobY * (pose.s / mid) * Math.sin(w + ph);
          pose.yaw += a * railTuning.bobTurn * Math.sin(w * 0.71 + ph + 1.3);
          pose.pitch += a * railTuning.bobTurn * Math.sin(w * 0.89 + ph + 2.1);
          pose.roll += a * railTuning.bobTurn * 0.6 * Math.sin(w * 0.53 + ph + 0.4);
          pose.cv += a * railTuning.bobCurl * Math.sin(w * 0.77 + ph + 2.7);
          pose.cu += a * railTuning.bobCurl * 0.6 * Math.sin(w * 0.61 + ph + 0.9);
          // In flight: it tips into the air and the air curls it further.
          pose.pitch += lean;
          pose.roll += lean * 0.5;
          // Wind deepens the bow the sheet already has. Through a sheet whose
          // bow changes sides (hollow to swelling) it fades to nothing and
          // comes back on the other side, instead of jumping across.
          pose.cv += Math.tanh(pose.cv / 0.25) * curlAir;
          pose.cu += Math.tanh(pose.cu / 0.25) * curlAir * 0.5;
          // And the air on a moving sheet: it dips, banks, follows its
          // travel, flaps and lifts off the line (lib/paperFly.ts).
          fly(pose, flown, ph, pose.s / mid, FLY);
        }
        strip.push({ m, u, x: pose.x, y: pose.y, mesh: paperMesh(pose, focal, eyeOn(pose, path, lens)) });
      }
      const moves = apart(strip.map((k) => ({ u: k.u, x: k.x, y: k.y, edge: outlineOf(k.mesh) })), railTuning.flyApart);
      for (let i = 0; i < strip.length; i++) {
        const { m, mesh } = strip[i];
        shiftMesh(mesh, moves[i][0], moves[i][1]);
        // The smoothness check (docs/STANDARDS.md: corner travel per frame and
        // its second difference) reads two corners of every sheet, every
        // frame, when a probe asks for them. Nothing is kept otherwise.
        const probe = (window as unknown as { __railProbe?: number[][] }).__railProbe;
        if (probe) { const e = mesh.px.length - 1; probe.push([m, performance.now(), mesh.px[0], mesh.py[0], mesh.px[e], mesh.py[e]]); }
        if (mesh.x0 > vx1 || mesh.x1 < vx0 || mesh.y0 > vy1 || mesh.y1 < vy0) continue;
        paint.sheet(mesh, ((m % n) + n) % n, railTuning.shade);
      }
    };

    const onScroll = () => {
      lastScroll = performance.now();
      if (reduced) frame();
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    frame();
    gsap.ticker.add(frame);
    art.forEach((img) => img.decode().then(frame).catch(() => {}));
    return () => {
      gsap.ticker.remove(frame);
      clearTimeout(replay);
      offTuning();
      sec.removeAttribute("data-rail-entering");
      sec.removeAttribute("data-rail-home");
      sec.removeAttribute("data-rail-centred");
      paint.dispose();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", fit);
      ro.disconnect();
      io.disconnect();
      brd.style.transform = "";
      sec.classList.remove("pin");
    };
  }, [path, runIn, stepKey, section, board, canvas, crossed]);

  return index;
}
