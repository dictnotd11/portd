import gsap from "gsap";
import { tokens } from "./tokens";

/**
 * A project's count (01 / 12) over the page transition's pink, going from one
 * project to another (owner, 2027-01-02; Figma Page 117:3103).
 *
 * The count stays where it is. As the pink reaches it the number turns white
 * and the slash and total fade to a paler pink; with the next project's name
 * the next number pushes the old one up, each digit in its own mask, as the
 * preloader's count does (components/Preloader.tsx). On the next page it
 * stands there over the pink, and once the pink has drawn back off it, it
 * only goes back to its own colours. It never moves.
 *
 * Drawn on `.coverCount` (components/PageTransition.tsx), a layer over the
 * pink, laid exactly over the page's own count (`[data-count]` in
 * components/sections/Detail.tsx). Desktop board only.
 */
const P = tokens.motion.preloader;
const D = tokens.motion.detail;
const EASE = "power4.out";

export type CountNote = { num: string; total: string };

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

export type Count = {
  /** Its middle, in screen px, for the pink to test against. */
  centre: { x: number; y: number };
  /** Number white, slash and total pale (or back to their own colours). */
  tint: (onPink: boolean, now?: boolean) => void;
  /** The next number pushes the current one up. */
  roll: (num: string) => void;
  remove: () => void;
};

/**
 * Lays a live copy of `real` (the page's `[data-count]`) in `host` showing
 * `num` / `total`, in the pink's colours if `onPink`.
 */
