// A board drawn smaller than it is laid out (a short window): boxes are read on
// screen, font sizes and clips in the board's own px (lib/drawnScale.ts).
window.__drawn = (el) => { let k = 1; for (let p = el.parentElement; p; p = p.parentElement) { const t = getComputedStyle(p).transform; if (t !== 'none') { const m = new DOMMatrix(t); k *= Math.hypot(m.a, m.b); } } return k; };
const __fit = (m, z) => ({ fontBoundingBoxAscent: m.fontBoundingBoxAscent * z, fontBoundingBoxDescent: m.fontBoundingBoxDescent * z, actualBoundingBoxAscent: m.actualBoundingBoxAscent * z, actualBoundingBoxDescent: m.actualBoundingBoxDescent * z });
window.__maskAudit = () => {
  const out = [];
  const px = (v, ref) => v.endsWith('%') ? parseFloat(v) / 100 * ref : parseFloat(v);
  const cv = document.createElement('canvas').getContext('2d');
  // Ink box of the visible text inside el (rest position): per text node, per line rect.
  const ink = (el) => {
    let top = 1e9, bottom = -1e9, left = 1e9, right = -1e9;
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.data.trim()) continue;
      const host = n.parentElement;
      if (host.closest('.rollNext')) continue; // the roll's second copy, hidden by the roll
      if (host.closest('.sr-only')) continue; // for screen readers only, never drawn
      const cs = getComputedStyle(host);
      cv.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const r = document.createRange(); r.selectNodeContents(n);
      const rects = [...r.getClientRects()];
      // one rect per line fragment; text of that fragment is unknown, use the whole node's ink (conservative)
      const m = __fit(cv.measureText(cs.textTransform === 'uppercase' ? n.data.trim().toUpperCase() : n.data.trim()), __drawn(host));
      const fa = m.fontBoundingBoxAscent, fd = m.fontBoundingBoxDescent;
      for (const q of rects) {
        if (q.width < 0.5) continue;
        const base = q.top + (q.height - (fa + fd)) / 2 + fa;
        top = Math.min(top, base - m.actualBoundingBoxAscent);
        bottom = Math.max(bottom, base + m.actualBoundingBoxDescent);
        left = Math.min(left, q.left); right = Math.max(right, q.right);
      }
    }
    return top < 1e9 ? { top, bottom, left, right } : null;
  };
  for (const el of document.querySelectorAll('body *')) {
    if (el.closest('[data-cursor="off"], .cursor, svg, canvas')) continue;
    const cs = getComputedStyle(el);
    const cp = cs.clipPath;
    if (!cp || !cp.startsWith('inset(')) continue;
    if (!el.textContent.trim()) continue;
    const isMask = el.querySelector(':scope > .revealShift, :scope > .revealWord, :scope > .revealLine') || /mask/.test(el.className);
    if (!isMask) continue;
    // Not drawn at all (inside display:none, e.g. the pink's hidden name between transitions): nothing to see.
    if (!el.getClientRects().length) continue;
    const sec = el.closest('[data-section]')?.dataset.section || 'intro';
    const key = sec + ' · ' + el.textContent.trim().slice(0, 24);
    const issues = [];
    if (cs.display === 'inline' && [...el.children].some(c => getComputedStyle(c).display !== 'inline')) issues.push('block inside inline');
    const moved = [...el.querySelectorAll('*')].filter(d => d.style.transform);
    const saved = moved.map(d => d.style.transform);
    moved.forEach(d => d.style.setProperty('transform', 'none'));
    const t = ink(el);
    moved.forEach((d, i) => d.style.transform = saved[i]);
    const b = el.getBoundingClientRect();
    if (b.width < 1 || b.height < 1) issues.push(`mask box ${b.width.toFixed(1)}x${b.height.toFixed(1)}`);
    if (t) {
      const vals = cp.slice(6, -1).split(/\s+(?![^(]*\))/).filter(Boolean);
      const [top, right = top, bottom = top, left = right] = vals;
      const z = __drawn(el), z1 = (v, ref) => v.endsWith('%') ? px(v, ref) : px(v, ref) * z;
      const reg = { top: b.top + z1(top, b.height), bottom: b.bottom - z1(bottom, b.height), left: b.left + z1(left, b.width), right: b.right - z1(right, b.width) };
      const fs = parseFloat(cs.fontSize) || 16;
      const over = { top: reg.top - t.top, bottom: t.bottom - reg.bottom, left: reg.left - t.left, right: t.right - reg.right };
      for (const k in over) if (over[k] > 1) issues.push(`${k} ink cut ${over[k].toFixed(1)}px (${(over[k] / fs).toFixed(2)}em)`);
    }
    if (issues.length) out.push({ key, cls: el.className.toString().slice(0, 30), display: cs.display, clip: cp, issues });
  }
  return out;
};
window.__rest = new Map();
const __firstText = (el) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { if (n.data.trim() && !n.parentElement.closest('.rollNext')) { const r = document.createRange(); r.selectNodeContents(n); const q = r.getClientRects()[0]; if (q) { const pb = el.parentElement.getBoundingClientRect(); return { n, x: q.left - pb.left, y: q.top - pb.top }; } } } return null; };
window.__record = () => {
  for (const el of document.querySelectorAll('.revealShift')) {
    const host = el.parentElement; if (!host || window.__rest.has(host)) continue;
    const moved = [...host.querySelectorAll('*')].filter(d => d.style.transform); const saved = moved.map(d => d.style.transform);
    moved.forEach(d => d.style.setProperty('transform', 'none'));
    const f = __firstText(host);
    moved.forEach((d, i) => d.style.transform = saved[i]);
    if (f) window.__rest.set(host, f);
  }
};
window.__jumps = () => {
  const out = [];
  for (const [host, f] of window.__rest) {
    if (host.querySelector(':scope > .revealShift') || !host.isConnected || !f.n.isConnected) continue;
    if (host.closest('[data-rowitem]') || host.closest('[data-part]')) continue;
    const r = document.createRange(); r.selectNodeContents(f.n); const q = r.getClientRects()[0]; if (!q) continue;
    const pb = host.parentElement.getBoundingClientRect(); const dx = q.left - pb.left - f.x, dy = q.top - pb.top - f.y;
    if (Math.abs(dx) > 0.75 || Math.abs(dy) > 0.75) out.push({ cls: host.className + ' < ' + host.parentElement.className, text: host.textContent.trim().slice(0, 24), sec: host.closest('[data-section]')?.dataset.section, dx: +dx.toFixed(1), dy: +dy.toFixed(1) });
  }
  return out;
};
window.__parkedPeek = () => {
  const out = [];
  const px = (v, ref) => v.endsWith('%') ? parseFloat(v) / 100 * ref : parseFloat(v);
  for (const sh of document.querySelectorAll('.revealShift')) {
    const m = /translate\(0%, ([-\d.]+)%\)/.exec(sh.style.transform); if (!m) continue;
    const yp = parseFloat(m[1]); const park = 185 * (Number(sh.dataset.reach) || 1); if (Math.abs(yp) < park - 1) continue; // only a piece fully parked or sent out // only fully parked/sent pieces
    const el = sh.parentElement; const cs = getComputedStyle(el); const cp = cs.clipPath; if (!cp.startsWith('inset(')) continue;
    const b = el.getBoundingClientRect();
    const calcPx = (v, ref) => { if (!v.startsWith('calc')) return px(v, ref); const p = /(-?[\d.]+)%/.exec(v), q = /- ([\d.]+)px/.exec(v), e = /(-?[\d.]+)em/.exec(v); return (p ? parseFloat(p[1]) / 100 * ref : 0) + (e ? parseFloat(e[1]) * parseFloat(cs.fontSize) : 0) - (q ? parseFloat(q[1]) : 0); };
    const vals = cp.slice(6, -1).split(/\s+(?![^(]*\))/).filter(Boolean);
    const [top, right = top, bottom = top] = vals;
    const z = __drawn(el), zpx = (v, ref) => calcPx(v, ref / z) * z;
    const regTop = b.top + zpx(top, b.height), regBot = b.bottom - zpx(bottom, b.height);
    const r = document.createRange(); r.selectNodeContents(sh); const rects = [...r.getClientRects()].filter(q => q.width > 0.5 && !(q.height > 0 && false));
    // visible text (not the roll's hidden copy)
    let tTop = 1e9, tBot = -1e9; const w = document.createTreeWalker(sh, NodeFilter.SHOW_TEXT); let n;
    const cv2 = document.createElement('canvas').getContext('2d'); while ((n = w.nextNode())) { if (!n.data.trim() || n.parentElement.closest('.rollNext')) continue; const c2 = getComputedStyle(n.parentElement); cv2.font = `${c2.fontStyle} ${c2.fontWeight} ${c2.fontSize} ${c2.fontFamily}`; const mm = __fit(cv2.measureText(n.data.trim()), __drawn(sh)); const fa = mm.fontBoundingBoxAscent, fd = mm.fontBoundingBoxDescent; const rr = document.createRange(); rr.selectNodeContents(n); for (const q of rr.getClientRects()) { if (q.width < .5) continue; const base = q.top + (q.height - (fa + fd)) / 2 + fa; tTop = Math.min(tTop, base - mm.actualBoundingBoxAscent); tBot = Math.max(tBot, base + mm.actualBoundingBoxDescent); } }
    const inside = yp > 0 ? regBot - tTop : tBot - regTop; // overlap with the open region
    if (inside > 1) out.push({ text: el.textContent.trim().slice(0, 20), yp, overlap: +inside.toFixed(1), sec: el.closest('[data-section]')?.dataset.section });
  }
  return out;
};

