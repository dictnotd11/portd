/**
 * How much smaller (or larger) than laid out `el` is drawn: its ancestors'
 * scales multiplied, 1 on a board drawn at its own size. A box read off the
 * screen (getBoundingClientRect) is in drawn px and a style is written in laid
 * out px, so whatever measures one to write the other goes through this: the
 * Archive's board in a short window, a held section drawn smaller to fit.
 */
export function drawnScale(el: Element): number {
  let k = 1;
  for (let p = el.parentElement; p; p = p.parentElement) {
    const cs = getComputedStyle(p);
    if (cs.transform !== "none") {
      const m = new DOMMatrix(cs.transform);
      k *= Math.hypot(m.a, m.b);
    }
    if (cs.scale && cs.scale !== "none") k *= parseFloat(cs.scale) || 1;
  }
  return Math.abs(k - 1) < 0.001 || !(k > 0) ? 1 : k;
}
