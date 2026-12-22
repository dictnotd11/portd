window.__lp = (() => {
  const killer = document.createElement('style');
  killer.textContent = '*{transform:none!important;translate:none!important;rotate:none!important;scale:none!important;transition:none!important}';
  let roots = null;
  const pick = () => {
    roots = [...document.querySelectorAll('[data-section] :is(p,h1,h2,h3,a,span.label,.tab)')].filter(e => e.textContent.trim() && !e.closest('[data-cursor="off"]') && !e.parentElement.closest('p,h1,h2,h3,a'));
  };
  const sig = (el) => {
    const P = el.parentElement.getBoundingClientRect();
    const out = [];
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = w.nextNode())) {
      if (!n.data.trim() || n.parentElement.closest('.rollNext, .sr-only')) continue; // text only a screen reader reads has no place to keep
      const r = document.createRange(); r.selectNodeContents(n);
      for (const q of r.getClientRects()) if (q.width > 0.5) out.push([q.left - P.left, q.top - P.top, q.right - P.left]);
    }
    const lines = new Map();
    for (const [l, t, rr] of out) { const k = Math.round(t); const L = lines.get(k); if (L) { L[0] = Math.min(L[0], l); L[1] = Math.max(L[1], rr); } else lines.set(k, [l, rr]); }
    return [...lines].sort((a, b) => a[0] - b[0]).map(([t, [l, rr]]) => [l, t, rr].map(v => Math.round(v)).join(',')).join('|');
  };
  const prev = new Map();
  const changes = [];
  return {
    snap(tag) {
      if (!roots) pick();
      document.head.appendChild(killer);
      for (const el of roots) {
        if (!el.isConnected || !el.getClientRects().length) continue;
        const s = sig(el);
        const masked = !!el.querySelector('.revealShift,.revealLine,.revealWord,[class*="-mask"]') || !!el.closest('[class*="-mask"]');
        const p = prev.get(el);
        if (p && p.s !== s && s && p.s) changes.push({ tag, text: el.textContent.trim().slice(0, 30), sec: el.closest('[data-section]')?.dataset.section, wasMasked: p.masked, nowMasked: masked, from: p.s.slice(0, 120), to: s.slice(0, 120) });
        prev.set(el, { s, masked });
      }
      killer.remove();
    },
    changes,
  };
})();
