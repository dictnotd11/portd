import { breakLines } from "./cursorLabel";
import { tokens } from "./tokens";

/**
 * A project's name in white on the pink lens: its lines, their masks, and how
 * it comes and goes. Used by the cursor (components/Cursor.tsx) and by the
 * phone's Works page, where the lens stands by the middle poster
 * (components/works/RailName.tsx).
 */
const C = tokens.motion.cursor;
const D = tokens.motion.duration;
const S = tokens.motion.stagger;
const R = tokens.motion.reel;

let measure: CanvasRenderingContext2D | null = null;
const pen = () => (measure ??= document.createElement("canvas").getContext("2d"));

/** The name set as real text, `size` px high, in lines no wider than `maxWidth`, tracked by `tracking` em. */
export function buildName(text: string, { size, maxWidth, tracking = -0.05 }: { size: number; maxWidth: number; tracking?: number }) {
  const widthOf = (str: string) => {
    const m = pen();
    if (!m) return str.length * size * 0.5;
    m.font = `400 ${size}px ${getComputedStyle(document.documentElement).getPropertyValue("--font-sans") || "sans-serif"}`;
    return m.measureText(str).width + tracking * size * Math.max(0, str.length - 1);
  };
  const node = document.createElement("div");
  node.className = "cursorLabel";
  node.style.fontSize = `${size}px`;
  node.style.letterSpacing = `${tracking}em`;
  node.style.setProperty("--label-out", `${C.labelOut}s`);
  node.style.setProperty("--label-in", `${D.micro}s`);
  node.style.setProperty("--label-stagger", `${S.micro}s`);
  node.replaceChildren(
    ...breakLines(text, widthOf, maxWidth).map((line) => {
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
}

/**
 * Each line of the name is its own mask (owner, 2026-12-22: the name's
 * leave was not the site's leave). Its top edge closes on the line's
 * own ink, so a line on its way up never shows over the line above;
 * its lower edge is let down for descenders. `--out` is how far up the
 * line must go to be wholly behind that top edge.
 *
 * `scale`: how much smaller than its own size the name is drawn on screen.
 */
export function maskLines(node: HTMLElement, scale = 1) {
  const lines = [...node.querySelectorAll<HTMLElement>(":scope > .cursorLabelLine")];
  const pencil = pen();
  lines.forEach((line, i) => {
    const text = line.firstElementChild as HTMLElement;
    const box = line.getBoundingClientRect();
    const height = box.height / scale;
    const r = document.createRange();
    r.selectNodeContents(text);
    const q = [...r.getClientRects()][0];
    let inkTop = 0, inkBottom = height;
    if (q && pencil) {
      const cs = getComputedStyle(text);
      pencil.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const m = pencil.measureText(text.textContent ?? "");
      const base = (q.top - box.top) / scale + (q.height / scale - (m.fontBoundingBoxAscent + m.fontBoundingBoxDescent)) / 2 + m.fontBoundingBoxAscent;
      inkTop = base - m.actualBoundingBoxAscent;
      inkBottom = base + m.actualBoundingBoxDescent;
    }
    const top = Math.min(0, inkTop - 0.5);
    // The lower edge right under the line's own ink (lib/maskup.ts, edgeUnder).
    const under = inkBottom + 1.5;
    line.style.clipPath = `inset(${top.toFixed(1)}px -0.3em ${(height - under).toFixed(1)}px -0.3em)`;
    line.style.setProperty("--out", `${(-(inkBottom - top + 1)).toFixed(1)}px`);
    line.style.setProperty("--in", `${(under - inkTop + 1).toFixed(1)}px`);
    line.style.setProperty("--i", String(i));
  });
}

/** A name taking another's place: it waits below its lines' edges for `gap` seconds, then rises. */
export function riseName(node: HTMLElement, gap: number = R.rowGap) {
  node.classList.add("cursorLabelWait");
  node.style.setProperty("--label-gap", `${gap}s`);
  requestAnimationFrame(() => requestAnimationFrame(() => node.classList.replace("cursorLabelWait", "cursorLabelIn")));
}

/** Sends a shown name up behind its lines' top edges, then removes it. */
export function sendOff(node: HTMLElement, leaving: Set<HTMLElement>) {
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
}
