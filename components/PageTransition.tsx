"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { words } from "@/lib/content";
import { COVER_KEY, markArrived, underCover } from "@/lib/arrival";
import { r } from "@/lib/px";
import { covers, layCount, realCount, type Count } from "@/lib/coverCount";
import { DESK_MEDIA } from "@/lib/board";
import { drawnScale } from "@/lib/drawnScale";
import { blobNow, drawnAs, lensNow, tornPolygon, wordBox } from "@/lib/lens";
import { prefersReducedMotion } from "@/lib/motion";
import { tokens } from "@/lib/tokens";
import { fontsReady } from "@/lib/fonts";
import { clearOf, hugMasks } from "@/lib/maskup";
import { PREVIEW_EVENT, type PreviewDetail, applyDraft, transitionTuning as P } from "@/lib/transitionTuning";
import { knownOwner } from "@/lib/owner";

/**
 * The page transition.
 *
 * Press a button that goes to another page and the cursor's lens — the pink,
 * torn-edged shape already wrapped round that button — floods out from where
 * it stands until the screen is pink. When it covers half the screen the name of
 * the page it goes to rises in the middle, letter by letter, each from behind
 * its own mask and seen only where the pink has reached; the page goes once
 * the name has stood whole for a moment.
 *
 * The next page opens under the same pink with the name still up: the head
 * script in app/(site)/layout.tsx paints both before anything else. Once its
 * type is ready, the pink draws back in one run to nothing at the middle of
 * the screen, and when it covers only 80% of the screen again the letters leave upward, one by one,
 * behind the tops of their masks. Both runs ease in and out
 * (motion.ease.spread), so the flood is felt. The page's own motion starts
 * only once the pink is gone (lib/arrival.ts), so a page that takes a moment
 * to wake its motion never leaves a pink blob standing in the middle.
 *
 * The name is the pressed button's own word (HOME → Home), or a link's
 * `data-page-name` where its word is not the page's name. A link into a
 * project's page also has `data-page-tail`: the name's second line, and the
 * name is set the project's way (Moraic, then Swear a line down, with the
 * credit; Figma 70:594, .coverProj) and comes and goes word by word instead
 * of letter by letter (owner, 2026-12-23).
 *
 * On a phone there is no cursor, so the shape floods out of the tapped
 * button's own box, the size the lens would have been.
 *
 * Only for links to another page of this site; jumps within a page, links out,
 * new tabs and the admin are left to the browser. With motion turned down the
 * link simply goes.
 */
const T = tokens.motion.transition;
const C = tokens.motion.cursor;
const S = tokens.motion.stagger;
const E = tokens.motion.ease;
const D = tokens.motion.detail;
/** Points round the screen-sized shape: the lens's 120 are too coarse at that size. */
const POINTS = 240;
/** Pages with a root layout of their own: no pink waits for the reader there. */
const OTHER_ROOTS = /^\/(keystatic|map|api)(\/|$)/;

type Shape = { x: number; y: number; w: number; h: number };

/**
 * How much of the window a shape (rounded box, corner = half its short side)
 * covers: summed column by column, each column's chord through the shape
 * cut to the window, so it stays smooth down to a pointer-sized blob.
 */
function coverage({ x, y, w, h }: Shape): number {
  if (w < 1 || h < 1) return 0;
  const vw = window.innerWidth, vh = window.innerHeight;
  const r = Math.min(w, h) / 2;
  const hx = w / 2 - r, hy = h / 2 - r;
  const COLS = 240;
  let area = 0;
  for (let i = 0; i < COLS; i++) {
    const d = Math.max(0, Math.abs((i + 0.5) * vw / COLS - x) - hx);
    if (d > r) continue;
    const half = hy + Math.sqrt(r * r - d * d);
    area += Math.max(0, Math.min(vh, y + half) - Math.max(0, y - half));
  }
  return area / (COLS * vh);
}

/**
 * A run of the shape from `a` to `b`, driven by how much of the screen it
 * covers rather than by its size. A circle bigger than the window has to
 * shrink a long way before a corner shows and then uncovers the screen in a
 * rush; eased on its size, the pink seemed to vanish in a blink. Eased on its
 * coverage, the flood comes in and goes out at the pace of its ease, and the
 * name's points (nameAt, nameOutAt) fall where the reader sees them.
 */
