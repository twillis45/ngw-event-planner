// Every control that can show a selected, pressed or focused highlight wears a corner from the shared radius tokens (owner 12/31/2026: the picked
// "Rentals" row in Your money drew a square). The highlight is the control's own box (outline and shadow follow its border-radius), or its ::before.
// A SELECTED row also holds what it says off its two sides by --neu-sp-gapTight (12/31/2026: the picked row's figure and chevron sat on the ring).
export const corners = (radiusNames) => {
  const root = document.querySelector('[data-neu]') || document.body;
  const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;left:-999px;width:600px;height:600px'; root.appendChild(probe);
  const allowed = radiusNames.map((n) => { probe.style.borderTopLeftRadius = `var(--neu-r-${n})`; return parseFloat(getComputedStyle(probe).borderTopLeftRadius); }).filter((v) => v > 0);
  probe.style.width = 'var(--neu-sp-gapTight)'; const inner = probe.getBoundingClientRect().width;
  probe.remove();
  const ROW = 160;   // a row or a wide key; a smaller mark holds its glyph by its own size
  // how far what the control shows (its words, its glyphs, its marks) stands in from its two sides
  const insets = (el, box) => {
    const got = []; const range = document.createRange(); const walk = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const e = n.nodeType === 1 ? n : n.parentElement; const c = getComputedStyle(e);
      if (c.visibility === 'hidden' || c.display === 'none' || +c.opacity < 0.05) continue;
      if (n.nodeType === 3) { if (!n.nodeValue.trim()) continue; range.selectNodeContents(n); got.push(...range.getClientRects()); }
      else if (e.tagName === 'svg' || (!e.childNodes.length && (c.boxShadow !== 'none' || !/^(transparent|rgba\(.*, 0\))$/.test(c.backgroundColor)))) got.push(e.getBoundingClientRect());
    }
    const seen = got.filter((r) => r.width >= 2 && r.height >= 2);
    return seen.length ? [Math.min(...seen.map((r) => r.left - box.left)), Math.min(...seen.map((r) => box.right - r.right))] : null;
  };
  const CTL = 'button, a[href], summary, input:not([type="hidden"]), select, textarea, [role="button"], [role="radio"], [role="tab"], [role="option"], [role="switch"], [role="checkbox"], [role="menuitemradio"], [tabindex]:not([tabindex="-1"])';
  const ON = '[aria-pressed="true"], [aria-selected="true"], [aria-checked="true"], [aria-current]:not([aria-current="false"]), .on, .is-on';
  const ok = (cs, box) => ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomLeftRadius', 'borderBottomRightRadius'].every((k) => {
    const v = cs[k]; if (v.endsWith('%')) return parseFloat(v) >= 50;
    const n = parseFloat(v); return allowed.some((a) => Math.abs(a - n) < 0.6) || n >= Math.min(box.width, box.height) / 2 - 0.5; });
  const paints = (cs) => cs.boxShadow !== 'none' || (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || !/^(transparent|rgba\(.*, 0\))$/.test(cs.backgroundColor);
  const bad = []; const was = document.activeElement;
  for (const el of document.querySelectorAll(CTL)) {
    const box = el.getBoundingClientRect(); const c0 = getComputedStyle(el); if (!el.getClientRects().length || c0.visibility === 'hidden' || box.width < 8 || box.height < 8 || el.closest('[inert]')) continue;
    const states = el.matches(ON) ? ['selected', 'focused'] : ['focused'];
    for (const state of states) {
      if (state === 'focused') { el.focus({ preventScroll: true, focusVisible: true }); if (document.activeElement !== el) continue; }
      const cs = getComputedStyle(el), before = getComputedStyle(el, '::before');
      const drawn = paints(cs) ? cs : before.content !== 'none' && paints(before) ? before : null;
      const sig = el.tagName.toLowerCase() + '.' + String(el.getAttribute('class') || '').trim().split(/\s+/).join('.'); const said = (el.getAttribute('aria-label') || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 30);
      if (state === 'selected' && drawn === cs && box.width >= ROW && !el.matches('input, select, textarea')) { const at = insets(el, box); if (at && Math.min(...at) < inner - 0.5) bad.push({ state, sig, r: `${cs.borderTopLeftRadius}, inner padding ${Math.round(at[0])}/${Math.round(at[1])} not ${inner}`, t: said }); }
      if (drawn && !ok(drawn, box)) bad.push({ state, sig, r: drawn.borderTopLeftRadius, t: said });
      if (state === 'focused') el.blur();
    }
  }
  if (was && was.focus) was.focus({ preventScroll: true });
  return bad;
};
