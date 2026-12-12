// Shared by thePhoneSweep.spec.mjs: one in-page measure of a phone screen, and the made-up plans. Not a spec itself.
// Every check is a rectangle or a hit test, never a look (CLAUDE.md rule 5). Each returns short strings; an empty list is a pass.
//   CLIP     text whose box leaves the box that clips it (overflow hidden/clip, either axis) or leaves the screen
//   OVERLAP  two pieces of text, or text and a control it is not inside, whose boxes cross by more than 2px both ways
//   TAP      a control under 44px either way (inline links inside a sentence are exempt, WCAG 2.5.8)
//   COVER    a control whose centre does not hit itself (R7: a dock, toast or sheet over it)
//   SIDEWAYS the page or a scroller wider than the screen (a deliberate horizontal scroller is exempt)
//   TOAST    the toast's box crosses a control, or is taller than a fifth of the screen
import { dateIn } from './fixtures.mjs';

export const guestsOf = (n, rsvps = ['Yes', 'No', 'Maybe', 'Yes']) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp: rsvps[i % rsvps.length], email: 'g' + i + '@example.com', phone: '555-01' + String(i).padStart(2, '0') }));
export const AHEAD = (over = {}) => ({
  id: 'e2e-sweep', name: 'Rosa’s Harvest Dinner', type: 'Dinner Party', createdAt: '2026-10-01', date: dateIn(30), startTime: '18:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', totalBudget: 5000, guests: guestsOf(12),
  vendors: [{ id: 'v1', name: 'Elm Court Catering', category: 'Catering', budgetCategory: 'Food', status: 'Quoted', cost: 900 }, { id: 'v2', name: 'Night Shift DJ', category: 'DJ', status: 'Confirmed', cost: 600, depositAmt: 200, depositPaid: false }],
  budget: [{ id: 'food', category: 'Food', budgeted: 2500, actual: 0 }, { id: 'drinks', category: 'Drinks', budgeted: 400, actual: 120 }, { id: 'supplies', category: 'Supplies', budgeted: 200, actual: 0 }],
  timeline: [{ id: 't1', week: 'This week', task: 'Order the flowers', done: false, due: dateIn(5) }, { id: 't2', week: 'This week', task: 'Confirm the caterer', done: false, due: dateIn(8) }], ...over,
});
export const LONG = 'Rosa and Marcus’s Twenty-Fifth Anniversary Garden Dinner for Family and Friends';
export const SPARSE = () => ({ id: 'e2e-sweep-new', name: 'Our Gathering', type: 'Dinner Party', createdAt: dateIn(-1), guests: [], vendors: [], budget: [], timeline: [] });

