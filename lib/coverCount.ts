import gsap from "gsap";
import { tokens } from "./tokens";

/**
 * A project's count (01 / 09) over the page transition's pink, going from one
 * project to another (owner, 2027-01-02; Figma Page 117:3103).
 *
 * The count stays where it is. It is drawn twice, one copy over the other:
 * in its own colours, and in the pink's (number white, slash and total a
 * paler pink). The pink's copy is seen only where the pink is, the other only
 * where it is not, both cut by the pink's own torn edge each frame, so the
 * colours change exactly where the spreading pink passes, and on the next
 * page change back exactly where it draws back (owner, 2027-01-02: *tận dụng
 * hiệu ứng loang cursor khi chuyển trang làm mask màu*, not a fade).
 *
 * With the next project's name the next number pushes the old one up, each
 * digit in its own mask, as the preloader's count does, a little slower
 * (motion.detail.countRoll, countStagger).
 *
 * Drawn on `.coverCount` (components/PageTransition.tsx), a layer over the
 * pink laid exactly over the page's own count (`[data-count]` in
 * components/sections/Detail.tsx). Desktop board only.
 */
const D = tokens.motion.detail;
const EASE = "power4.out";

/** The page's own count, if it is on screen. */
export function realCount(): HTMLElement | null {
  const el = document.querySelector<HTMLElement>("[data-count]");
  if (!el || !el.getClientRects().length) return null;
  const r = el.getBoundingClientRect();
  if (r.bottom <= 0 || r.top >= window.innerHeight) return null;
  return el;
}

const glyphRect = (el: Element) => {
  const rg = document.createRange();
  rg.selectNodeContents(el);
  return rg.getBoundingClientRect();
};

/** A `polygon(…)` in screen px as the points of an SVG path. */
const pathOf = (polygon: string) =>
  "M" + polygon.slice(8, -1).replace(/px/g, "").split(",").map((p) => p.trim()).join(" L ") + " Z";

export type Count = {
  /** Cut both copies by the pink's shape (a screen `polygon(…)`), or none. */
  mask: (polygon: string | null) => void;
  /** The next number pushes the current one up. */
  roll: (num: string) => void;
  remove: () => void;
};

type Layer = { row: HTMLElement; cols: { el: HTMLElement; cur: HTMLElement }[]; box: HTMLElement };

