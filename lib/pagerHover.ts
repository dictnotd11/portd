import gsap from "gsap";
import { blobNow, lensNow, tornPolygon } from "./lens";
import { buildName, maskLines, riseName, sendOff } from "./cursorName";
import { prefersReducedMotion } from "./motion";
import { tokens } from "./tokens";

/**
 * Over a project page's PREV. / NEXT thumbnail (owner, 2027-01-02; Figma
 * Hover Next 220:14519, Hover Previous 222:14659).
 *
 * The cursor spreads, from where the pointer is, into a torn pink circle
 * round the thumbnail, behind it, and the word PREV. / NEXT turns white on
 * it. Beside the circle, towards the page, the project's name stands on a
 * torn pink of its own, which spreads open in place. Neither follows the
 * pointer: they only spread, and close again when it leaves (owner: *nó sẽ
 * đứng yên cho đó và nó chỉ có hiệu ứng là lan thôi chứ không có di chuyển
 * theo cursor*). The cursor's own trail melts into them (`data-cursor="melt"`).
 *
 * The name is the cursor's kind of name (lib/cursorName.ts), so a press sends
 * it up by its masks as the page transition floods out of the circle
 * (components/PageTransition.tsx, blobNow and nameOut).
 *
 * Only for a mouse or trackpad on the desktop board. With motion turned down
 * both stand open at once.
 */
const D = tokens.motion.detail;
const C = tokens.motion.cursor;

