// In-page measurement for the action-and-information triage. Not a spec: it asserts nothing and returns plain data.
// probe(page, decl) answers, for the layer the user is looking at (open sheet / part page, else the shell):
//   actions.declared  the control (or field) the screen exists for, found by the screen's own words (decl.action)
//   actions.auto      every control carrying the app's own primary marker (.cta not soft/ghost, .primary, .is-lit, [data-shell-cta],
//                     .neu-af-cta, button[type=submit]) plus document.activeElement
//   main              the one answer (decl.main: regex on text, or a selector; else the first visible heading)
// Each found element reports: rect, in the initial viewport (fully / centre), viewport-heights below the fold, target size,
// what elementFromPoint hits at its centre (and whether that is a fixed/sticky layer), the overflow ancestor that clips it,
// truncation (ellipsis / line clamp / clipped by overflow:hidden).
export const probe = (page, decl = {}) => page.evaluate((decl) => {
  const W = innerWidth, H = innerHeight;
  const vis = (el) => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); if (!el.getClientRects().length || cs.visibility === 'hidden' || cs.display === 'none' || r.width < 1 || r.height < 1) return false; for (let e = el; e && e !== document.body; e = e.parentElement) { const c = getComputedStyle(e); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05 || e.hasAttribute('inert') || e.getAttribute('aria-hidden') === 'true') return false; } return true; };
  const name = (el) => ((el.getAttribute('aria-label') || el.innerText || el.value || el.getAttribute('placeholder') || el.className.toString() || el.tagName).trim().replace(/\s+/g, ' ').slice(0, 60));
  const tops = [...document.querySelectorAll('[role="dialog"][aria-modal="true"], .sheet, [data-part-page], .part-page')].filter(vis);
  const layer = tops.length ? tops[tops.length - 1] : null;
  const root = layer || document.body;
  const regime = (() => {
    const m = document.querySelector('[data-measure]') || document.querySelector('.stage, .app');
    const attr = document.documentElement.getAttribute('data-measure') || (m && m.getAttribute('data-measure')) || null;
    const cw = m ? Math.round(m.getBoundingClientRect().width) : null;
    return { attr, contentWidth: cw, bucket: cw == null ? null : cw <= 780 ? 'Reading 760' : cw <= 1200 ? 'Content 1180' : cw <= 1340 ? 'Data 1320' : 'Full' };
  })();
  const shellFixed = [...document.querySelectorAll('body *')].filter((e) => { const p = getComputedStyle(e).position; if (p !== 'fixed' && p !== 'sticky') return false; const r = e.getBoundingClientRect(); return vis(e) && r.width > 40 && r.height > 20; }).map((e) => { const r = e.getBoundingClientRect(); return { n: name(e).slice(0, 24) || e.tagName, top: Math.round(r.top), bottom: Math.round(r.bottom), w: Math.round(r.width) }; }).slice(0, 8);
  const hitDesc = (el) => (el ? ((el.closest('[data-shell-tabs]') && 'the dock') || (el.closest('.toast') && 'the toast') || (el.closest('[data-shell-cta]') && 'the shell action bar') || (el.closest('header, [data-shell-ctitle]') && 'the header') || name(el).slice(0, 30)) : 'nothing');
  const describe = (el) => {
    const r = el.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const cs = getComputedStyle(el);
    const ext = ['::before', '::after'].map((q) => { const ps = getComputedStyle(el, q); return ps.content !== 'none' && ps.position === 'absolute' ? { w: parseFloat(ps.width) || 0, h: parseFloat(ps.height) || 0 } : { w: 0, h: 0 }; });
    const tw = Math.max(r.width, ...ext.map((x) => x.w)), th = Math.max(r.height, ...ext.map((x) => x.h));
    const fullyIn = r.top >= -0.5 && r.bottom <= H + 0.5 && r.left >= -0.5 && r.right <= W + 0.5;
    const centreIn = cx >= 0 && cx <= W && cy >= 0 && cy <= H;
    let hit = null, covered = null, underFixed = false;
    if (centreIn) {
      hit = document.elementFromPoint(cx, cy);
      if (hit && !(el.contains(hit) || hit.contains(el) || (el.closest('label') && el.closest('label').contains(hit)))) {
        covered = hitDesc(hit);
        for (let e = hit; e && e !== document.body; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === 'fixed' || p === 'sticky') { underFixed = true; break; } }
      }
    }
    // the overflow ancestor that hides the control's centre (a scroller it is scrolled out of, or overflow hidden)
    let clippedBy = null, scrollerBelow = 0;
    for (let e = el.parentElement; e && e !== document.documentElement; e = e.parentElement) {
      const c = getComputedStyle(e); if (c.overflowY === 'visible' && c.overflowX === 'visible') continue;
      if (e === document.body) continue;
      const b = e.getBoundingClientRect(); if (b.height < 2) continue;
      if (cy > b.bottom + 0.5 || cy < b.top - 0.5 || cx > b.right + 0.5 || cx < b.left - 0.5) { clippedBy = name(e).slice(0, 24) + ' (' + c.overflowY + ')'; if (cy > b.bottom) scrollerBelow = Math.round(cy - b.bottom); break; }
    }
    const below = r.top > H ? +((r.top - H) / H).toFixed(2) : 0;
    const inFold = fullyIn && !clippedBy;
    const px44 = tw >= 43.5 && th >= 43.5;
    return { label: name(el), tag: el.tagName.toLowerCase() + (el.type ? ':' + el.type : ''), x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height), target: Math.round(tw) + 'x' + Math.round(th), target44: px44,
      fullyInViewport: fullyIn, centreInViewport: centreIn, inInitialViewport: inFold, vhBelowFold: below, pxBelowFold: r.top > H ? Math.round(r.top - H) : 0, clippedBy, coveredBy: covered, underFixedLayer: underFixed,
      reachable: !!(centreIn && !clippedBy && !covered && px44), kbSafe: cy <= H * 0.5 };
  };
  const cands = [...root.querySelectorAll('button, a[href], input:not([type=hidden]), select, textarea, [role="button"], [role="tab"], summary')].filter(vis);
  const shellCta = [...document.querySelectorAll('[data-shell-cta] button, [data-shell-cta] a')].filter(vis);
  const pool = [...new Set([...cands, ...(layer ? [] : shellCta)])];
  const re = decl.action ? new RegExp(decl.action, 'i') : null;
  const sel = decl.actionSel || null;
  const matches = pool.filter((e) => (sel && e.matches(sel)) || (re && re.test(name(e))));
  // prefer the first match in document order that is in a layer the user can see
  const declaredEl = matches[0] || null;
  const declaredAll = matches.slice(0, 3).map(describe);
  const isPrimary = (e) => { const k = ' ' + e.className.toString() + ' '; return (/ cta /.test(k) && !/ (soft|ghost) /.test(k)) || / primary /.test(k) || / is-lit /.test(k) || / neu-af-cta /.test(k) || e.hasAttribute('data-shell-cta') || !!e.closest('[data-shell-cta]') || (e.tagName === 'BUTTON' && e.getAttribute('type') === 'submit') || e.getAttribute('data-primary') != null; };
  const auto = pool.filter(isPrimary);
  const active = document.activeElement && document.activeElement !== document.body && vis(document.activeElement) ? document.activeElement : null;
  const autoD = auto.slice(0, 8).map((e) => ({ ...describe(e), marker: (e.className.toString().match(/\b(cta|primary|is-lit|neu-af-cta)\b/) || [e.closest('[data-shell-cta]') ? 'shell-cta' : 'submit'])[0] }));
  const autoVisibleInFold = autoD.filter((a) => a.inInitialViewport);
  // MAIN INFORMATION
  let mainEl = null;
  if (decl.mainSel) mainEl = [...root.querySelectorAll(decl.mainSel)].find(vis) || [...document.querySelectorAll(decl.mainSel)].find(vis) || null;
  if (!mainEl && decl.main) {
    const mre = new RegExp(decl.main, 'i');
    const all = [...root.querySelectorAll('h1, h2, h3, p, span, div, strong, b, [role="heading"], output, dd, li')].filter((e) => vis(e) && mre.test((e.innerText || '').replace(/\s+/g, ' ')));
    // the smallest element that still holds the match
    mainEl = all.filter((e) => !all.some((o) => o !== e && e.contains(o)))[0] || null;
  }
  if (!mainEl && !decl.main && !decl.mainSel) mainEl = [...root.querySelectorAll('h1, h2, [role="heading"]')].find(vis) || null;
  let main = null;
  if (mainEl) {
    const d = describe(mainEl);
    const cs = getComputedStyle(mainEl);
    let trunc = null;
    for (let e = mainEl; e && e !== document.body; e = e.parentElement) {
      const c = getComputedStyle(e);
      if (c.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth + 1) { trunc = 'ellipsis ' + e.scrollWidth + '>' + e.clientWidth; break; }
      if (c.webkitLineClamp && c.webkitLineClamp !== 'none' && e.scrollHeight > e.clientHeight + 1) { trunc = 'line-clamp ' + e.scrollHeight + '>' + e.clientHeight; break; }
      if ((c.overflowX === 'hidden' || c.overflowX === 'clip') && e.scrollWidth > e.clientWidth + 1 && e !== document.documentElement) { trunc = 'overflow-x hidden ' + e.scrollWidth + '>' + e.clientWidth; break; }
    }
    main = { text: (mainEl.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 70), inInitialViewport: d.inInitialViewport, partiallyIn: d.centreInViewport, y: d.y, h: d.h, pxBelowFold: d.pxBelowFold, vhBelowFold: d.vhBelowFold, coveredBy: d.coveredBy, underFixedLayer: d.underFixedLayer, clippedBy: d.clippedBy, truncated: trunc, fontPx: Math.round(parseFloat(cs.fontSize)) };
  }
  const de = document.documentElement;
  return {
    W, H, layer: layer ? name(layer).slice(0, 40) : 'shell', regime, shellFixed,
    scrollable: { pageOverflowPx: Math.max(0, de.scrollHeight - H), sideways: de.scrollWidth > W + 0.5 },
    declared: declaredEl ? { found: true, ...describe(declaredEl), others: declaredAll.length - 1 } : { found: false },
    auto: autoD, autoCount: autoD.length, autoInFold: autoVisibleInFold.length, active: active ? name(active).slice(0, 40) : null,
    main: main || { found: false },
    hasAnyControl: cands.length,
    survey: decl.survey ? { heads: [...root.querySelectorAll('h1, h2, h3, [role="heading"]')].filter(vis).slice(0, 4).map((e) => name(e).slice(0, 50)), controls: cands.slice(0, 40).map((e) => { const d = e.getBoundingClientRect(); return name(e).slice(0, 36) + ' @' + Math.round(d.top) + ' ' + (e.className.toString().split(' ')[0] || '') ; }) } : undefined,
  };
}, decl);