// A split line or word parked below its mask (waiting to come up) or sent out
// above it, whose ink still shows a sliver inside the mask's open region
// (owner, 2026-12-22: "bị trồi 1 xíu chữ trước khi text appear").
window.__linePeek = () => {
  const out = [];
  const cv = document.createElement('canvas').getContext('2d');
  const len = (v, fs, z) => v.endsWith('em') ? parseFloat(v) * fs : v.endsWith('%') ? NaN : parseFloat(v) * z;
  for (const mask of document.querySelectorAll('.revealLine-mask, .revealWord-mask')) {
    const piece = mask.firstElementChild; if (!piece) continue;
    const h = piece.offsetHeight; if (!h) continue;
    const ty = new DOMMatrix(getComputedStyle(piece).transform).m42;
    const yp = ty / h * 100;
    // Only a piece standing still since the last call (parked, or sent out and
    // left there), not one already on its way.
    const was = piece.__peekTy; piece.__peekTy = ty;
    if (Math.abs(yp) < 150 || was === undefined || Math.abs(was - ty) > 0.01) continue;
    const cs = getComputedStyle(mask), z = __drawn(mask), fs = parseFloat(cs.fontSize) * z;
    const cp = cs.clipPath; if (!cp.startsWith('inset(')) continue;
    const v = cp.slice(6, -1).split(/\s+/);
    const [t, r = t, b = t] = v;
    const mb = mask.getBoundingClientRect();
    const bottom = mb.bottom - len(b, fs, z);
    let inkTop = 1e9, inkBot = -1e9;
    const w = document.createTreeWalker(piece, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) {
      if (!n.data.trim()) continue;
      const c2 = getComputedStyle(n.parentElement);
      cv.font = `${c2.fontStyle} ${c2.fontWeight} ${c2.fontSize} ${c2.fontFamily}`;
      const m = __fit(cv.measureText(n.data.trim()), z); const fa = m.fontBoundingBoxAscent, fd = m.fontBoundingBoxDescent;
      const rr = document.createRange(); rr.selectNodeContents(n);
      for (const q of rr.getClientRects()) { if (q.width < .5) continue; const base = q.top + (q.height - (fa + fd)) / 2 + fa; inkTop = Math.min(inkTop, base - m.actualBoundingBoxAscent); inkBot = Math.max(inkBot, base + m.actualBoundingBoxDescent); }
    }
    if (inkTop > 1e8) continue;
    const over = yp > 0 ? bottom - inkTop : inkBot - (mb.top + len(t, fs, z));
    if (over > 0.5 && getComputedStyle(piece).visibility !== 'hidden') out.push({ text: piece.textContent.trim().slice(0, 24), yp: +yp.toFixed(0), overlap: +over.toFixed(1), sec: mask.closest('[data-section]')?.dataset.section });
  }
  return out;
};