function coverRun(a: Shape, b: Shape) {
  const N = 96;
  const shapeAt = (p: number): Shape => ({ x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p, w: a.w + (b.w - a.w) * p, h: a.h + (b.h - a.h) * p });
  const cov = Array.from({ length: N + 1 }, (_, i) => coverage(shapeAt(i / N)));
  const rising = cov[N] >= cov[0];
  /** The shape where the pink covers `c` of the screen. */
  const at = (c: number): Shape => {
    if (rising) {
      if (c <= cov[0]) return shapeAt(0);
      for (let i = 1; i <= N; i++) {
        if (cov[i] >= c) {
          const k = cov[i] === cov[i - 1] ? 1 : (c - cov[i - 1]) / (cov[i] - cov[i - 1]);
          return shapeAt((i - 1 + k) / N);
        }
      }
      return shapeAt(1);
    }
    // Shrinking: the last moment the pink still covers `c`.
    if (c >= cov[0]) {
      let i = 0;
      while (i < N && cov[i + 1] >= cov[0]) i++;
      return shapeAt(i / N);
    }
    for (let i = 1; i <= N; i++) {
      if (cov[i] <= c) {
        const k = cov[i] === cov[i - 1] ? 1 : (cov[i - 1] - c) / (cov[i - 1] - cov[i]);
        return shapeAt((i - 1 + k) / N);
      }
    }
    return shapeAt(1);
  };
  return { from: cov[0], to: cov[N], at, coverOf: (p: number) => coverage(shapeAt(p)), shapeAt };
}

/** When, in a run of `duration` on `ease`, the eased progress reaches `share`. */
function timeAt(share: number, duration: number, ease: string): number {
  const f = gsap.parseEase(ease);
  let lo = 0, hi = 1;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < share) lo = mid; else hi = mid;
  }
  return ((lo + hi) / 2) * duration;
}

/** A name for the pink: one line, or a project's two (`tail` set: Moraic, then Swear a line down). */
export type CoverName = { name: string; tail?: string };

/** The page's name as the pressed button says it: HOME → Home. A link into a project gives its name's two lines. */
function pageName(link: HTMLAnchorElement): CoverName {
  const own = link.dataset.pageName;
  if (own) return { name: own, tail: link.dataset.pageTail || undefined };
  const face = link.querySelector(".rollFace:not(.rollNext)") ?? link;
  const words = (face.textContent ?? "").replace(/\s+/g, " ").trim();
  return { name: words.toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase()) };
}

/** `text` in a mask of its own, appended to `line`; returns the piece that moves. */
function maskPiece(line: HTMLElement, text: string): HTMLElement {
  const mask = document.createElement("span");
  mask.className = "coverName__mask";
  const glyph = document.createElement("span");
  glyph.className = "coverName__glyph";
  glyph.textContent = text;
  mask.appendChild(glyph);
  line.appendChild(mask);
  return glyph;
}

/** Letters, each in its own mask: a page's name. */
function maskLetters(line: HTMLElement, text: string): HTMLElement[] {
  return Array.from(text).map((ch) => maskPiece(line, ch === " " ? "\u00a0" : ch));
}

/** Words, each in its own mask, the spaces between them left standing: a project's name. */
function maskWords(line: HTMLElement, text: string): HTMLElement[] {
  return text.split(/\s+/).filter(Boolean).map((word, i) => {
    if (i) line.append(" ");
    return maskPiece(line, word);
  });
}

/** The masks of one line of the name end right under its words (lib/maskup.ts). */
const hugLine = (line: HTMLElement) => hugMasks([...line.querySelectorAll<HTMLElement>(".coverName__mask")], line);

/** A project's name is up (words), not a page's (letters). */
const isProject = (host: HTMLElement) => host.classList.contains("coverName--proj");

/**
 * How far each piece is parked below its mask (dir 1) or sent above it
 * (−1), in yPercent. A letter goes `travel`; a word goes at least that, and
 * as far as its own ink needs to be out of sight (`clearOf`).
 */
const awayOf = (host: HTMLElement, pieces: HTMLElement[], dir: 1 | -1): number[] =>
  pieces.map((el) => (isProject(host) ? clearOf(el, dir, P.travel) : dir * P.travel));

/**
 * The scale a project's name is drawn at (.coverProj, --cover-k): on the
 * phone, the frame's composition brought to the screen's width less its
 * 24 px sides; on a desktop window, 1, or less where a long name would run
 * past the right edge (76 px kept on that side, as on the left).
 */
