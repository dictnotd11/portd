"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/motion";
import { tokens } from "@/lib/tokens";
import { drawnAs, lensNow, tornPolygon, wordBox } from "@/lib/lens";
import { breakLines } from "@/lib/cursorLabel";
import { jumpTo, settle } from "@/lib/smoothScroll";

/**
 * The cursor: a short trail of pink blobs that runs after the pointer and
 * melts into one shape as it goes.
 *
 * It is the cursor from the Framer version of this site (its "Circle Cursor"
 * component), measured off the live page: five circles in the button pink,
 * 36 px at the head down to 20 at the tail, each chasing the pointer on its
 * own time constant so the trail stretches when the hand moves and gathers
 * into one round blob when it stops. A blur-and-threshold filter is what
 * makes them read as one liquid shape instead of five dots.
 *
 * Added here: over a button or link the trail melts away and the cursor zooms
 * out into a pink lens that wraps the button, inside a torn-ink edge that
 * keeps boiling (the edge of hover-17's turbulent lens). The head stays on the
 * pointer under the lens, so the cursor never stops following the hand. The button's word is
 * drawn again on the lens in white, rolling as the word under it rolls. The
 * lens stays on the pointer and only changes its shape: it is never pulled to
 * the button (owner, 2026-12-23). Over anything clickable that is too
 * big to wrap (a card, a rail) the head swells instead.
 *
 * Over a place that names something (`data-cursor-label`: the Works page's
 * middle poster) the lens follows the pointer and carries that name in white,
 * as big as the name needs: set in as few lines as fit, evenly, never ending
 * on an orphan word (lib/cursorLabel.ts). Figma 44:2742.
 *
 * Scroll to top (owner, 2026-12-22): once the page has been read to the end
 * of the Footer, a pointer held still over nothing clickable grows, in
 * cursor.topIn (0.2 s), into a slightly bigger lens with a white arrow
 * pointing up; any movement turns it back into the trail at the same pace.
 * A click on it glides the page back to the top. Over a button or a name the
 * usual lens wins.
 *
 * Over the grey tab of the Go to row (`data-cursor="plain"`, the page you are
 * on) it does none of this: it passes as over bare page.
 *
 * Only for a mouse or trackpad — a finger has no cursor — and with motion
 * turned down the trail is dropped and the head simply sits on the pointer.
 */
const C = tokens.motion.cursor;
const D = tokens.motion.duration;
const S = tokens.motion.stagger;
const R = tokens.motion.reel;
const HOT = "a, button, [role='button'], label, summary, .label, [data-cursor='hot'], [data-tilt], [data-cardrail]";
// Every red label is wrapped, the ones with no case study yet included: they
// look and roll like every other button, so the cursor treats them the same.
const WRAP = "a, button, [role='button'], summary, .label, [data-cursor='wrap']";
// Pink already, and it answers the pointer itself (the Archive's corner
// button): the whole trail melts into it, so nothing covers its sign.
const MELT = "[data-cursor='melt']";
// The grey tab of the Go to row (owner, 2026-12-23): the cursor passes over it
// as over bare page.
const PLAIN = "[data-cursor='plain']";
const OFF = `[data-cursor='off'], ${MELT}, ${PLAIN}`;

/* Smooth change of shape (owner, 2026-12-22: "không cần cố làm nó liquid mà
   chỉ cần smooth việc đổi shape"). One number — the lens's width or height,
   a blob's scale — eased to its goal on a cubic
   that starts from the speed it already has and ends at rest. A run starts
   only when the cursor is given something new to do (`start`): a goal that
   merely moves (a button under a scroll) is followed inside the run. Starting
   again on every move of the goal kept the ease in its slow first moment, and
   the lens hung behind a moving pointer (BUGS H7). */
class Glide {
  v = 0; vel = 0;
  private from = 0; private v0 = 0; private t = 0; private dur = 0;
  /** Take a value as it is, at rest. */
  set(v: number) { this.v = v; this.vel = 0; this.t = this.dur = 0; }
  start(dur: number) { this.from = this.v; this.v0 = this.vel; this.t = 0; this.dur = dur; }
  /** Returns whether the run is still on. */
  step(goal: number, dt: number) {
    this.t = Math.min(this.dur, this.t + dt);
    if (this.t >= this.dur) { this.v = goal; this.vel = 0; return false; }
    const p = this.t / this.dur, D = this.dur, p2 = p * p, p3 = p2 * p;
    this.v = (2 * p3 - 3 * p2 + 1) * this.from + (p3 - 2 * p2 + p) * this.v0 * D + (-2 * p3 + 3 * p2) * goal;
    this.vel = ((6 * p2 - 6 * p) * this.from + (3 * p2 - 4 * p + 1) * this.v0 * D + (-6 * p2 + 6 * p) * goal) / D;
    return true;
  }
}

