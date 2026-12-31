// The content edges of every pane (plate) on a screen: each row the plate draws, and the screen's name on it, with how far each stands in from the
// plate's two sides. The one inset is --neu-sp-pad (read on the page).
export const readPanes = () => {
  const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;visibility:hidden;width:var(--neu-sp-pad)'; document.querySelector('.stagewrap').appendChild(probe);
  const pad = probe.getBoundingClientRect().width; probe.remove();
  const vis = (e) => { const c = getComputedStyle(e); return c.visibility !== 'hidden' && c.display !== 'none' && +c.opacity > 0.05 && e.getClientRects().length; };
  const boxed = (l) => { const n = (l.replace(/\w+\([^)]*\)/g, '').match(/-?[\d.]+px/g) || []).map(parseFloat); return !/\binset\b/.test(l) || n[2] > 0; };   // an inset line with no blur is a hairline
  const paints = (c) => (c.boxShadow !== 'none' && c.boxShadow.split(/,\s(?=rgba?\(|color\()/).some(boxed)) || c.backgroundImage !== 'none' || !/^(transparent|rgba\(.*, 0\))$/.test(c.backgroundColor) || (parseFloat(c.borderLeftWidth) > 0 && !/^(transparent|rgba\(.*, 0\))$/.test(c.borderLeftColor));   // a hairline over a row is not a box
  const raised = (c) => c.boxShadow !== 'none' && c.boxShadow.split(/,\s(?=rgba?\()/).some((l) => !/\binset\b/.test(l));
  const name = (e) => e.tagName.toLowerCase() + '.' + String(e.getAttribute('class') || '').trim().split(/\s+/).slice(0, 2).join('.') + [...e.attributes].filter((a) => a.name.startsWith('data-')).slice(0, 1).map((a) => `[${a.name}]`).join('');
  const panes = [];
  for (const el of document.body.querySelectorAll('*')) {
    if (el.closest('.srail,[data-shell-tabs],[data-tt-bar],.toast,nav') || panes.some((p) => p.el.contains(el))) continue;
    const b = el.getBoundingClientRect(); if (b.width < 240 || b.height < 200 || b.left >= innerWidth || b.top >= innerHeight) continue;
    if (b.width >= innerWidth * 0.95) continue;
    const c = getComputedStyle(el); if (!vis(el) || !raised(c) || el.tagName === 'BUTTON' || parseFloat(c.borderTopLeftRadius) * 2 >= b.width - 1) continue;
    panes.push({ el, b });
  }
  const names = [...document.querySelectorAll('.neu-screen-name')].filter(vis).map((e) => { const r = e.getBoundingClientRect(); return { x: r.left + parseFloat(getComputedStyle(e).paddingLeft), y: r.top + r.height / 2 }; });
  return { pad, panes: panes.map(({ el, b }) => {
    const rows = [];
    const walk = (e, depth) => {
      for (const k of e.children) {
        if (!vis(k)) continue; const c = getComputedStyle(k); if (c.position === 'absolute' || c.position === 'fixed') continue;
        const r = k.getBoundingClientRect(); if (r.width < 2 || r.height < 2) continue;
        const own = [...k.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
        if (!own && !paints(c) && k.children.length && depth < 8 && !/^(BUTTON|svg|INPUT|SELECT|TEXTAREA)$/i.test(k.tagName)) { walk(k, depth + 1); continue; }
        const pl = paints(c) ? 0 : parseFloat(c.paddingLeft), pr = paints(c) ? 0 : parseFloat(c.paddingRight);
        rows.push({ n: name(k), l: Math.round((r.left + pl - b.left) * 10) / 10, r: Math.round((b.right - r.right + pr) * 10) / 10, w: Math.round(r.width), block: /^(block|flex|grid|list-item)$/.test(c.display), paint: paints(c), y: Math.round(r.top), t: k.textContent.trim().replace(/\s+/g, ' ').slice(0, 28) });
      }
    };
    walk(el, 0);
    const nm = names.find((n) => n.x >= b.left && n.x < b.right && n.y >= b.top && n.y < b.top + 80);
    return { pane: name(el), x: Math.round(b.left), w: Math.round(b.width), name: nm ? Math.round((nm.x - b.left) * 10) / 10 : null, rows };
  }) };
};

// The line under the screen's name: how far the first thing drawn under it (words, or a plate of its own) stands below the name's line, the keys
// seated on that line counted with it. The least is --neu-sp-gapRow (owner 12/31/2026: "Planning for 10" touched "Guests").
export const readUnderName = () => {
  const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;visibility:hidden;width:var(--neu-sp-gapRow)'; document.querySelector('.stagewrap').appendChild(probe);
  const gap = probe.getBoundingClientRect().width; probe.remove();
  const vis = (e) => { const c = getComputedStyle(e); return c.visibility !== 'hidden' && c.display !== 'none' && +c.opacity > 0.05 && e.getClientRects().length; };
  const names = [...document.querySelectorAll('.neu-screen-name')].filter(vis).map((nm) => {
    const host = nm.parentElement; const n = nm.getBoundingClientRect();
    let line = n.bottom;
    for (const k of document.querySelectorAll('.view > .ltrow :is(.ic, button)')) { const r = k.getBoundingClientRect(); if (vis(k) && r.width >= 4 && r.top < n.bottom && r.bottom > n.top) line = Math.max(line, r.bottom); }
    let top = Infinity, what = '';
    const right = Math.max(n.right, ...[...document.querySelectorAll('.view > .ltrow :is(.ic, button)')].map((k) => k.getBoundingClientRect()).filter((r) => r.width >= 4 && r.top < n.bottom && r.bottom > n.top).map((r) => r.right));
    const range = document.createRange(); const walk = document.createTreeWalker(host, NodeFilter.SHOW_TEXT);
    for (let t = walk.nextNode(); t; t = walk.nextNode()) {
      const e = t.parentElement; if (!t.nodeValue.trim() || e === nm || e.closest('.ltrow') || !vis(e)) continue;
      const on = (e.closest('[role="tablist"]') || e).getBoundingClientRect(); if (on.left >= right && on.top < n.bottom) continue;   // shares the line, not under it
      range.selectNodeContents(t);
      for (const r of range.getClientRects()) if (r.width >= 2 && r.height >= 2 && r.bottom > n.top && r.top < top) { top = r.top; what = t.nodeValue.trim().slice(0, 30); }
    }
    return { name: nm.textContent, gap: top === Infinity ? null : Math.round((top - line) * 10) / 10, what };
  });
  return { gap, names };
};
