"use client";

import { drawnScale } from "./drawnScale";
import { keepPlace } from "./keepPlace";

/**
 * A paragraph, cut into lines, each behind a mask of its own.
 *
 * The house move for a block of copy is one line at a time: the lines come up
 * from behind their own edges in reading order — the move the display type
 * makes word by word, read at paragraph speed.
 *
 * The lines are read off the browser's own layout, not worked out again. The
 * splitter this replaced measured line breaks with every word wrapped in a box
 * of its own, and a word in a box cannot be broken: "user-centric" went to the
 * next line whole while the paragraph itself broke it after the hyphen, so the
 * last two lines were different lines during the entrance than after it, and
 * the copy visibly re-flowed the moment the masks came down. Here every
 * character is asked which line box it is in, and each line is built from
 * exactly the characters the browser put on it — so the split paragraph is the
 * paragraph, and taking the split down changes nothing anyone can see.
 *
 * Inline styling survives: a run of text inside a coloured span is rebuilt
 * inside a copy of that span on whichever lines it reaches. The first-line
 * indent is put on the first line alone.
 */
export type LineSplit = {
  lines: HTMLElement[];
  /** Put the paragraph's own markup back. */
  revert: () => void;
};

type Run = { node: Text; from: number; to: number; line: number };

/** Every text node under `root`, in document order. */
function textNodes(root: HTMLElement): Text[] {
  const out: Text[] = [];
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) out.push(n as Text);
  return out;
}

/** Which line each run of characters sits on, read off the layout. */
function measure(el: HTMLElement): Run[] {
  // On screen: the characters' boxes are read there, and a board drawn small
  // has its lines closer together than half its own font size.
  const em = (parseFloat(getComputedStyle(el).fontSize) || 16) * drawnScale(el);
  const range = document.createRange();
  const runs: Run[] = [];
  let line = 0;
  let top: number | null = null;
  for (const node of textNodes(el)) {
    const text = node.data;
    let from = 0;
    for (let i = 0; i < text.length; i++) {
      // White space belongs to the line it follows: a space at the end of a
      // line has no box worth trusting, so only ink decides where lines break.
      if (/\s/.test(text[i])) continue;
      range.setStart(node, i);
      range.setEnd(node, i + 1);
      // WebKit gives the first letter after a break inside a word (user-|centric)
      // two boxes: an empty one at the end of the line before, then its own.
      const boxes = [...range.getClientRects()];
      const r = boxes.find((b) => b.width > 0) ?? boxes.find((b) => b.height > 0);
      if (!r) continue;
      if (top === null) { top = r.top; continue; }
      if (r.top > top + em * 0.5) {
        if (i > from) runs.push({ node, from, to: i, line });
        from = i;
        line += 1;
        top = r.top;
      }
    }
    if (text.length > from) runs.push({ node, from, to: text.length, line });
  }
  range.detach();
  return runs;
}

/** The chain of inline elements between a text node and the paragraph. */
function chain(node: Node, root: HTMLElement): HTMLElement[] {
  const out: HTMLElement[] = [];
  for (let p = node.parentElement; p && p !== root; p = p.parentElement) out.unshift(p);
  return out;
}

export function lineSplit(els: HTMLElement[]): LineSplit {
  // Every line stays exactly where the paragraph had it (lib/keepPlace.ts).
  return keepPlace(els, () => buildLines(els), ".revealLine-mask");
}

function buildLines(els: HTMLElement[]): LineSplit {
  const lines: HTMLElement[] = [];
  const undo: (() => void)[] = [];

  els.forEach((el) => {
    const runs = measure(el);
    if (!runs.length) return;
    const count = runs[runs.length - 1].line + 1;
    const indent = getComputedStyle(el).textIndent;

    // Build each line from its runs, each run inside copies of the inline
    // elements it was nested in.
    const built: HTMLElement[] = [];
    for (let k = 0; k < count; k++) {
      const mask = document.createElement("div");
      mask.className = "revealLine-mask";
      const lineEl = document.createElement("div");
      lineEl.className = "revealLine";
      lineEl.style.textIndent = k === 0 ? indent : "0px";
      mask.appendChild(lineEl);
      built.push(lineEl);
    }
    for (const run of runs) {
      let host: HTMLElement = built[run.line];
      for (const anc of chain(run.node, el)) {
        const copy = anc.cloneNode(false) as HTMLElement;
        host.appendChild(copy);
        host = copy;
      }
      host.appendChild(document.createTextNode(run.node.data.slice(run.from, run.to)));
    }

    // Swap the paragraph's own contents out for the lines, and keep them.
    const kept = document.createDocumentFragment();
    while (el.firstChild) kept.appendChild(el.firstChild);
    built.forEach((l) => el.appendChild(l.parentElement as HTMLElement));
    lines.push(...built);

    undo.push(() => {
      while (el.firstChild) el.removeChild(el.firstChild);
      el.appendChild(kept);
    });
  });

  let reverted = false;
  return {
    lines,
    revert: () => {
      if (reverted) return;
      reverted = true;
      undo.forEach((u) => u());
    },
  };
}