export function pagerHover(board: HTMLElement): () => void {
  const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
  if (!fine.matches) return () => {};
  const still = prefersReducedMotion();
  const offs: (() => void)[] = [];
  let boil = lensNow.boil;
  let live = 0;
  const tick = () => { boil += (gsap.ticker.deltaRatio(60) / 60) * C.jagSpeed; draws.forEach((d) => d()); };
  const draws = new Set<() => void>();
  const wake = (draw: () => void) => {
    draws.add(draw);
    if (!live++) gsap.ticker.add(tick);
  };
  const rest = (draw: () => void) => {
    if (!draws.delete(draw)) return;
    if (!--live) gsap.ticker.remove(tick);
  };

  const pill = document.createElement("div");
  pill.className = "pdPill";
  pill.setAttribute("aria-hidden", "true");
  document.body.appendChild(pill);
  offs.push(() => pill.remove());
  const leaving = new Set<HTMLElement>();

  board.querySelectorAll<HTMLElement>(".pdPager").forEach((pager) => {
    const thumb = pager.querySelector<HTMLElement>(".pdThumb");
    if (!thumb) return;
    const right = pager.dataset.side === "next";
    const blob = document.createElement("span");
    blob.className = "pdBlob";
    blob.setAttribute("aria-hidden", "true");
    pager.prepend(blob);
    thumb.setAttribute("data-cursor", "melt");
    offs.push(() => { blob.remove(); thumb.removeAttribute("data-cursor"); });

    // Where the circle grows from (the pointer) and to (round the thumbnail).
    const s = { p: 0, q: 0, fx: 0, fy: 0 };
    let name: HTMLElement | null = null;
    // The name the pink is sized by: the one showing, or the one leaving.
    let sized: HTMLElement | null = null;
    let nw = 0, nh = 0;
    let tl: gsap.core.Timeline | null = null;
    let over = false;

    const draw = () => {
      const t = thumb.getBoundingClientRect();
      const pr = pager.getBoundingClientRect();
      const u = t.width / 95;
      const j = C.jag;
      // The circle: from the cursor's size at the pointer to D.blob round the thumbnail.
      let cx = t.left + t.width / 2, cy = t.top + t.height / 2;
      // The circle fills the screen's corner past the thumbnail, torn edge
      // and all, as the Figma frames run it off the edge (owner, 2027-01-02:
      // a sliver of the page showed in the corner): if the corner lies
      // outside it, it is moved towards the corner until it does not.
      {
        const kx = right ? window.innerWidth : 0, ky = window.innerHeight;
        const reach = (D.blob * u) / 2 - 2.5 * j;
        const d = Math.hypot(kx - cx, ky - cy);
        if (d > reach) { cx += ((kx - cx) * (d - reach)) / d; cy += ((ky - cy) * (d - reach)) / d; }
      }
      const size = C.size + (D.blob * u - C.size) * s.p;
      const x = s.fx + (cx - s.fx) * s.p, y = s.fy + (cy - s.fy) * s.p;
      Object.assign(blobNow, over || s.p > 0.02 ? { x, y, w: size, h: size } : { x: 0, y: 0, w: 0, h: 0 });
      if (s.p <= 0.001) { blob.style.visibility = "hidden"; }
      else {
        const amp = j * Math.min(1, Math.max(0, size - C.size) / 24);
        blob.style.visibility = "visible";
        blob.style.width = blob.style.height = `${size + 2 * j}px`;
        blob.style.transform = `translate3d(${x - pr.left - size / 2 - j}px, ${y - pr.top - size / 2 - j}px, 0)`;
        blob.style.clipPath = tornPolygon(x, y, size, size, { pad: j, amp, grain: C.jagScale, boil });
      }
      // The name's pink: full size beside the circle, spread from its own middle.
      if (!sized || s.q <= 0.001) { pill.style.visibility = "hidden"; return; }
      const W = nw + 2 * D.pillPadX * u, H = nh + 2 * D.pillPadY * u;
      // Beside the circle, only just touching it (owner, 2027-01-02): the
      // pink is a capsule, so its end nearest the circle is a half circle;
      // that half circle's centre sits pillTouch inside the two radii apart.
      const py = t.top - D.pillLift * u - H / 2;
      const R = (D.blob * u) / 2, rr = H / 2;
      const dy = cy - py;
      const dx = Math.sqrt(Math.max(0, (R + rr - D.pillTouch * u) ** 2 - dy * dy));
      const end = right ? cx - dx : cx + dx; // the half circle's centre
      const px = right ? end + rr - W / 2 : end - rr + W / 2;
      const w = Math.max(1, W * s.q), h = Math.max(1, H * s.q);
      const amp = j * Math.min(1, Math.max(0, Math.min(w, h) - C.size) / 24);
      pill.style.visibility = "visible";
      pill.style.width = `${W + 2 * j}px`;
      pill.style.height = `${H + 2 * j}px`;
      pill.style.transform = `translate3d(${px - W / 2 - j}px, ${py - H / 2 - j}px, 0)`;
      // Drawn at full size and cut to the spreading shape: the name never moves.
      const cut = tornPolygon(px, py, w, h, { pad: j, amp, grain: C.jagScale, boil });
      pill.style.clipPath = cut.replace(/(-?[\d.]+)px (-?[\d.]+)px/g, (_, a, b) => `${(+a + (W - w) / 2).toFixed(1)}px ${(+b + (H - h) / 2).toFixed(1)}px`);
      sized.style.transform = `translate3d(${j + D.pillPadX * u}px, ${j + D.pillPadY * u}px, 0)`;
    };

    const enter = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      if (document.documentElement.classList.contains("leaving")) return;
      over = true;
      if (s.p <= 0.001) { s.fx = e.clientX; s.fy = e.clientY; }
      pager.classList.add("is-lit");
      const u = thumb.getBoundingClientRect().width / 95;
      leaving.forEach((n) => n.remove());
      leaving.clear();
      name?.remove();
      name = buildName(thumb.dataset.pagerName ?? "", { size: D.pillSize * u, maxWidth: D.pillMaxWidth * u });
      pill.appendChild(name);
      maskLines(name);
      sized = name;
      nw = name.offsetWidth; nh = name.offsetHeight;
      tl?.kill();
      wake(draw);
      if (still) { s.p = s.q = 1; draw(); return; }
      riseName(name, D.pillDelay + 0.12);
      tl = gsap.timeline()
        .to(s, { p: 1, duration: D.spread, ease: "power3.out" }, 0)
        .to(s, { q: 1, duration: D.spread, ease: "power3.out" }, D.pillDelay);
    };
    const leave = (e: PointerEvent) => {
      if (!over) return;
      over = false;
      if (document.documentElement.classList.contains("leaving")) return;
      pager.classList.remove("is-lit");
      s.fx = e.clientX; s.fy = e.clientY;
      tl?.kill();
      if (name) { const n = name; name = null; if (still) n.remove(); else sendOff(n, leaving); }
      const done = () => { sized = null; rest(draw); draw(); };
      if (still) { s.p = s.q = 0; done(); return; }
      // The name goes up first; its pink closes as the last line is out.
      tl = gsap.timeline({ onComplete: done })
        .to(s, { p: 0, duration: C.shapeOut, ease: "power2.inOut" }, 0)
        .to(s, { q: 0, duration: C.shapeOut, ease: "power2.inOut" }, C.labelOut * 0.6);
    };
    thumb.addEventListener("pointerenter", enter);
    thumb.addEventListener("pointerleave", leave);
    offs.push(() => {
      thumb.removeEventListener("pointerenter", enter);
      thumb.removeEventListener("pointerleave", leave);
      tl?.kill();
      rest(draw);
    });
  });

  return () => {
    offs.forEach((f) => f());
    gsap.ticker.remove(tick);
    Object.assign(blobNow, { x: 0, y: 0, w: 0, h: 0 });
  };
}