export default function Cursor() {
  const layer = useRef<HTMLDivElement>(null);
  const lensRef = useRef<HTMLDivElement>(null);
  const inkRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = layer.current;
    const lensEl = lensRef.current;
    const ink = inkRef.current;
    if (!host || !lensEl || !ink) return;
    const lensEls = [lensEl, ink];
    const setLens = (k: "visibility" | "width" | "height" | "transform" | "clipPath", v: string) => {
      lensEl.style[k] = v;
      ink.style[k] = v;
    };
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    let stop: (() => void) | null = null;

    const start = () => {
      stop?.();
      stop = null;
      if (!fine.matches) return;
      const still = prefersReducedMotion();
      const count = still ? 1 : C.count;
      const blobs = Array.from({ length: count }, (_, i) => {
        const el = document.createElement("div");
        const size = count < 2 ? C.size : C.size + ((C.tailSize - C.size) * i) / (count - 1);
        el.className = "cursorBlob";
        el.style.width = el.style.height = `${size}px`;
        el.style.margin = `${-size / 2}px 0 0 ${-size / 2}px`;
        host.appendChild(el);
        // Head fastest, tail slowest: the time constants run evenly between.
        const lag = count < 2 ? C.lead : C.lead + ((C.trail - C.lead) * i) / (count - 1);
        return { el, x: -999, y: -999, lag, size, want: 1, loose: 1, glide: new Glide() };
      });
      blobs.forEach((b) => b.glide.set(1));
      // The goo filter is paid for by area, every frame: the layer is kept to
      // the box round the trail, not the whole window. Its size moves in
      // steps, so it is not made anew each frame.
      const box = { w: 0, h: 0 };
      const fitLayer = () => {
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (const b of blobs) {
          if (b.glide.v < 0.01) continue;
          const m = (b.size / 2) * b.glide.v + 3 * C.goo;
          x0 = Math.min(x0, b.x - m); x1 = Math.max(x1, b.x + m);
          y0 = Math.min(y0, b.y - m); y1 = Math.max(y1, b.y + m);
        }
        const none = x0 > x1;
        host.style.visibility = none ? "hidden" : "visible";
        // Chromium can still draw the filter of a hidden, empty layer: a black
        // square stood where the trail had been (bug H21).
        host.style.filter = none ? "none" : "";
        if (none) return;
        x0 = Math.floor(x0); y0 = Math.floor(y0);
        const w = Math.ceil((x1 - x0) / 64) * 64, h = Math.ceil((y1 - y0) / 64) * 64;
        if (w !== box.w) host.style.width = `${(box.w = w)}px`;
        if (h !== box.h) host.style.height = `${(box.h = h)}px`;
        host.style.transform = `translate3d(${x0}px, ${y0}px, 0)`;
        for (const b of blobs) b.el.style.transform = `translate3d(${b.x - x0}px, ${b.y - y0}px, 0) scale(${b.glide.v})`;
      };

      const aim = { x: -999, y: -999 };
      let inside = false;
      let hot = false;
      let melted = false;
      // On the grey tab: no scroll-to-top cursor either.
      let plain = false;
      // The lens: centre (the pointer) and size, eased to the size of the word
      // it is for, or to nothing when there is none.
      let wrapEl: Element | null = null;
      // The white copy of the wrapped button's word, laid on the lens. It
      // stays with the last button until the lens has shrunk away.
      let copyOf: Element | null = null;
      let copy: HTMLElement | null = null;
      // The copy's own layout, in its own px, measured once: its box, its
      // word's box, and where the word's middle sits from the box's middle (a
      // word can sit low, or to one side). The copy is placed by its word, so
      // on a card that tilts under the pointer it stays on it.
      let set: { w: number; h: number; ww: number; wh: number; x: number; y: number } | null = null;
      const dropCopy = () => { copy?.remove(); copy = null; copyOf = null; };
      // Names on their way out. Onto a button they go at once, so a name
      // never sits over the button's word (BUGS F5).
      const leaving = new Set<HTMLElement>();
      const makeCopy = (el: Element) => {
        dropCopy();
        leaving.forEach((n) => n.remove());
        leaving.clear();
        holdUntil = 0;
        const c = el.cloneNode(true) as HTMLElement;
        const cs = getComputedStyle(el);
        c.removeAttribute("href");
        c.removeAttribute("id");
        c.setAttribute("aria-hidden", "true");
        c.setAttribute("tabindex", "-1");
        c.classList.add("cursorInkWord");
        for (const k of ["fontFamily", "fontSize", "fontWeight", "fontStyle", "letterSpacing", "lineHeight", "textTransform", "textAlign", "whiteSpace"] as const) c.style[k] = cs[k];
        // A button placed by inline left/top is set where it is measured instead.
        Object.assign(c.style, { position: "absolute", left: "0", top: "0", right: "auto", bottom: "auto", margin: "0" });
        ink.appendChild(c);
        copy = c;
        copyOf = el;
        set = null;
        // Next frame, roll it, so it rolls in step with the word underneath.
        requestAnimationFrame(() => c.classList.add("cursorInkRoll"));
      };
      // The name on the lens, when the pointer is over something that names
      // itself. Set as real text in the ink layer and measured there.
      let labelEl: Element | null = null;
      let labelText = "";
      let labelNode: HTMLElement | null = null;
      const labelBox = { w: 0, h: 0 };
      let measure: CanvasRenderingContext2D | null = null;
      const widthOf = (str: string) => {
        if (!measure) measure = document.createElement("canvas").getContext("2d");
        if (!measure) return str.length * C.labelSize * 0.5;
        measure.font = `400 ${C.labelSize}px ${getComputedStyle(document.documentElement).getPropertyValue("--font-sans") || "sans-serif"}`;
        // Tracking is -0.05em, as the frame sets it.
        return measure.measureText(str).width - 0.05 * C.labelSize * Math.max(0, str.length - 1);
      };
      /**
       * Each line of the name is its own mask (owner, 2026-12-22: the name's
       * leave was not the site's leave). Its top edge closes on the line's
       * own ink, so a line on its way up never shows over the line above;
       * its lower edge is let down for descenders. `--out` is how far up the
       * line must go to be wholly behind that top edge.
       */
      const maskLines = (node: HTMLElement) => {
        const lines = [...node.querySelectorAll<HTMLElement>(":scope > .cursorLabelLine")];
        if (!measure) measure = document.createElement("canvas").getContext("2d");
        lines.forEach((line, i) => {
          const text = line.firstElementChild as HTMLElement;
          const box = line.getBoundingClientRect();
          const r = document.createRange();
          r.selectNodeContents(text);
          const q = [...r.getClientRects()][0];
          let inkTop = 0, inkBottom = box.height;
          if (q && measure) {
            const cs = getComputedStyle(text);
            measure.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
            const m = measure.measureText(text.textContent ?? "");
            const base = q.top + (q.height - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
            inkTop = base - m.actualBoundingBoxAscent - box.top;
            inkBottom = base + m.actualBoundingBoxDescent - box.top;
          }
          const top = Math.min(0, inkTop - 0.5);
          // The lower edge right under the line's own ink (lib/maskup.ts, edgeUnder).
          const under = inkBottom + 1.5;
          line.style.clipPath = `inset(${top.toFixed(1)}px -0.3em ${(box.height - under).toFixed(1)}px -0.3em)`;
          line.style.setProperty("--out", `${(-(inkBottom - top + 1)).toFixed(1)}px`);
          line.style.setProperty("--in", `${(under - inkTop + 1).toFixed(1)}px`);
          line.style.setProperty("--i", String(i));
        });
        return lines.length;
      };
      const buildLabel = (text: string) => {
        const node = document.createElement("div");
        node.className = "cursorLabel";
        node.style.fontSize = `${C.labelSize}px`;
        node.style.setProperty("--label-out", `${C.labelOut}s`);
        node.style.setProperty("--label-in", `${D.micro}s`);
        node.style.setProperty("--label-stagger", `${S.micro}s`);
        node.replaceChildren(
          ...breakLines(text, widthOf, C.labelMaxWidth).map((line) => {
            const mask = document.createElement("span");
            mask.className = "cursorLabelLine";
            const span = document.createElement("span");
            span.className = "cursorLabelText";
            span.textContent = line;
            mask.appendChild(span);
            return mask;
          }),
        );
        return node;
      };
      /** Sends a shown name up behind its lines' top edges, then removes it. */
      const sendOff = (node: HTMLElement, at: string) => {
        node.style.transform = at;
        // A line that had not finished rising goes back down the way it came,
        // never up across the spot the new name is about to take.
        node.querySelectorAll<HTMLElement>(":scope > .cursorLabelLine").forEach((line) => {
          const t = line.firstElementChild as HTMLElement | null;
          const y = t ? new DOMMatrixReadOnly(getComputedStyle(t).transform).m42 || parseFloat(getComputedStyle(t).translate.split(" ")[1] ?? "0") : 0;
          if (y > 0.5) line.style.setProperty("--out", line.style.getPropertyValue("--in"));
        });
        const n = node.querySelectorAll(":scope > .cursorLabelLine").length;
        node.classList.remove("cursorLabelIn", "cursorLabelWait");
        node.classList.add("cursorLabelOut");
        leaving.add(node);
        window.setTimeout(() => { node.remove(); leaving.delete(node); }, (C.labelOut + S.micro * Math.max(0, n - 1)) * 1000 + 40);
      };
      const setLabel = (text: string) => {
        if (text === labelText && labelNode) return;
        // A name already showing under a still pointer (the page scrolled to
        // the next project) leaves up, and the new one rises from below a
        // moment later, as one text taking another's place does on the site.
        const replacing = !!(labelNode && labelText && !still);
        if (labelNode) {
          if (replacing) sendOff(labelNode, labelNode.style.transform);
          else labelNode.remove();
        }
        labelNode = buildLabel(text);
        ink.appendChild(labelNode);
        labelText = text;
        labelBox.w = labelNode.offsetWidth;
        labelBox.h = labelNode.offsetHeight;
        maskLines(labelNode);
        if (replacing) {
          const node = labelNode;
          node.classList.add("cursorLabelWait");
          node.style.setProperty("--label-gap", `${R.rowGap}s`);
          requestAnimationFrame(() => requestAnimationFrame(() => node.classList.replace("cursorLabelWait", "cursorLabelIn")));
        }
      };
      let outTimer = 0;
      // While a name leaves, the lens holds this size until holdUntil.
      let holdUntil = 0, holdW = 0, holdH = 0;
      const dropLabel = () => {
        window.clearTimeout(outTimer);
        labelNode?.remove();
        labelNode = null;
        labelText = "";
      };
      // Leaving the name (owner, 2026-12-21): it is pushed up out of the lens
      // at once, cursor.labelOut, instead of riding the closing lens down,
      // which kept it on screen long enough to sit over the next button's word.
      // Going straight onto a button it is simply gone.
      const dropLabelSoon = (ontoButton: boolean) => {
        if (!labelNode || !labelText) return;
        if (ontoButton || still) { dropLabel(); return; }
        // The lens stays open, the size it was, until the last line is out:
        // closing at once cut the name off with the lens instead of letting
        // it leave (owner, 2026-12-22). Then it closes onto the pointer.
        const n = labelNode.querySelectorAll(":scope > .cursorLabelLine").length;
        holdUntil = performance.now() + (C.labelOut + S.micro * Math.max(0, n - 1)) * 1000;
        holdW = labelBox.w + 2 * C.labelPadX;
        holdH = labelBox.h + 2 * C.labelPadY;
        // Each line up behind its own top edge, top line first, on
        // ease.settle so it moves on the first frame; the node goes with it.
        sendOff(labelNode, labelNode.style.transform);
        labelNode = null;
        labelText = "";
      };
      const pickLabel = (t: Element | null) =>
        t?.closest?.(OFF) ? null : (t?.closest?.("[data-cursor-label]") ?? null);
      const lens = { x: -999, y: -999, w: 0, h: 0 };
      // Its place is the pointer's, always: nothing draws it to the button
      // (owner, 2026-12-23: a cursor that feels stuck to the button is a
      // fail). Only its size eases.
      const glides = { w: new Glide(), h: new Glide() };
      // The wrapped word's box, as last measured by the loop.
      let word: { left: number; top: number; width: number; height: number } | null = null;
      // What the lens is for: a new run starts when this changes.
      let shapeFor: Element | string | null = null;
      let boil = 0;
      // Scroll to top: how far the cursor has turned into it (0 the trail,
      // 1 the lens with the arrow), when the pointer last moved, and the
      // arrow laid on the ink layer.
      let topP = 0;
      let movedAt = performance.now();
      let idleTimer = 0;
      let arrow: HTMLElement | null = null;
      let gliding = 0;
      // Read to the end: the foot of the page is in the window.
      const atEnd = () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      const wantsTop = (now: number) =>
        inside && !gliding && !hot && !melted && !plain && !wrapEl && !labelEl && now - movedAt >= C.topIdle * 1000 && atEnd() &&
        !document.documentElement.classList.contains("leaving");
      const showArrow = (e: number) => {
        if (e <= 0.001) { if (arrow) arrow.style.visibility = "hidden"; return; }
        if (!arrow) {
          arrow = document.createElement("div");
          arrow.className = "cursorTopArrow";
          arrow.innerHTML = `<svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V4"/><path d="M5 11l7-7 7 7"/></svg>`;
          arrow.style.width = arrow.style.height = `${C.topArrow}px`;
          ink.appendChild(arrow);
        }
        const j = still ? 0 : C.jag;
        arrow.style.visibility = "visible";
        // Centred in the lens, rising a little into place as it opens.
        arrow.style.transform = `translate3d(${lens.w / 2 + j - C.topArrow / 2}px, ${lens.h / 2 + j - C.topArrow / 2 + (1 - e) * 8}px, 0) scale(${0.6 + 0.4 * e})`;
        arrow.style.opacity = `${e}`;
      };
      // The glide back to the top: it eases in, then slows evenly into the
      // top. It goes by what is left each frame, so a section that changes
      // the page's height on the way up (the Services fold, ExtraPoster
      // coming back) does not throw it off. The reader's own scroll stops it.
      const stopGlide = () => {
        if (!gliding) return;
        cancelAnimationFrame(gliding);
        gliding = 0;
        window.removeEventListener("wheel", stopGlide);
        window.removeEventListener("touchstart", stopGlide);
        window.removeEventListener("keydown", stopGlide);
      };
      const glideToTop = () => {
        stopGlide();
        // Smooth scroll's own glide would pull the page back to where it was going.
        settle();
        if (still) { jumpTo(0); return; }
        const t0 = performance.now();
        let prev = t0;
        const step = (now: number) => {
          const dt = Math.min(0.05, (now - prev) / 1000);
          prev = now;
          const y = window.scrollY;
          if (y <= 0.5) { stopGlide(); return; }
          const ramp = Math.min(1, (now - t0) / 300);
          const k = 1 - Math.exp(-dt / C.topGlide);
          const d = Math.max(Math.min(y, 1.5), y * k * ramp * ramp);
          window.scrollTo(0, Math.max(0, y - d));
          gliding = requestAnimationFrame(step);
        };
        gliding = requestAnimationFrame(step);
        window.addEventListener("wheel", stopGlide, { passive: true });
        window.addEventListener("touchstart", stopGlide, { passive: true });
        window.addEventListener("keydown", stopGlide);
      };
      const pickWrap = (t: Element | null) => {
        // Owner tools (the tuning panels) opt out: a lens over a slider is in the way.
        const el = t?.closest?.(OFF) ? null : (t?.closest?.(WRAP) ?? null);
        if (!el) return null;
        // Over the same button the loop's own measure serves: the page is
        // not measured again for every move.
        const b = el === wrapEl && word ? word : wordBox(el);
        if (!(b.width > 0 && b.width <= C.wrapMaxWidth && b.height <= C.wrapMaxHeight)) return null;
        // A box far wider than its word (Contact's heading): away from the
        // word there is nothing to show on the lens, so the head only swells.
        const dx = Math.max(b.left - aim.x, aim.x - b.left - b.width), dy = Math.max(b.top - aim.y, aim.y - b.top - b.height);
        return dx <= C.wrapPadX && dy <= C.wrapPadY ? el : null;
      };
      type Box = { left: number; top: number; width: number; height: number };
      // `at0`, the button's own box, `as0`, how it is drawn, and `word0`, its
      // word's box, are read before anything is written in the frame, so drawing never makes the
      // browser lay the page out twice.
      const drawLens = (at0: Box | null, as0: DOMMatrix | null, word0: Box | null) => {
        Object.assign(lensNow, { x: lens.x, y: lens.y, w: lens.w, h: lens.h, boil });
        if (lens.w < 1 || lens.h < 1) {
          setLens("visibility", "hidden");
          // Not yet open (it eases out of nothing) is not closed: the word
          // and the name stay while the lens is still for them.
          if (!wrapEl) dropCopy();
          if (!labelEl) dropLabel();
          return;
        }
        const j = still ? 0 : C.jag;
        const w = lens.w, h = lens.h;
        const ox = w / 2 + j, oy = h / 2 + j;
        // The tear fades out towards the head's size, so the lens that opens
        // from the head, and closes onto it, is as round as the head.
        const amp = j * Math.min(1, Math.max(0, Math.min(w, h) - C.size) / 24);
        setLens("visibility", "visible");
        setLens("width", `${w + 2 * j}px`);
        setLens("height", `${h + 2 * j}px`);
        setLens("transform", `translate3d(${lens.x - ox}px, ${lens.y - oy}px, 0)`);
        setLens("clipPath", tornPolygon(lens.x, lens.y, w, h, { pad: j, amp, grain: C.jagScale, boil }));
        if (labelNode && labelText) {
          // The name sits in the middle of the lens; the torn edge clips it
          // while the lens is still opening.
          labelNode.style.transform = `translate3d(${ox - labelBox.w / 2}px, ${oy - labelBox.h / 2}px, 0)`;
        }
        if (copy && copyOf) {
          const b = at0 ?? copyOf.getBoundingClientRect();
          // Drawn as the page draws the word, scaled or tilted (BUGS H15).
          const m = as0 ?? drawnAs(copyOf);
          const want = word0 ?? wordBox(copyOf);
          const x0 = want.left + want.width / 2, y0 = want.top + want.height / 2;
          const [ma, mb, mc, md] = [m.a, m.b, m.c, m.d].map(Math.abs);
          // An element's own size, worked back from the box it fills on screen.
          const own = (q: Box) => {
            const det = ma * md - mb * mc;
            return { w: (md * q.width - mc * q.height) / det, h: (ma * q.height - mb * q.width) / det };
          };
          const at = (w: number, h: number, dx: number, dy: number, k: number) => {
            copy!.style.width = `${w}px`;
            copy!.style.height = `${h}px`;
            const x = x0 - k * (m.a * dx + m.c * dy), y = y0 - k * (m.b * dx + m.d * dy);
            copy!.style.transform = `translate3d(${x - (lens.x - ox) - w / 2}px, ${y - (lens.y - oy) - h / 2}px, 0) matrix(${k * m.a}, ${k * m.b}, ${k * m.c}, ${k * m.d}, 0, 0)`;
          };
          if (!set) {
            const { w, h } = own(b);
            at(w, h, 0, 0, 1);
            const got = wordBox(copy), size = own(got);
            const dx = got.left + got.width / 2 - x0, dy = got.top + got.height / 2 - y0, det = m.a * m.d - m.b * m.c;
            set = { w, h, ww: size.w, wh: size.h, x: (m.d * dx - m.c * dy) / det, y: (m.a * dy - m.b * dx) / det };
          }
          // Perspective: a card turned in depth draws its far side smaller.
          at(set.w, set.h, set.x, set.y, want.width / (ma * set.ww + mc * set.wh));
        }
      };
      let frame = 0;
      let last = performance.now();
      document.documentElement.classList.add("cursorOn");

      const loop = (now: number) => {
        const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
        last = now;
        let moving = false;
        // Every measure of the page first, every write after.
        word = wrapEl ? wordBox(wrapEl) : null;
        const copyBox = copy && copyOf ? copyOf.getBoundingClientRect() : null;
        const copyAs = copy && copyOf ? drawnAs(copyOf) : null;
        const copyWord = !copy || !copyOf ? null : copyOf === wrapEl ? word : wordBox(copyOf);
        // Turning into the scroll-to-top cursor, or back, at an even pace
        // over cursor.topIn, shown on an ease in and out.
        const goal = wantsTop(now) ? 1 : 0;
        if (still) topP = goal;
        else if (goal > topP) topP = Math.min(1, topP + dt / C.topIn);
        else if (goal < topP) topP = Math.max(0, topP - dt / C.topIn);
        const topE = topP * topP * (3 - 2 * topP);
        if (topP !== goal) moving = true;
        blobs.forEach((b, i) => {
          const holding = !wrapEl && !labelEl && now < holdUntil;
          // Under a lens the trail melts away, but the head stays: it is
          // covered by the lens, and the moment the pointer is out of it the
          // cursor is there, at the pointer, at full speed.
          const covered = !!(wrapEl || labelEl || holding);
          // The trail comes out of a closing lens tight on the head and is let
          // go little by little; a lens opening, it is drawn in to the head as
          // it melts. Left to its own pace it stretched the shape out again
          // while the lens drew it in, and was cut off in one frame on the way
          // onto a word (BUGS H13).
          b.loose = covered ? Math.max(0, b.loose - dt / C.shapeIn) : Math.min(1, b.loose + dt / C.shapeOut);
          const lag = blobs[0].lag + (b.lag - blobs[0].lag) * b.loose * b.loose;
          const k = still ? 1 : 1 - Math.exp(-dt / lag);
          b.x += (aim.x - b.x) * k;
          b.y += (aim.y - b.y) * k;
          const want = melted && !covered ? 0 : i === 0 ? (covered ? 1 : hot ? C.hotScale : 1 - topE) : covered ? 0 : 1 - topE;
          // The scroll-to-top turn is eased already, by topE.
          if (still || (topP > 0 && !covered && !hot)) b.glide.set(want);
          else {
            if (Math.abs(want - b.want) > 0.001) b.glide.start(covered ? C.shapeIn : C.hotLag);
            if (b.glide.step(want, dt)) moving = true;
          }
          b.want = want;
          if (Math.abs(aim.x - b.x) > 0.05 || Math.abs(aim.y - b.y) > 0.05) moving = true;
        });
        fitLayer();
        // The lens: zoom out round the button, staying on the pointer; or
        // back down to nothing there once there is no button.
        let tw = 0, th = 0;
        let job: Element | string | null = null;
        if (labelEl) {
          // The name can change under a still pointer (the page scrolled to
          // the next project): it is read again every frame.
          const name = labelEl.getAttribute("data-cursor-label") ?? "";
          if (name !== labelText) setLabel(name);
          tw = labelBox.w + 2 * C.labelPadX;
          th = labelBox.h + 2 * C.labelPadY;
          job = `name:${name}`;
        } else if (!wrapEl && now < holdUntil) {
          // A name on its way out: the lens holds until it is gone.
          tw = holdW;
          th = holdH;
          job = "holding";
          moving = true;
        } else if (word) {
          tw = word.width + 2 * C.wrapPadX;
          th = word.height + 2 * C.wrapPadY;
          job = wrapEl;
        }
        const head = blobs[0];
        if (job !== shapeFor) {
          shapeFor = job;
          const dur = tw > 0 ? C.shapeIn : C.shapeOut;
          // Taking over from the scroll-to-top lens, from the size it has.
          if (topP > 0 && glides.w.v < lens.w) { glides.w.set(lens.w); glides.h.set(lens.h); }
          // It opens from the head's own size: from nothing, it came out from
          // under the head already at speed.
          if (tw > 0 && glides.w.v < C.size) { glides.w.set(C.size); glides.h.set(C.size); }
          glides.w.start(dur); glides.h.start(dur);
        }
        // Closing, it comes to rest at the head's size and is gone there, under
        // it. Eased to nothing, it went in under the head at full speed and the
        // shape stopped dead (BUGS H13). With no head to end on (the corner
        // button, outside the window) it does close to nothing.
        const closing = !job && glides.w.v > 0;
        const rest = closing && !still && inside && !melted ? C.size : 0;
        const goals = { w: job ? tw : rest, h: job ? th : rest };
        let easing = false;
        for (const k of ["w", "h"] as const) {
          if (still) glides[k].set(goals[k]);
          else if (glides[k].step(goals[k], dt)) easing = true;
        }
        if (easing) moving = true;
        else if (closing) { glides.w.set(0); glides.h.set(0); }
        lens.x = head.x;
        lens.y = head.y;
        lens.w = Math.max(0, glides.w.v);
        lens.h = Math.max(0, glides.h.v);
        if (!wrapEl && !labelEl && topP > 0) {
          // The scroll-to-top lens sits on the pointer and opens with topP.
          // The last button's word goes with its own lens, not on into this one.
          if (glides.w.v < 1) dropCopy();
          lens.x = aim.x;
          lens.y = aim.y;
          lens.w = Math.max(lens.w, C.topSize * topE);
          lens.h = Math.max(lens.h, C.topSize * topE);
        }
        boil += dt * C.jagSpeed;
        drawLens(copyBox, copyAs, copyWord);
        showArrow(wrapEl || labelEl ? 0 : topE);
        if (topP > 0 && !still) moving = true; // its edge keeps boiling
        if ((wrapEl || labelEl) && !still) moving = true; // the edge keeps boiling
        // At rest the loop stops; the next movement starts it again.
        frame = moving ? requestAnimationFrame(loop) : 0;
      };
      const wake = () => {
        if (!frame) {
          last = performance.now();
          frame = requestAnimationFrame(loop);
        }
      };

      const move = (e: PointerEvent) => {
        if (e.pointerType === "touch") return;
        if (Math.abs(e.clientX - aim.x) + Math.abs(e.clientY - aim.y) > 0.5) {
          movedAt = performance.now();
          // Once it has stood still long enough the loop looks again.
          window.clearTimeout(idleTimer);
          // (Whether the page is at its end is asked then, not on every move.)
          idleTimer = window.setTimeout(() => { if (atEnd()) wake(); }, C.topIdle * 1000 + 20);
        }
        aim.x = e.clientX;
        aim.y = e.clientY;
        if (!inside) {
          // Coming in from outside: the trail starts where the pointer is,
          // not wherever it was flung to on the way out.
          inside = true;
          blobs.forEach((b) => { b.x = aim.x; b.y = aim.y; });
          host.style.opacity = "1";
        }
        const t = e.target as Element | null;
        hot = !!t?.closest?.(HOT) && !t?.closest?.(OFF);
        plain = !!t?.closest?.(PLAIN);
        melted = !!t?.closest?.(MELT);
        const named = pickLabel(t);
        const next = named ? null : pickWrap(t);
        if (named) {
          dropCopy();
          setLabel(named.getAttribute("data-cursor-label") ?? "");
        } else if (labelEl) dropLabelSoon(!!next);
        if (next && next !== copyOf) makeCopy(next);
        labelEl = named;
        wrapEl = next;
        wake();
      };
      // The page can scroll a button out from under a still pointer.
      const rescan = () => {
        if (!inside) return;
        const t = document.elementFromPoint(aim.x, aim.y);
        hot = !!t?.closest?.(HOT) && !t?.closest?.(OFF);
        plain = !!t?.closest?.(PLAIN);
        melted = !!t?.closest?.(MELT);
        const was = labelEl;
        labelEl = pickLabel(t);
        wrapEl = labelEl ? null : pickWrap(t);
        if (labelEl) { dropCopy(); setLabel(labelEl.getAttribute("data-cursor-label") ?? ""); }
        else if (was) dropLabelSoon(!!wrapEl);
        if (wrapEl && wrapEl !== copyOf) makeCopy(wrapEl);
        window.clearTimeout(idleTimer);
        if (atEnd()) idleTimer = window.setTimeout(wake, C.topIdle * 1000 + 20);
        wake();
      };
      // A click on the scroll-to-top cursor takes the page back to the top.
      const click = (e: MouseEvent) => {
        if (topP < 0.5 || wrapEl || labelEl || hot || plain || e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        topP = 0;
        movedAt = performance.now();
        glideToTop();
        wake();
      };
      // Leaving the window, the trail is thrown on in the direction it was
      // going and fades as it goes, rather than freezing at the edge.
      const leave = (e: PointerEvent) => {
        if (e.relatedTarget) return;
        inside = false;
        wrapEl = null;
        labelEl = null;
        const head = blobs[0];
        const dx = e.clientX - head.x;
        const dy = e.clientY - head.y;
        const len = Math.hypot(dx, dy) || 1;
        aim.x = e.clientX + (dx / len) * C.fling;
        aim.y = e.clientY + (dy / len) * C.fling;
        host.style.opacity = "0";
        wake();
      };
      const down = () => {
        const head = blobs[0].glide;
        head.set(head.v * C.pressScale);
        head.start(C.hotLag);
        // A press squeezes the lens too, a touch, and it springs back.
        if (wrapEl || labelEl) {
          glides.w.set(glides.w.v * 0.94); glides.w.start(C.shapeIn);
          glides.h.set(glides.h.v * 0.9); glides.h.start(C.shapeIn);
        }
        wake();
      };

      window.addEventListener("pointermove", move, { passive: true });
      document.documentElement.addEventListener("pointerleave", leave);
      window.addEventListener("pointerdown", down, { passive: true });
      window.addEventListener("scroll", rescan, { passive: true, capture: true });
      window.addEventListener("click", click, { capture: true });
      stop = () => {
        window.removeEventListener("click", click, { capture: true });
        window.clearTimeout(idleTimer);
        stopGlide();
        arrow?.remove();
        arrow = null;
        cancelAnimationFrame(frame);
        window.removeEventListener("pointermove", move);
        document.documentElement.removeEventListener("pointerleave", leave);
        window.removeEventListener("pointerdown", down);
        window.removeEventListener("scroll", rescan, { capture: true });
        blobs.forEach((b) => b.el.remove());
        lensEls.forEach((el) => (el.style.visibility = "hidden"));
        dropCopy();
        labelNode?.remove();
        labelNode = null;
        labelText = "";
        host.style.opacity = "0";
        document.documentElement.classList.remove("cursorOn");
      };
    };

    start();
    fine.addEventListener("change", start);
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
    rm.addEventListener("change", start);
    return () => {
      fine.removeEventListener("change", start);
      rm.removeEventListener("change", start);
      stop?.();
    };
  }, []);

  return (
    <>
    <div className="cursor" aria-hidden>
      <svg width="0" height="0" style={{ position: "absolute" }}>
        <filter id="cursor-goo" x="0" y="0" width="1" height="1">
          <feGaussianBlur in="SourceGraphic" stdDeviation={tokens.motion.cursor.goo} result="blur" />
          <feColorMatrix in="blur" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 35 -10" />
        </filter>
      </svg>
      <div ref={layer} className="cursorBlobs" />
      <div ref={lensRef} className="cursorLens" />
      <div ref={inkRef} className="cursorLens cursorInk" />
    </div>
    </>
  );
}