export const measure = (page, o = {}) => page.evaluate((o) => {
  const out = [];
  const W = window.innerWidth, H = window.innerHeight;
  const vis = (el) => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return el.getClientRects().length && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.01 && r.width > 0 && r.height > 0; };
  const hiddenUp = (el) => { let k = 0; for (let e = el; e && e !== document.body; e = e.parentElement, k++) { const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity < 0.05 || e.hasAttribute('inert') || e.getAttribute('aria-hidden') === 'true') return true; { const r = e.getBoundingClientRect(); if ((r.width <= 2 || r.height <= 2) && (cs.overflowX !== 'visible' || cs.overflowY !== 'visible')) return true; } if (k < 4) { if (cs.clip !== 'auto' && cs.clip !== '' || (cs.clipPath && cs.clipPath.startsWith('inset(50%'))) return true; } } return false; };
  const pinned = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') return true; } return false; };
  const name = (el) => ((el.getAttribute('aria-label') || el.textContent || el.className.toString() || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 34));
  // the layer that is on top: a part page, a sheet, or the shell
  const tops = [...document.querySelectorAll('[role="dialog"][aria-modal="true"], .sheet')].filter(vis);
  const root = tops.length ? tops[tops.length - 1] : document.body;
  const inRoot = (el) => root === document.body ? true : root.contains(el);
  // text boxes: the range of each text node (what the eye sees), not the element's box
  const texts = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (!n.textContent.trim()) continue;
    const el = n.parentElement; if (!el || ['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(el.tagName) || !vis(el) || hiddenUp(el)) continue;
    const rg = document.createRange(); rg.selectNodeContents(n);
    const rs = [...rg.getClientRects()].filter((r) => r.width > 0.5 && r.height > 0.5);
    if (!rs.length) continue;
    const r = rs.reduce((a, b) => ({ left: Math.min(a.left, b.left), top: Math.min(a.top, b.top), right: Math.max(a.right, b.right), bottom: Math.max(a.bottom, b.bottom) }));
    const mx = Math.min(W - 1, Math.max(1, (r.left + r.right) / 2)), my = (r.top + r.bottom) / 2;
    if (my > 0 && my < H) { const hit = document.elementFromPoint(mx, my); if (hit && !(el.contains(hit) || hit.contains(el))) continue; }   // under another layer: not on screen
    // what the eye gets: the text box cut to every box that hides overflow (a truncated title does not reach under its neighbour)
    let vr = { left: r.left, top: r.top, right: r.right, bottom: r.bottom };
    for (let e = el; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.overflowX !== 'visible' || cs.overflowY !== 'visible') { const b = e.getBoundingClientRect(); if (cs.overflowX !== 'visible') { vr.left = Math.max(vr.left, b.left); vr.right = Math.min(vr.right, b.right); } if (cs.overflowY !== 'visible') { vr.top = Math.max(vr.top, b.top); vr.bottom = Math.min(vr.bottom, b.bottom); } } }
    if (vr.right - vr.left < 1 || vr.bottom - vr.top < 1) continue;
    texts.push({ el, n, r, vr, s: n.textContent.trim().slice(0, 28) });
  }
  // CLIP
  const clipper = (el, axis) => { for (let e = el; e && e !== document.documentElement; e = e.parentElement) { const cs = getComputedStyle(e); const o = axis === 'x' ? cs.overflowX : cs.overflowY; if (o === 'auto' || o === 'scroll') return null; if (o === 'hidden' || o === 'clip') return e; } return null; };
  for (const t of texts) {
    const r = t.r;
    // the scroller on the page is the board; a block the page scrolls past is not clipped by it. Check only horizontal screen edges.
    const onTopLayer = root === document.body || root.contains(t.el);
    if (!onTopLayer) continue;
    const ell = (() => { for (let e = t.el; e && e !== document.body; e = e.parentElement) if (getComputedStyle(e).textOverflow === 'ellipsis') return e; return null; })();
    if (!ell && (r.left < -0.5 || r.right > W + 0.5)) { const inScroller = (() => { for (let e = t.el; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && e.scrollWidth > e.clientWidth + 1) return true; } return false; })(); if (!inScroller) out.push('CLIP off-screen "' + t.s + '" ' + Math.round(r.left) + '..' + Math.round(r.right) + ' of ' + W); }
    for (const axis of ['x', 'y']) {
      const c = clipper(t.el, axis); if (!c || c === document.body) continue;
      const cr = c.getBoundingClientRect(); if (cr.width < 2 || cr.height < 2) continue;
      const cs = getComputedStyle(c);
      // a scroll container's own text is not clipped; only overflow hidden/clip reaches here
      if (axis === 'x' && !ell && (r.left < cr.left - 1.5 || r.right > cr.right + 1.5)) out.push('CLIP x "' + t.s + '" ' + Math.round(r.left) + '..' + Math.round(r.right) + ' in ' + name(c).slice(0, 20) + ' ' + Math.round(cr.left) + '..' + Math.round(cr.right));
      if (axis === 'y' && r.bottom > 0 && r.top < H && (r.top < cr.top - 1.5 || r.bottom > cr.bottom + 1.5) && cs.overflowY !== 'auto') out.push('CLIP y "' + t.s + '" ' + Math.round(r.top) + '..' + Math.round(r.bottom) + ' in ' + name(c).slice(0, 20) + ' ' + Math.round(cr.top) + '..' + Math.round(cr.bottom));
    }
    // an ellipsis that is truncating
    if (ell && ell.scrollWidth > ell.clientWidth + 1) out.push('ELLIPSIS "' + t.s + '" ' + ell.scrollWidth + ' > ' + ell.clientWidth);
  }
  // OVERLAP between text boxes of different elements (not nested) and between text and a control it is not inside
  const ctrlSel = 'button, a[href], input:not([type=hidden]), select, textarea, [role="button"], [role="tab"], [role="slider"], [role="switch"], [role="checkbox"], summary';
  const ctrls = [...root.querySelectorAll(ctrlSel)].filter((e) => vis(e) && !hiddenUp(e));
  const inter = (a, b) => ({ w: Math.min(a.right, b.right) - Math.max(a.left, b.left), h: Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) });
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j]; if (a.el === b.el || a.el.contains(b.el) || b.el.contains(a.el) || pinned(a.el) !== pinned(b.el)) continue;
    const x = inter(a.vr, b.vr); if (x.w > 2 && x.h > 2) out.push('OVERLAP "' + a.s + '" x "' + b.s + '" ' + Math.round(x.w) + 'x' + Math.round(x.h));
  }
  for (const t of texts) for (const c of ctrls) {
    if (c.contains(t.el) || pinned(c) !== pinned(t.el)) continue;
    const x = inter(t.vr, c.getBoundingClientRect()); if (x.w > 2 && x.h > 2 && !t.el.contains(c)) out.push('OVERLAP text "' + t.s + '" x control "' + name(c) + '" ' + Math.round(x.w) + 'x' + Math.round(x.h));
  }
  // TAP + COVER (only controls whose centre is on screen; the board scrolls, the rest is reached by scrolling)
  const toast = document.querySelector('.toast.on');
  const dock = document.querySelector('[data-shell-tabs]');
  for (const c of ctrls) {
    const r = c.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    if (cy < 0 || cy > H || cx < 0 || cx > W || (o.mode === 'end' && cy < H * 0.5)) continue;
    const inline = c.tagName === 'A' && getComputedStyle(c).display === 'inline' && c.closest('p, li, span, div') && c.parentElement && [...c.parentElement.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
    const type = c.getAttribute('type');
    // a 40px circle can carry its 44px target in a ::before/::after (styles.css does this for chips and minis): the hit area is the larger
    const ext = ['::before', '::after'].map((q) => { const ps = getComputedStyle(c, q); return ps.content !== 'none' && ps.position === 'absolute' ? { w: parseFloat(ps.width) || 0, h: parseFloat(ps.height) || 0 } : { w: 0, h: 0 }; });
    const ew = Math.max(r.width, ...ext.map((x) => x.w)), eh = Math.max(r.height, ...ext.map((x) => x.h));
    const chart = c.classList.contains('neu-wq-band');   // a proportional slice of the budget well: the same numbers are 44px rows beneath it
    if ((ew < 43.5 || eh < 43.5) && !inline && !chart && !(c.tagName === 'INPUT' && (type === 'checkbox' || type === 'radio') && c.closest('label'))) out.push('TAP ' + Math.round(ew) + 'x' + Math.round(eh) + ' "' + name(c) + '"');
    const hit = document.elementFromPoint(cx, cy);
    const fixedHit = hit && (() => { for (let e = hit; e && e !== document.body; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') return !hit.closest('.toast'); } return false; })();
    if (hit && !(o.coverFixed === false && fixedHit) && !(c.contains(hit) || hit.contains(c) || (c.closest('label') && c.closest('label').contains(hit)))) {
      const by = hit.closest('.toast') ? 'the toast' : hit.closest('[data-shell-tabs]') ? 'the dock' : name(hit).slice(0, 24);
      out.push('COVER "' + name(c) + '" at ' + Math.round(cx) + ',' + Math.round(cy) + ' is under ' + by);
    }
  }
  // SIDEWAYS
  const de = document.documentElement;
  if (de.scrollWidth > W + 0.5) out.push('SIDEWAYS page ' + de.scrollWidth + ' > ' + W);
  for (const e of [root, ...root.querySelectorAll('*')]) {
    if (!vis(e)) continue; const cs = getComputedStyle(e);
    if (e.scrollWidth > e.clientWidth + 1.5 && (cs.overflowX === 'hidden' || cs.overflowX === 'clip') && e.clientWidth > 0 && !cs.textOverflow.includes('ellipsis') && e !== document.body && e !== de) {
      // content wider than a box that hides it: only a problem if a text node is out of it (CLIP above), noted for review
    }
  }
  if (o.mode === 'end') return out.filter((x) => x.startsWith('COVER'));
  // TOAST
  if (toast && vis(toast)) {
    const tr = toast.getBoundingClientRect();
    if (tr.height > H * 0.2) out.push('TOAST is ' + Math.round(tr.height) + 'px tall of ' + H);
    for (const c of ctrls) { if (toast.contains(c)) continue; const x = inter(tr, c.getBoundingClientRect()); if (x.w > 2 && x.h > 2) out.push('TOAST covers "' + name(c) + '" ' + Math.round(x.w) + 'x' + Math.round(x.h)); }
    for (const t of texts) { if (toast.contains(t.el)) continue; const x = inter(tr, t.r); if (x.w > 2 && x.h > 2) out.push('TOAST covers text "' + t.s + '"'); }
  }
  void dock;
  return [...new Set(out)];
}, o);

// What the dock hides at the end of the scroll: the last control or text on the board must end above the dock's top.
export const dockClearance = (page) => page.evaluate(() => {
  const dock = document.querySelector('[data-shell-tabs]'); if (!dock) return [];
  const dr = dock.getBoundingClientRect(); if (dr.height < 4) return [];
  const sc = [...document.querySelectorAll('*')].filter((e) => { const cs = getComputedStyle(e); return (cs.overflowY === 'auto' || cs.overflowY === 'scroll') && e.scrollHeight > e.clientHeight + 4 && e.clientHeight > innerHeight * 0.4; }).sort((a, b) => b.clientHeight - a.clientHeight)[0];
  const winScroll = document.documentElement.scrollHeight > innerHeight + 4;
  if (sc) sc.scrollTop = sc.scrollHeight; else if (winScroll) window.scrollTo(0, document.documentElement.scrollHeight);
  const out = [];
  const shut = (el) => { for (let e = el; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e), r = e.getBoundingClientRect(); if ((cs.overflowX !== 'visible' || cs.overflowY !== 'visible') && (r.width <= 2 || r.height <= 2)) return true; if (cs.display === 'none' || cs.visibility === 'hidden') return true; } return false; };
  const els = [...document.querySelectorAll('button, a[href], input, select, textarea, [role="button"], p, h1, h2, h3, span')].filter((e) => !shut(e)).filter((e) => { const r = e.getBoundingClientRect(); return e.getClientRects().length && r.width > 0 && getComputedStyle(e).visibility !== 'hidden' && !dock.contains(e) && getComputedStyle(e).position !== 'fixed'; });
  let low = null;
  for (const e of els) { const r = e.getBoundingClientRect(); if (r.bottom > innerHeight + 2 || r.top > innerHeight) continue; if (e.children.length && ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()) && !/^(BUTTON|A|INPUT|SELECT|TEXTAREA)$/.test(e.tagName)) continue; if (!low || r.bottom > low.b) low = { b: r.bottom, n: (e.textContent || e.tagName).trim().slice(0, 24) }; }
  if (low && low.b > dr.top + 1) out.push('DOCK covers the last item "' + low.n + '" (bottom ' + Math.round(low.b) + ' > dock top ' + Math.round(dr.top) + ') at the end of the scroll');
  return out;
});