// A mask whose lower edge hangs away from the words it uncovers: they come out
// of nowhere, well under their place (owner, 2026-12-23: "lỗi mask từ vị trí
// quá xa"). The edge belongs right under the deepest letter of the element.
window.__maskFar = () => {
  const out = [];
  const cv = document.createElement('canvas').getContext('2d');
  const read = (root) => {
    let base = -1e9, depth = 0;
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) {
      const host = n.parentElement;
      if (!n.data.trim() || host.closest('.rollNext, .sr-only')) continue;
      const cs = getComputedStyle(host);
      cv.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
      const s = cs.textTransform === 'uppercase' ? n.data.trim().toUpperCase() : n.data.trim();
      const m = __fit(cv.measureText(s), __drawn(host)); const fa = m.fontBoundingBoxAscent, fd = m.fontBoundingBoxDescent;
      depth = Math.max(depth, m.actualBoundingBoxDescent);
      const r = document.createRange(); r.selectNodeContents(n);
      for (const q of r.getClientRects()) if (q.width >= 0.5) base = Math.max(base, q.top + (q.height - (fa + fd)) / 2 + fa);
    }
    return { base, depth };
  };
  for (const piece of document.querySelectorAll('.revealShift, .revealWord, .revealLine, .coverName__glyph')) {
    const mask = piece.parentElement;
    if (!mask.getClientRects().length || piece.querySelector('img, picture, svg, canvas, video')) continue;
    const cs = getComputedStyle(mask); if (!cs.clipPath.startsWith('inset(')) continue;
    const moved = [piece, ...piece.querySelectorAll('*')].filter(d => d.style && d.style.transform); const saved = moved.map(d => d.style.transform);
    moved.forEach(d => d.style.setProperty('transform', 'none'));
    const own = read(piece);
    moved.forEach((d, i) => { d.style.transform = saved[i]; });
    if (own.base < -1e8) continue;
    const whole = mask.closest('p, h1, h2, h3, a, .coverProj__line, .coverProj__by, .coverName__line') || mask;
    const z = __drawn(mask), fs = parseFloat(cs.fontSize) * z;
    const v = cs.clipPath.slice(6, -1).split(/\s+(?![^(]*\))/), b = mask.getBoundingClientRect();
    const low = v[2] ?? v[0], inset = low.endsWith('%') ? parseFloat(low) / 100 * b.height : parseFloat(low) * z;
    const gap = b.bottom - inset - own.base - Math.max(own.depth, read(whole).depth);
    if (gap > Math.max(3, 0.08 * fs)) out.push({ text: piece.textContent.trim().slice(0, 24), overlap: +gap.toFixed(1), sec: mask.closest('[data-section]')?.dataset.section });
  }
  return out;
};