/** Lays two copies of `real` (the page's `[data-count]`) in `host` showing `num` / `total`. */
export function layCount(host: HTMLElement, real: HTMLElement, num: string, total: string): Count {
  const [numEl, slashEl, totalEl] = [...real.children] as HTMLElement[];
  const cs = getComputedStyle(numEl);
  const font = { fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight, fontStyle: cs.fontStyle, letterSpacing: cs.letterSpacing, lineHeight: "1" };
  const em = parseFloat(cs.fontSize) || 160;
  const nr = numEl.getBoundingClientRect(), sr = slashEl.getBoundingClientRect();
  host.classList.add("is-live");

  const widthOf = (row: HTMLElement, d: string) => {
    const probe = document.createElement("span");
    probe.className = "coverCount__digit";
    probe.style.visibility = "hidden";
    probe.textContent = d;
    row.appendChild(probe);
    const w = probe.getBoundingClientRect().width;
    probe.remove();
    return w;
  };
  let topIn = 0, bottomAt = 0;

  const layer = (onPink: boolean): Layer => {
    const box = document.createElement("div");
    box.className = "coverCount__live";
    host.appendChild(box);
    const numColour = onPink ? "var(--color-bg)" : "var(--color-purple)";
    const rest = onPink ? "var(--color-faintOnPink)" : "var(--color-faint)";
    // The total, its glyphs on the page's.
    const tot = document.createElement("span");
    tot.className = "coverCount__part";
    Object.assign(tot.style, font, { color: rest });
    tot.textContent = total;
    box.appendChild(tot);
    const tg = glyphRect(totalEl), tc = glyphRect(tot);
    tot.style.transform = `translate(${tg.left - tc.left}px, ${tg.top - tc.top}px)`;
    // The slash: the page's own drawing.
    const slash = document.createElement("span");
    slash.className = "coverCount__slash";
    Object.assign(slash.style, { left: `${sr.left}px`, top: `${sr.top}px`, width: `${sr.width}px`, height: `${sr.height}px`, backgroundColor: rest });
    box.appendChild(slash);
    // The number: digit columns ending where the page's number ends.
    const row = document.createElement("span");
    row.className = "coverCount__num";
    Object.assign(row.style, font, { color: numColour, right: `${window.innerWidth - nr.right}px` });
    box.appendChild(row);
    const cols = [...num].map((d) => {
      const el = document.createElement("span");
      el.className = "coverCount__col";
      const cur = document.createElement("span");
      cur.className = "coverCount__digit";
      cur.textContent = d;
      el.appendChild(cur);
      row.appendChild(el);
      el.style.width = `${widthOf(row, d)}px`;
      return { el, cur };
    });
    const ng = glyphRect(numEl), rc = glyphRect(cols[0].cur);
    row.style.top = `${ng.top - rc.top}px`;
    return { row, cols, box };
  };
  const layers = [layer(false), layer(true)];

  // Each digit's mask: the page's number's box (cap height to baseline) and a little more.
  const bleed = 0.06 * em;
  const rowTop = layers[0].row.getBoundingClientRect().top;
  topIn = nr.top - rowTop - bleed;
  bottomAt = nr.bottom - rowTop + bleed;
  const clipCol = (el: HTMLElement) => {
    const h = el.getBoundingClientRect().height;
    el.style.clipPath = `inset(${topIn}px -0.6em ${h - bottomAt}px -0.6em)`;
  };
  layers.forEach((l) => l.cols.forEach((c) => clipCol(c.el)));
  const travel = bottomAt - topIn + 0.04 * em;

  let tl: gsap.core.Timeline | null = null;
  const count: Count = {
    mask(polygon) {
      const [own, pink] = layers;
      if (!polygon) {
        own.box.style.clipPath = "";
        pink.box.style.clipPath = "inset(50%)";
        return;
      }
      const vw = window.innerWidth, vh = window.innerHeight;
      pink.box.style.clipPath = polygon;
      own.box.style.clipPath = `path(evenodd, "M-10 -10 H${vw + 10} V${vh + 10} H-10 Z ${pathOf(polygon)}")`;
    },
    roll(next) {
      tl?.progress(1);
      tl = gsap.timeline();
      layers.forEach((l) => {
        while (l.cols.length < next.length) {
          const el = document.createElement("span");
          el.className = "coverCount__col";
          el.style.width = "0px";
          const cur = document.createElement("span");
          cur.className = "coverCount__digit";
          el.appendChild(cur);
          l.row.prepend(el);
          clipCol(el);
          l.cols.unshift({ el, cur });
        }
        const padded = next.padStart(l.cols.length, " ");
        // Every column moves, as the preloader's does (owner, 2026-12-19).
        l.cols.forEach((c, i) => {
          const d = padded[i].trim();
          const t = i * D.countStagger;
          const prev = c.cur;
          const fresh = document.createElement("span");
          fresh.className = "coverCount__digit";
          fresh.textContent = d;
          gsap.set(fresh, { y: travel });
          c.el.appendChild(fresh);
          tl!.to(fresh, { y: 0, duration: D.countRoll, ease: EASE }, t);
          tl!.to(prev, { y: -travel, duration: D.countRoll, ease: EASE, onComplete: () => prev.remove() }, t);
          tl!.to(c.el, { width: d ? widthOf(l.row, d) : 0, duration: D.countRoll, ease: EASE }, t);
          c.cur = fresh;
        });
      });
    },
    remove() {
      tl?.kill();
      layers.forEach((l) => l.box.remove());
      if (!host.querySelector(".coverCount__live")) host.classList.remove("is-live");
    },
  };
  count.mask(null);
  return count;
}