function projectScale(host: HTMLElement): number {
  const box = host.querySelector<HTMLElement>(".coverProj");
  if (!box) return 1;
  box.style.setProperty("--k", "1");
  const phone = !window.matchMedia(DESK_MEDIA).matches;
  const u = phone ? 1 : (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;
  const left = box.getBoundingClientRect().left + 76 * u;
  let right = left;
  box.querySelectorAll<HTMLElement>(".coverProj__head, .coverProj__tail").forEach((l) => {
    right = Math.max(right, l.getBoundingClientRect().right);
  });
  const room = phone ? window.innerWidth - 24 - 24 : window.innerWidth - 76 * u - 76 * u;
  const k = Math.min(1, room / Math.max(1, right - left));
  box.style.setProperty("--k", k.toFixed(4));
  return k;
}

/**
 * The name, set letter by letter (a project's word by word), each piece in
 * a mask of its own. Written into the board's own name line (desktop or phone, whichever is showing),
 * in place of the head's stand-in. Returns the pieces that move.
 */
function setName(host: HTMLElement, name: string, tail?: string): HTMLElement[] {
  const phone = !window.matchMedia(DESK_MEDIA).matches;
  host.querySelectorAll(".coverName__line, .coverProj__line").forEach((l) => l.replaceChildren());
  const project = !!(name && tail);
  host.classList.toggle("coverName--proj", project);
  if (!name) return [];
  if (project) {
    const head = host.querySelector<HTMLElement>(".coverProj__head");
    const tl = host.querySelector<HTMLElement>(".coverProj__tail");
    if (!head || !tl) return [];
    const moving = [...maskWords(head, name), ...maskWords(tl, tail!)];
    projectScale(host);
    hugLine(head);
    hugLine(tl);
    // The credit rises with them, word by word, after the name.
    const by = [...host.querySelectorAll<HTMLElement>(".coverProj__by .coverName__glyph")];
    gsap.set(by, { clearProps: "transform" });
    hugLine(host.querySelector<HTMLElement>(".coverProj__by")!);
    moving.push(...by);
    return moving;
  }
  const line = host.querySelector<HTMLElement>(phone ? ".coverName__phone" : ".coverName__desk");
  if (!line) return [];
  const letters = maskLetters(line, name);
  hugLine(line);
  return letters;
}

/**
 * The pressed word leaving by its mask (owner, 2026-12-21; on the desktop's
 * lens too since 2026-12-22). Where there is no
 * lens round the button (a tap on the phone, a key press), the pink starts
 * from the button's own box and used to cover its word at once: the word had
 * come up through a mask and went in a blink. Now the word is set again in
 * white over the pink, in its own mask at its own place, and pushed up out
 * of it at the roll's pace (`motion.duration.roll`, `ease.roll`), as the
 * desktop's word rolls up under the pointer. The red word underneath is put
 * out of sight. Nothing waits on it: the pink floods as before.
 */
function tapOut(link: HTMLAnchorElement, b: { left: number; top: number; width: number; height: number }) {
  const face = link.querySelector<HTMLElement>(".rollFace") ?? link;
  if (!face.textContent?.trim()) return null;
  const cs = getComputedStyle(face);
  const mask = document.createElement("div");
  mask.className = "tapWord";
  mask.setAttribute("aria-hidden", "true");
  Object.assign(mask.style, {
    left: `${b.left}px`, top: `${b.top}px`, height: `${b.height}px`,
    fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight, fontStyle: cs.fontStyle,
    letterSpacing: cs.letterSpacing, lineHeight: cs.lineHeight, textTransform: cs.textTransform, textAlign: cs.textAlign,
  });
  const word = document.createElement("span");
  word.className = "tapWord__word";
  // The word as it is set, its lines included: as bare text, a word on two
  // lines (GRADUATION / PROJECT) ran together on one (BUGS H15).
  word.append(...[...face.childNodes].map((n) => n.cloneNode(true)));
  mask.appendChild(word);
  document.body.appendChild(mask);
  // Drawn as the page draws it. A word with no roll is measured by its
  // letters, which stand lower than the top of their line.
  const m = drawnAs(link);
  Object.assign(mask.style, { height: `${b.height / m.d}px`, transformOrigin: "0 0", transform: `matrix(${m.a}, ${m.b}, ${m.c}, ${m.d}, 0, 0)` });
  if (!link.querySelector(".roll")) mask.style.top = `${2 * b.top - wordBox(mask).top}px`;
  link.setAttribute("data-tapped", "");
  // Laid out in place first, then sent on its way.
  void word.offsetWidth;
  word.classList.add("tapWord__word--out");
  return mask;
}

/**
 * The name on the cursor leaving by its masks (owner, 2026-12-22: pressing a
 * project, its name went with the cursor in one frame). Each line is set
 * again in white over the pink, in a mask cut like the cursor's own (top
 * edge on the line's ink), at its place, and pushed up out of it as the
 * pressed button's word is (`duration.pressOut`, `ease.leave`), top line
 * first, `stagger.micro` apart. Nothing waits on it: the pink floods as before.
 */
function nameOut(): HTMLElement[] {
  const label = [...document.querySelectorAll<HTMLElement>(".cursorLabel:not(.cursorLabelOut)")].find((n) => n.getClientRects().length);
  if (!label) return [];
  // The standing lens can be on a board drawn smaller (a phone on its side).
  const k = drawnScale(label);
  const lines = [...label.querySelectorAll<HTMLElement>(":scope > .cursorLabelLine")];
  const masks = lines.map((line, i) => {
    const text = line.firstElementChild as HTMLElement | null;
    const r = line.getBoundingClientRect();
    const cs = getComputedStyle(text ?? line);
    const mask = document.createElement("div");
    mask.className = "tapWord";
    mask.setAttribute("aria-hidden", "true");
    Object.assign(mask.style, {
      left: `${r.left}px`, top: `${r.top}px`, width: `${r.width / k}px`, height: `${r.height / k}px`,
      transform: k === 1 ? "" : `scale(${k})`, transformOrigin: "0 0",
      fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight, fontStyle: cs.fontStyle,
      letterSpacing: cs.letterSpacing, lineHeight: cs.lineHeight, textAlign: "left",
      clipPath: line.style.clipPath || "",
    });
    const word = document.createElement("span");
    word.className = "tapWord__word";
    word.textContent = text?.textContent ?? "";
    word.style.transitionDelay = `${i * S.micro}s`;
    mask.appendChild(word);
    document.body.appendChild(mask);
    // The cursor's lines are trimmed to cap height and baseline; the copy
    // is not, so it is put back exactly over the original's glyphs.
    const first = (el: Node) => { const rg = document.createRange(); rg.selectNodeContents(el); return rg.getClientRects()[0]; };
    const want = text ? first(text) : null, got = first(word);
    if (want && got) {
      word.style.marginTop = `${((want.top - got.top) / k).toFixed(2)}px`;
      word.style.marginLeft = `${((want.left - got.left) / k).toFixed(2)}px`;
    }
    return mask;
  });
  masks.forEach((m) => void m.offsetWidth);
  masks.forEach((m) => m.firstElementChild?.classList.add("tapWord__word--out"));
  return masks;
}

export default function PageTransition() {
  const ref = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    const nameHost = nameRef.current;
    const countHost = countRef.current;
    if (!el || !nameHost || !countHost) return;
    // A project's count over the pink (lib/coverCount.ts), and what to do
    // each frame as the pink's edge passes it.
    let count: Count | null = null;
    let watch: (() => void) | null = null;
    let boil = lensNow.boil;
    let shape: Shape = { x: 0, y: 0, w: 0, h: 0 };
    let tween: gsap.core.Timeline | null = null;
    let leaving = false;
    let tapped: { mask: HTMLElement; link: HTMLAnchorElement } | null = null;
    let named: HTMLElement[] = [];

    /** The radius of a circle round (x, y) that covers the whole window, torn edge included. */
    const coverRadius = (x: number, y: number) => {
      const vw = window.innerWidth, vh = window.innerHeight;
      return Math.hypot(Math.max(x, vw - x), Math.max(y, vh - y)) + P.jag * 2;
    };

    /** Draw the shape: the cursor's own tear while it is button-sized, a coarser one as it grows. */
    const draw = () => {
      const { x, y, w, h } = shape;
      if (w < 1 || h < 1) {
        el.style.visibility = "hidden";
        if (nameHost) nameHost.style.clipPath = "inset(50%)";
        return;
      }
      // Blend from the lens's tear to the screen's as the short side grows.
      const k = Math.min(1, Math.max(0, (Math.min(w, h) - 80) / 400));
      const pad = C.jag + (P.jag - C.jag) * k;
      const grain = C.jagScale + (T.jagScale - C.jagScale) * k;
      const amp = pad * Math.min(1, Math.min(w, h) / 40);
      el.style.visibility = "visible";
      el.style.width = `${w + 2 * pad}px`;
      el.style.height = `${h + 2 * pad}px`;
      el.style.transform = `translate3d(${x - w / 2 - pad}px, ${y - h / 2 - pad}px, 0)`;
      el.style.clipPath = tornPolygon(x, y, w, h, { pad, amp, grain, boil, points: POINTS });
      // The name is seen only where the pink is: it rises half-way through
      // the flood and leaves half-way back, so the shape's edge crosses it.
      if (nameHost) nameHost.style.clipPath = tornPolygon(x, y, w, h, { pad, amp, grain, boil, points: POINTS, screen: true });
    };
    const tick = () => {
      boil += gsap.ticker.deltaRatio(60) / 60 * C.jagSpeed;
      draw();
      watch?.();
    };

    // The owner's draft from the panel (components/TransitionTuner.tsx), if
    // this browser has one: the page a transition lands on plays with it too.
    // Only once this visit knows it is the owner's (lib/owner.ts).
    if (knownOwner()) applyDraft();

    /** The window's middle and a circle round it that covers the window. */
    const fullAtMiddle = (): Shape => {
      const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
      const R = coverRadius(cx, cy);
      return { x: cx, y: cy, w: 2 * R, h: 2 * R };
    };

    /**
     * The pink floods out of `from` until it covers the window; when it
     * covers nameAt of the screen the name rises letter by letter, a project's
     * word by word (seen only where the pink has reached), and once it has stood whole for nameHold
     * `then` runs.
     */
    const flood = (from: Shape, said: CoverName, then: () => void, onName?: () => void) => {
      boil = lensNow.boil;
      shape = { ...from };
      const R = coverRadius(from.x, from.y);
      const letters = setName(nameHost, said.name, said.tail);
      const below = awayOf(nameHost, letters, 1);
      gsap.set(letters, { yPercent: (i: number) => below[i] });
      gsap.ticker.remove(tick);
      gsap.ticker.add(tick);
      tween = gsap.timeline({ onComplete: then });
      const run = coverRun(from, { ...from, w: 2 * R, h: 2 * R });
      const cover = { c: run.from };
      tween.to(cover, {
        c: 1, duration: P.expand, ease: P.spreadEase,
        onUpdate: () => Object.assign(shape, run.at(cover.c)),
        onComplete: () => Object.assign(shape, run.shapeAt(1)),
      }, 0);
      const share = Math.max(0, (P.nameAt - run.from) / Math.max(1e-6, 1 - run.from));
      if (onName) tween.call(onName, [], timeAt(Math.min(1, share), P.expand, P.spreadEase));
      if (letters.length) {
        tween.to(letters, { yPercent: 0, duration: P.nameIn, ease: P.nameInEase, stagger: isProject(nameHost) ? P.wordInStagger : P.nameInStagger }, timeAt(Math.min(1, share), P.expand, P.spreadEase));
      }
      tween.to({}, { duration: P.nameHold });
    };

    /**
     * From full pink at the middle with the name up: after `hold` the pink
     * draws back in one run to nothing, and when it covers only nameOutAt of
     * the screen the letters leave upward. `then` runs once it is gone.
     */
    const drawBack = (letters: HTMLElement[], then: () => void) => {
      shape = fullAtMiddle();
      const cx = shape.x, cy = shape.y;
      gsap.ticker.remove(tick);
      gsap.ticker.add(tick);
      tween = gsap.timeline({
        delay: P.hold,
        onComplete: () => {
          gsap.ticker.remove(tick);
          shape.w = shape.h = 0;
          draw();
          setName(nameHost, "");
          then();
        },
      });
      const run = coverRun({ ...shape }, { ...shape, w: 0, h: 0 });
      const cover = { c: 1 };
      tween.to(cover, {
        c: 0, duration: P.shrink, ease: P.spreadEase,
        onUpdate: () => Object.assign(shape, run.at(cover.c)),
      }, 0);
      if (letters.length) {
        // The letters leave when the pink covers only nameOutAt of the
        // screen again — or sooner, while its edge is still clear of the
        // name (on a small screen), so no letter is cut before it leaves.
        let reach = 0;
        for (const g of letters) {
          const r = g.parentElement!.getBoundingClientRect();
          for (const [px, py] of [[r.left, r.top], [r.right, r.top], [r.left, r.bottom], [r.right, r.bottom]]) {
            reach = Math.max(reach, Math.hypot(px - cx, py - cy));
          }
        }
        const R0 = shape.w / 2;
        const clear = run.coverOf(Math.max(0, 1 - (reach + 2 * P.jag) / R0));
        const leaveAt = Math.min(1, Math.max(P.nameOutAt, clear));
        // A page's name leaves letter by letter. A project's leaves word by
        // word through both its lines, in reading order (owner, 2026-12-23),
        // and the credit goes at the same moment as the first word: one
        // letter-by-letter run through everything once held the Swear line
        // still until the pink had already cut it (owner, 2026-12-22).
        const at = timeAt(1 - leaveAt, P.shrink, P.spreadEase);
        const words = isProject(nameHost);
        const above = awayOf(nameHost, letters, -1);
        const up = new Map(letters.map((g, i) => [g, above[i]]));
        const credit = letters.filter((g) => g.closest(".coverProj__by"));
        const name = letters.filter((g) => !credit.includes(g));
        for (const group of [name, credit]) {
          if (!group.length) continue;
          tween.to(group, {
            yPercent: (_: number, g: HTMLElement) => up.get(g)!, duration: P.nameOut, ease: P.nameOutEase,
            stagger: words ? P.wordOutStagger : P.nameOutStagger,
          }, at);
        }
      }
    };

    // ---- arriving: the pink is up; draw it back once the page is ready ----
    if (underCover()) {
      const still = prefersReducedMotion();
      shape = fullAtMiddle();
      draw();
      // The script has the pink and the name now; the head's full-screen
      // stand-ins can go. The name is set again, letter by letter, where the
      // stand-in stood.
      const css = getComputedStyle(document.documentElement);
      const read = (v: string) => {
        const said = css.getPropertyValue(v).trim();
        try { return said ? String(JSON.parse(said)) : ""; } catch { return ""; }
      };
      const name = read("--cover-name");
      const tail = read("--cover-tail");
      // The stand-ins go first: a project's name is measured for its scale,
      // and the head's copy beside the letters would double its width.
      const root = document.documentElement;
      const countNum = read("--cover-count");
      const countTotal = read("--cover-total");
      root.style.removeProperty("--cover-count");
      root.style.removeProperty("--cover-total");
      root.classList.remove("arriving", "arrivingProject");
      root.style.removeProperty("--cover-name");
      root.style.removeProperty("--cover-tail");
      root.style.removeProperty("--cover-k");
      const letters = setName(nameHost, name, tail || undefined);

      const ready = Promise.race([
        fontsReady(),
        new Promise((r) => setTimeout(r, T.wait)),
      ]).then(
        // Two frames: the sections' entrances arm on the same fonts promise
        // and need a frame to put their type behind its masks.
        () => new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
      );
      ready.then(() => {
        // The count stands over the pink where the page's own is, in the
        // pink's colours, and goes back to its own once the pink has drawn
        // back off it (owner, 2027-01-02).
        const real = countNum ? realCount() : null;
        if (real && countNum) {
          // Laid before the head's stand-in goes, so no frame is without it.
          count = layCount(countHost, real, countNum, countTotal, !still);
          const c = count;
          watch = () => {
            if (covers(shape, c.centre)) return;
            watch = null;
            c.tint(false);
            gsap.delayedCall(D.countTint, () => { c.remove(); if (count === c) count = null; });
          };
        }
        root.classList.remove("arrivingCount");
        // One frame after the pink is gone, so whatever the page does as its
        // motion wakes, it never holds a blob on screen.
        const done = () => requestAnimationFrame(() => markArrived());
        if (still) {
          shape.w = shape.h = 0;
          draw();
          setName(nameHost, "");
          watch = null;
          count?.remove();
          count = null;
          done();
          return;
        }
        drawBack(letters, done);
      });
    }

    // ---- leaving: a press on a link to another page floods the screen ----
    const prefetched = new Set<string>();
    const target = (e: Event): { link: HTMLAnchorElement; url: URL } | null => {
      const link = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!link) return null;
      if (link.hasAttribute("download")) return null;
      const t = link.getAttribute("target");
      if (t && t !== "_self") return null;
      let url: URL;
      try { url = new URL(link.href, location.href); } catch { return null; }
      if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return null;
      // Same page, another anchor: that is the nav's glide (components/Anchors.tsx).
      if (url.pathname === location.pathname && url.search === location.search) return null;
      if (OTHER_ROOTS.test(url.pathname)) return null;
      return { link, url };
    };

    // The next page is fetched while the pointer is on its button, so it is
    // in the cache by the time the pink has covered this one.
    const prefetch = (e: Event) => {
      const hit = target(e);
      if (!hit) return;
      const href = hit.url.pathname + hit.url.search;
      if (prefetched.has(href)) return;
      prefetched.add(href);
      const l = document.createElement("link");
      l.rel = "prefetch";
      l.href = href;
      document.head.appendChild(l);
    };

    const click = (e: MouseEvent) => {
      if (leaving) { e.preventDefault(); return; }
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (prefersReducedMotion()) return;
      const hit = target(e);
      if (!hit) return;
      e.preventDefault();
      leaving = true;
      // Pressed: the button has done its work. The cursor and the word it
      // drew on the lens go at once; the pink below takes the lens's place.
      document.documentElement.classList.add("leaving");
      tween?.kill();

      // Start from the lens if it is out round this button; else from the
      // button's own box, the size the lens would be; else (a card, a rail,
      // a key press) a pointer-sized blob where the press was.
      let from: Shape;
      if (blobNow.w >= 1 && hit.link.classList.contains("pdThumb")) {
        // A project page's PREV. / NEXT thumbnail: the pink floods out of the
        // still circle round it, and the name beside it goes up by its masks
        // (lib/pagerHover.ts; owner, 2027-01-02).
        from = { x: blobNow.x, y: blobNow.y, w: blobNow.w, h: blobNow.h };
        named = nameOut();
      } else if (lensNow.w >= 1 && lensNow.h >= 1) {
        from = { x: lensNow.x, y: lensNow.y, w: lensNow.w, h: lensNow.h };
        // A project's name on the lens leaves up by its masks, as a button's
        // word does (it used to go with the cursor in one frame).
        named = nameOut();
        // The lens's word goes with the cursor in this frame; set it again in
        // white where it stood and push it up out of its mask over the pink,
        // as the phone's tap does (owner, 2026-12-22: on the desktop the
        // pressed button's word vanished at once).
        const b = wordBox(hit.link);
        if (b.width > 0 && b.width <= C.wrapMaxWidth && b.height <= C.wrapMaxHeight) {
          const mask = tapOut(hit.link, b);
          if (mask) tapped = { mask, link: hit.link };
        }
      } else {
        const b = wordBox(hit.link);
        const standing = document.querySelector<HTMLElement>(".railName .cursorLabel:not(.cursorLabelOut)");
        const small = b.width > 0 && b.width <= C.wrapMaxWidth && b.height <= C.wrapMaxHeight;
        if (small) {
          from = { x: b.left + b.width / 2, y: b.top + b.height / 2, w: b.width + 2 * C.wrapPadX, h: b.height + 2 * C.wrapPadY };
          const mask = tapOut(hit.link, b);
          if (mask) tapped = { mask, link: hit.link };
        } else if (hit.link.classList.contains("railHit") && standing) {
          // The Works page under a finger: the project's name stands on its own lens
          // (works/RailName.tsx), and the pink floods out from that.
          const n = standing.getBoundingClientRect();
          const k = n.height / Math.max(1, standing.offsetHeight);
          const u = k * (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16;
          const [px, py] = (standing.parentElement?.dataset.pad ?? "0,0").split(",").map(Number);
          from = { x: n.left + n.width / 2, y: n.top + n.height / 2, w: n.width + 2 * px * u, h: n.height + 2 * py * u };
          named = nameOut();
        } else {
          const r = hit.link.getBoundingClientRect();
          const keyed = e.detail === 0;
          const s = C.size * C.hotScale;
          from = { x: keyed ? r.left + r.width / 2 : e.clientX, y: keyed ? r.top + r.height / 2 : e.clientY, w: s, h: s };
        }
      }
      const said = pageName(hit.link);
      // From one project to another: its count stays put over the pink and
      // the next number pushes this one up with the next name (owner, 2027-01-02).
      const nextNum = hit.link.dataset.pageCount;
      const real = nextNum ? realCount() : null;
      let note: { num: string; total: string } | null = null;
      if (real && nextNum) {
        const [n, , t] = [...real.children];
        const total = (t?.textContent ?? "").trim();
        count = layCount(countHost, real, (n?.textContent ?? "").trim(), total, false);
        note = { num: nextNum, total };
        const c = count;
        watch = () => {
          if (!covers(shape, c.centre)) return;
          watch = null;
          c.tint(true);
        };
      }
      const rollCount = note ? () => count?.roll(note!.num) : undefined;
      const go = () => {
        // The scale a project's name was drawn at goes with it, so the next
        // page's stand-in puts it in the same place before its script runs.
        const k = said.tail ? Number(getComputedStyle(nameHost.querySelector(".coverProj")!).getPropertyValue("--k")) || 1 : 1;
        try { sessionStorage.setItem(COVER_KEY, JSON.stringify({ t: Date.now(), name: said.name, tail: said.tail, k, ...(note ? { count: note.num, total: note.total } : {}) })); } catch { /* private mode: the page opens without the pink */ }
        location.assign(hit.url.href);
      };
      flood(from, said, go, rollCount);
    };

    // Back to this page from the next one: the browser may hand back the page
    // as it was left, pink and all. Take the pink down.
    const shown = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      leaving = false;
      tween?.kill();
      gsap.ticker.remove(tick);
      shape.w = shape.h = 0;
      draw();
      setName(nameHost, "");
      nameHost.style.clipPath = "";
      document.documentElement.classList.remove("leaving");
      if (tapped) { tapped.mask.remove(); tapped.link.removeAttribute("data-tapped"); tapped = null; }
      named.forEach((m) => m.remove());
      named = [];
      watch = null;
      count?.remove();
      count = null;
    };

    // The owner's panel asks for one run on this page, nowhere to go: the
    // flood from its button, then straight into the draw-back.
    const preview = (e: Event) => {
      if (leaving) return;
      const d = (e as CustomEvent<PreviewDetail>).detail;
      leaving = true;
      tween?.kill();
      document.documentElement.classList.add("leaving");
      flood({ x: d.x, y: d.y, w: d.w, h: d.h }, { name: d.name, tail: d.tail }, () => {
        const letters = Array.from(nameHost.querySelectorAll<HTMLElement>(".coverName__glyph")).filter((g) => g.getClientRects().length);
        drawBack(letters, () => {
          leaving = false;
          document.documentElement.classList.remove("leaving");
        });
      });
    };

    document.addEventListener("click", click);
    window.addEventListener(PREVIEW_EVENT, preview);
    document.addEventListener("pointerover", prefetch, { passive: true });
    document.addEventListener("touchstart", prefetch, { passive: true });
    window.addEventListener("pageshow", shown);
    return () => {
      document.removeEventListener("click", click);
      document.removeEventListener("pointerover", prefetch);
      document.removeEventListener("touchstart", prefetch);
      window.removeEventListener("pageshow", shown);
      window.removeEventListener(PREVIEW_EVENT, preview);
      gsap.ticker.remove(tick);
      tween?.kill();
      count?.remove();
    };
  }, []);

  return (
    <>
      <div ref={ref} className="pageCover" aria-hidden />
      {/* A project's count over the pink (lib/coverCount.ts). Under
          arrivingCount the head's note is drawn here, where the page's own
          count is, before any script runs. */}
      <div ref={countRef} className="coverCount" aria-hidden>
        <div className="coverCount__stand" style={{ right: r(63.5), top: r(44), gap: r(13) }}>
          <p className="pdTrim d160 coverCount__standNum" />
          <span className="coverCount__slash coverCount__standSlash" style={{ width: r(31.5), height: r(96) }} />
          <p className="pdTrim d160 coverCount__standTotal" />
        </div>
      </div>
      <div ref={nameRef} className="coverName" aria-hidden>
        <span className="coverName__line coverName__desk d160" />
        <span className="coverName__line coverName__phone m90" />
        <div className="coverProj">
          <span className="coverProj__line coverProj__head d140" />
          <span className="coverProj__line coverProj__tail d160" />
          <span className="coverProj__by">
            <span className="coverName__mask"><span className="coverName__glyph" data-field="site.name.nick">{words.site.name.nick}</span></span>
            <span className="coverName__mask"><span className="coverName__glyph">/</span></span>
            <span className="coverProj__name">
              <span className="coverName__mask"><span className="coverName__glyph" data-field="site.name.first">{words.site.name.first}</span></span>
              <span className="coverName__mask"><span className="coverName__glyph" data-field="site.name.last">{words.site.name.last}</span></span>
            </span>
          </span>
        </div>
      </div>
    </>
  );
}