export function layCount(host: HTMLElement, real: HTMLElement, num: string, total: string, onPink: boolean): Count {
  const [numEl, slashEl, totalEl] = [...real.children] as HTMLElement[];
  const live = document.createElement("div");
  live.className = "coverCount__live";
  host.appendChild(live);
  host.classList.add("is-live");
  const cs = getComputedStyle(numEl);
  const font = { fontFamily: cs.fontFamily, fontSize: cs.fontSize, fontWeight: cs.fontWeight, fontStyle: cs.fontStyle, letterSpacing: cs.letterSpacing, lineHeight: "1" };
  const em = parseFloat(cs.fontSize) || 160;
  const nr = numEl.getBoundingClientRect(), sr = slashEl.getBoundingClientRect(), tr = totalEl.getBoundingClientRect();
  const colours = (on: boolean) => ({
    num: on ? "var(--color-bg)" : "var(--color-purple)",
    rest: on ? "var(--color-faintOnPink)" : "var(--color-faint)",
  });
  const c0 = colours(onPink);

  // The total: a copy set where the page's stands, its glyphs on the page's.
  const tot = document.createElement("span");
  tot.className = "coverCount__part";
  Object.assign(tot.style, font, { color: c0.rest });
  tot.textContent = total;
  live.appendChild(tot);
  const tg = glyphRect(totalEl), tc = glyphRect(tot);
  tot.style.transform = `translate(${tg.left - tc.left}px, ${tg.top - tc.top}px)`;

  // The slash: the page's own drawing, in whatever colour it is given.
  const slash = document.createElement("span");
  slash.className = "coverCount__slash";
  Object.assign(slash.style, {
    left: `${sr.left}px`, top: `${sr.top}px`, width: `${sr.width}px`, height: `${sr.height}px`,
    backgroundColor: c0.rest,
  });
  live.appendChild(slash);

  // The number: a row of digit columns ending where the page's number ends,
  // each column a mask from just over the cap height to just under the baseline.
  const row = document.createElement("span");
  row.className = "coverCount__num";
  Object.assign(row.style, font, { color: c0.num, right: `${window.innerWidth - nr.right}px` });
  live.appendChild(row);
  const widthOf = (d: string) => {
    const probe = document.createElement("span");
    probe.className = "coverCount__digit";
    probe.style.visibility = "hidden";
    probe.textContent = d;
    row.appendChild(probe);
    const w = probe.getBoundingClientRect().width;
    probe.remove();
    return w;
  };
  type Col = { el: HTMLSpanElement; cur: HTMLSpanElement };
  const cols: Col[] = [];
  const addCol = (d: string, at: "start" | "end") => {
    const el = document.createElement("span");
    el.className = "coverCount__col";
    const cur = document.createElement("span");
    cur.className = "coverCount__digit";
    cur.textContent = d;
    el.appendChild(cur);
    if (at === "end") row.appendChild(el); else row.prepend(el);
    el.style.width = `${widthOf(d)}px`;
    const col = { el, cur };
    if (at === "end") cols.push(col); else cols.unshift(col);
    return col;
  };
  [...num].forEach((d) => addCol(d, "end"));
  // Glyphs on the page's glyphs.
  const ng = glyphRect(numEl), rc = glyphRect(cols[0].cur);
  row.style.top = `${ng.top - rc.top}px`;
  // Masks: the page's number's box (cap height to baseline) and a little more.
  const bleed = 0.12 * em;
  const rowTop = row.getBoundingClientRect().top;
  const topIn = nr.top - rowTop - bleed;
  const bottomAt = nr.bottom - rowTop + bleed;
  const clip = () => cols.forEach((c) => {
    const h = c.el.getBoundingClientRect().height;
    c.el.style.clipPath = `inset(${topIn}px -0.6em ${h - bottomAt}px -0.6em)`;
  });
  clip();
  const travel = bottomAt - topIn + 0.04 * em;

  let tl: gsap.core.Timeline | null = null;
  const parts = () => ({ num: row, rest: [tot, slash] });
  return {
    centre: { x: (nr.left + tr.right) / 2, y: (Math.min(nr.top, sr.top) + Math.max(nr.bottom, sr.bottom)) / 2 },
    tint(on, now = false) {
      const c = colours(on);
      const { num: n, rest } = parts();
      if (now) { n.style.color = c.num; tot.style.color = c.rest; slash.style.backgroundColor = c.rest; return; }
      gsap.to(n, { color: c.num, duration: D.countTint, ease: "power1.inOut" });
      gsap.to(tot, { color: c.rest, duration: D.countTint, ease: "power1.inOut" });
      gsap.to(rest[1], { backgroundColor: c.rest, duration: D.countTint, ease: "power1.inOut" });
    },
    roll(next) {
      tl?.progress(1);
      while (cols.length < next.length) { const c = addCol("", "start"); c.el.style.width = "0px"; clip(); }
      const padded = next.padStart(cols.length, " ");
      tl = gsap.timeline();
      // Every column moves, as the preloader's does (owner, 2026-12-19).
      cols.forEach((c, i) => {
        const d = padded[i].trim();
        const t = i * P.countStagger;
        const prev = c.cur;
        const fresh = document.createElement("span");
        fresh.className = "coverCount__digit";
        fresh.textContent = d;
        gsap.set(fresh, { y: travel });
        c.el.appendChild(fresh);
        tl!.to(fresh, { y: 0, duration: P.count, ease: EASE }, t);
        tl!.to(prev, { y: -travel, duration: P.count, ease: EASE, onComplete: () => prev.remove() }, t);
        tl!.to(c.el, { width: d ? widthOf(d) : 0, duration: P.count, ease: EASE }, t);
        c.cur = fresh;
      });
    },
    remove() {
      tl?.kill();
      gsap.killTweensOf([row, tot, slash]);
      live.remove();
      if (!host.querySelector(".coverCount__live")) host.classList.remove("is-live");
    },
  };
}

/** Whether the circle-ish shape (centre x, y; size w × h) covers point p. */
export function covers(s: { x: number; y: number; w: number; h: number }, p: { x: number; y: number }, pad = 0) {
  if (s.w < 1 || s.h < 1) return false;
  const dx = (p.x - s.x) / (s.w / 2 + pad), dy = (p.y - s.y) / (s.h / 2 + pad);
  return dx * dx + dy * dy <= 1;
}
