"use client";

import { useEffect, useRef } from "react";
import gsap from "gsap";
import { prefersReducedMotion } from "@/lib/motion";
import { tokens } from "@/lib/tokens";
import { lensNow, tornPolygon, wordBox } from "@/lib/lens";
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
 * Added here: over a button or link the trail melts into a pink lens that
 * spreads from the head's own size and place until it wraps the button, inside a torn-ink edge that
 * keeps boiling (the edge of hover-17's turbulent lens). The button's word is
 * drawn again on the lens in white, rolling as the word under it rolls. The
 * lens leans a little toward the pointer and follows the button if the page
 * scrolls under it. Over anything clickable that is too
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
        return { el, x: -999, y: -999, lag, scale: 1 };
      });

      const aim = { x: -999, y: -999 };
      let inside = false;
      let hot = false;
      // The lens: centre, size and corner, eased toward the button it wraps,
      // or toward nothing at the pointer when there is none.
      let wrapEl: Element | null = null;
      // The white copy of the wrapped button's word, laid on the lens. It
      // stays with the last button until the lens has shrunk away.
      let copyOf: Element | null = null;
      let copy: HTMLElement | null = null;
      // How far the copy's word sits from the word underneath once the two
      // boxes are lined up: a word can sit low or inset in its own box by
      // rules the copy, taken out of its place, does not carry.
      let nudge: { x: number; y: number } | null = null;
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
        nudge = null;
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
          line.style.clipPath = `inset(${top.toFixed(1)}px -0.3em -0.45em -0.3em)`;
          line.style.setProperty("--out", `${(-(inkBottom - top + 1)).toFixed(1)}px`);
          line.style.setProperty("--in", `${(box.height + 0.45 * C.labelSize - inkTop + 1).toFixed(1)}px`);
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
        t?.closest?.("[data-cursor='off']") ? null : (t?.closest?.("[data-cursor-label]") ?? null);
      const lens = { x: -999, y: -999, w: 0, h: 0 };
      // Changing shape (owner, 2026-12-22: soft and unhurried, spreading like
      // the page transition's pink). Each change of what the lens is for —
      // a word, a name, nothing — starts a run from the shape it has now to
      // the new one, over cursor.morphIn (morphOut back into the trail), on
      // motion.ease.morph, eased on the area it covers. The goal is read live
      // every frame, so a run follows a button the page scrolls, and the
      // pointer when the lens is drawing back into it.
      const ease = gsap.parseEase(tokens.motion.ease.morph);
      let goalOf: unknown = null;
      let run = { p: 1, dur: C.morphIn as number, x: 0, y: 0, w: 0, h: 0, out: false };
      let squeeze = 1;
      const startRun = (out: boolean) => {
        let { x, y, w, h } = lens;
        if (w < 1 || h < 1) {
          // Out of nothing: the lens starts as the head, where the head is.
          const head = blobs[0];
          const d = C.size * Math.max(0.2, head.scale);
          x = head.x; y = head.y; w = h = d;
        }
        run = { p: 0, dur: out ? C.morphOut : C.morphIn, x, y, w, h, out };
      };
      // Size at e along the run, so that the area grows on the ease, not the
      // width: the flood is felt evenly, as in the page transition.
      const sizeAt = (e: number, tw: number, th: number) => {
        const a0 = run.w * run.h, a1 = tw * th;
        const a = a0 + (a1 - a0) * e;
        const dw = tw - run.w, dh = th - run.h;
        // (run.w + dw·s)(run.h + dh·s) = a, solved for s in [0, 1].
        const A = dw * dh, B = run.w * dh + run.h * dw, Cc = a0 - a;
        let k = e;
        if (Math.abs(A) > 1e-6) {
          const disc = B * B - 4 * A * Cc;
          if (disc >= 0) {
            const r1 = (-B + Math.sqrt(disc)) / (2 * A), r2 = (-B - Math.sqrt(disc)) / (2 * A);
            k = r1 >= -1e-6 && r1 <= 1 + 1e-6 ? r1 : r2;
          }
        } else if (Math.abs(B) > 1e-6) k = -Cc / B;
        k = Math.min(1, Math.max(0, k));
        return { w: run.w + dw * k, h: run.h + dh * k };
      };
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
        inside && !gliding && !hot && !wrapEl && !labelEl && now - movedAt >= C.topIdle * 1000 && atEnd() &&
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
        const el = t?.closest?.("[data-cursor='off']") ? null : (t?.closest?.(WRAP) ?? null);
        if (!el) return null;
        const b = wordBox(el);
        return b.width > 0 && b.width <= C.wrapMaxWidth && b.height <= C.wrapMaxHeight ? el : null;
      };
      const drawLens = () => {
        Object.assign(lensNow, { x: lens.x, y: lens.y, w: lens.w, h: lens.h, boil });
        if (lens.w < 1 || lens.h < 1) {
          setLens("visibility", "hidden");
          dropCopy();
          dropLabel();
          return;
        }
        const j = still ? 0 : C.jag;
        const w = lens.w, h = lens.h;
        const ox = w / 2 + j, oy = h / 2 + j;
        // Small lenses keep a smaller tear, so the pointer-sized lens is round.
        const amp = j * Math.min(1, Math.min(w, h) / 40);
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
          const b = copyOf.getBoundingClientRect();
          copy.style.width = `${b.width}px`;
          copy.style.height = `${b.height}px`;
          const at = (dx: number, dy: number) =>
            (copy!.style.transform = `translate3d(${b.left - (lens.x - ox) + dx}px, ${b.top - (lens.y - oy) + dy}px, 0)`);
          if (!nudge) {
            at(0, 0);
            const want = wordBox(copyOf), got = wordBox(copy);
            nudge = { x: want.left - got.left, y: want.top - got.top };
          }
          at(nudge.x, nudge.y);
        }
      };
      let frame = 0;
      let last = performance.now();
      document.documentElement.classList.add("cursorOn");

      const loop = (now: number) => {
        const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
        last = now;
        let moving = false;
        // Turning into the scroll-to-top cursor, or back, at an even pace
        // over cursor.topIn, shown on an ease in and out.
        const goal = wantsTop(now) ? 1 : 0;
        if (still) topP = goal;
        else if (goal > topP) topP = Math.min(1, topP + dt / C.topIn);
        else if (goal < topP) topP = Math.max(0, topP - dt / C.topIn);
        const topE = topP * topP * (3 - 2 * topP);
        if (topP !== goal) moving = true;
        blobs.forEach((b, i) => {
          const k = still ? 1 : 1 - Math.exp(-dt / b.lag);
          b.x += (aim.x - b.x) * k;
          b.y += (aim.y - b.y) * k;
          const holding = !wrapEl && !labelEl && now < holdUntil;
          const lensed = wrapEl || labelEl || holding;
          const want = lensed ? 0 : i === 0 && hot ? C.hotScale : 1 - topE;
          if (!still && run.p < 1 && (lensed || run.out)) {
            // The trail melts into the lens on the lens's own run, and grows
            // back under it as the lens draws back into the head.
            const e = ease(run.p);
            b.scale = run.out ? Math.max(b.scale, e) : Math.min(b.scale, 1 - e);
          } else if (!still && lens.w >= 1 && !lensed && run.out) b.scale = Math.min(b.scale, 0);
          else b.scale += (want - b.scale) * (still ? 1 : 1 - Math.exp(-dt / C.hotLag));
          if (Math.abs(aim.x - b.x) > 0.05 || Math.abs(aim.y - b.y) > 0.05 || Math.abs(want - b.scale) > 0.002) moving = true;
          b.el.style.transform = `translate3d(${b.x}px, ${b.y}px, 0) scale(${b.scale})`;
        });
        // The lens: zoom out round the button, leaning toward the pointer; or
        // back down into the pointer once there is no button.
        let tx = aim.x, ty = aim.y, tw = 0, th = 0;
        if (labelEl) {
          // The name can change under a still pointer (the page scrolled to
          // the next project): it is read again every frame.
          const name = labelEl.getAttribute("data-cursor-label") ?? "";
          if (name !== labelText) setLabel(name);
          tw = labelBox.w + 2 * C.labelPadX;
          th = labelBox.h + 2 * C.labelPadY;
        } else if (!wrapEl && now < holdUntil) {
          // A name on its way out: the lens holds until it is gone.
          tw = holdW;
          th = holdH;
          moving = true;
        } else if (wrapEl) {
          const b = wordBox(wrapEl);
          const cx = b.left + b.width / 2, cy = b.top + b.height / 2;
          tx = cx + (aim.x - cx) * C.magnet;
          ty = cy + (aim.y - cy) * C.magnet;
          tw = b.width + 2 * C.wrapPadX;
          th = b.height + 2 * C.wrapPadY;
        }
        // What the lens is for now; a change starts a new run.
        const holdingNow = !wrapEl && !labelEl && now < holdUntil;
        const aimFor: unknown = labelEl ?? wrapEl ?? (holdingNow ? "hold" : null);
        if (aimFor !== goalOf) {
          // Drawing back only if there is a lens to draw back.
          if (aimFor || lens.w >= 1) startRun(!aimFor);
          goalOf = aimFor;
        }
        if (!aimFor) {
          // Back into the head: its own size, where the head is.
          const head = blobs[0];
          tx = head.x; ty = head.y; tw = th = C.size;
        }
        squeeze += (1 - squeeze) * (still ? 1 : 1 - Math.exp(-dt / C.hotLag));
        if (still) {
          lens.x = tx; lens.y = ty;
          lens.w = aimFor ? tw : 0; lens.h = aimFor ? th : 0;
          run.p = 1;
        } else if (run.p < 1) {
          run.p = Math.min(1, run.p + dt / run.dur);
          const e = ease(run.p);
          const sz = sizeAt(e, tw, th);
          lens.x = run.x + (tx - run.x) * e;
          lens.y = run.y + (ty - run.y) * e;
          lens.w = sz.w * squeeze;
          lens.h = sz.h * (squeeze * 0.9 + 0.1);
          // Drawn back into the head: the trail takes over.
          if (run.p >= 1 && !aimFor) lens.w = lens.h = 0;
          moving = true;
        } else if (aimFor) {
          // Open: keep up with the button (a scroll) and the lean, softly.
          const kl = 1 - Math.exp(-dt / C.wrapLag);
          lens.x += (tx - lens.x) * kl;
          lens.y += (ty - lens.y) * kl;
          lens.w += (tw * squeeze - lens.w) * kl;
          lens.h += (th * (squeeze * 0.9 + 0.1) - lens.h) * kl;
        } else lens.w = lens.h = 0;
        if (!wrapEl && !labelEl && topP > 0) {
          // The scroll-to-top lens sits on the pointer and opens with topP.
          lens.x = aim.x;
          lens.y = aim.y;
          lens.w = lens.h = C.topSize * topE;
        }
        boil += dt * C.jagSpeed;
        drawLens();
        showArrow(wrapEl || labelEl ? 0 : topE);
        if (topP > 0 && !still) moving = true; // its edge keeps boiling
        if ((wrapEl || labelEl) && !still) moving = true; // the edge keeps boiling
        if (aimFor && (Math.abs(tw - lens.w) > 0.1 || Math.abs(th - lens.h) > 0.1 || Math.abs(tx - lens.x) > 0.1 || Math.abs(ty - lens.y) > 0.1)) moving = true;
        if (Math.abs(1 - squeeze) > 0.002) moving = true;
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
          if (atEnd()) idleTimer = window.setTimeout(wake, C.topIdle * 1000 + 20);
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
        hot = !!t?.closest?.(HOT) && !t?.closest?.("[data-cursor='off']");
        const named = pickLabel(t);
        const next = named ? null : pickWrap(t);
        // A lens that is not out yet starts at the pointer, so it grows from the cursor.
        if ((next || named) && !wrapEl && !labelEl && lens.w < 1) { lens.x = aim.x; lens.y = aim.y; }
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
        hot = !!t?.closest?.(HOT) && !t?.closest?.("[data-cursor='off']");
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
        if (topP < 0.5 || wrapEl || labelEl || hot || e.button !== 0) return;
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
        blobs[0].scale *= C.pressScale;
        // A press squeezes the lens too, a touch, and it springs back.
        if (wrapEl || labelEl) squeeze = 0.94;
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
        <filter id="cursor-goo">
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
