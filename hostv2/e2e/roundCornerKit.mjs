// Every control that can show a selected, pressed or focused highlight wears a corner from the shared radius tokens (owner 12/31/2026: the picked
// "Rentals" row in Your money drew a square). The highlight is the control's own box (outline and shadow follow its border-radius), or its ::before.
// A selected or focused row also holds what it says off its ring's two sides by --neu-sp-gapTight (12/31/2026: the picked row's figure and chevron sat on
// the ring). The room is measured from the ring as drawn: inside the box as padding, or outside it where an outline alone is offset outward. An outward
// ring must not be cut by anything that clips.
export const corners = (radiusNames) => {
  const root = document.querySelector('[data-neu]') || document.body;
  const probe = document.createElement('div'); probe.style.cssText = 'position:absolute;left:-999px;width:600px;height:600px'; root.appendChild(probe);
  const allowed = radiusNames.map((n) => { probe.style.borderTopLeftRadius = `var(--neu-r-${n})`; return parseFloat(getComputedStyle(probe).borderTopLeftRadius); }).filter((v) => v > 0);
  probe.style.width = 'var(--neu-sp-gapTight)'; const inner = probe.getBoundingClientRect().width;
  probe.remove();
  const ROW = 160;   // a row or a wide key; a smaller mark holds its glyph by its own size
  const clips = (c) => c.overflowX !== 'visible' || c.clipPath !== 'none';
  const cut = (r, from, to) => {
    let l = r.left, rt = r.right;
    for (let a = from; a && a !== to; a = a.parentElement) if (clips(getComputedStyle(a))) { const b = a.getBoundingClientRect(); l = Math.max(l, b.left); rt = Math.min(rt, b.right); }
    return { left: l, right: rt, width: rt - l, height: r.height };
  };
  // how far what the control shows (its words, its glyphs, its marks) stands in from its two sides
  const insets = (el, box) => {
    const got = []; const range = document.createRange(); const walk = document.createTreeWalker(el, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const e = n.nodeType === 1 ? n : n.parentElement; const c = getComputedStyle(e);
      if (c.visibility === 'hidden' || c.display === 'none' || +c.opacity < 0.05) continue;
      let rs = [];
      if (n.nodeType === 3) { if (!n.nodeValue.trim()) continue; range.selectNodeContents(n); rs = [...range.getClientRects()]; }
      else if (e.tagName === 'svg' || (!e.childNodes.length && (c.boxShadow !== 'none' || !/^(transparent|rgba\(.*, 0\))$/.test(c.backgroundColor)))) rs = [e.getBoundingClientRect()];
      // only what is drawn: an ellipsis or a screen reader's own words reach past the box that cuts them
      for (const r of rs) got.push(cut(r, e, el));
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
      if (drawn === cs && box.width >= ROW && !el.matches('input, select, textarea')) {
        // an outline with no face under it stands where it is offset to
        const bare = (cs.boxShadow === 'none' || /^rgba?\([^)]*\) 0px 0px 0px [\d.]+px$/.test(cs.boxShadow)) && /^(transparent|rgba\(.*, 0\))$/.test(cs.backgroundColor) && cs.outlineStyle !== 'none';
        const out = bare ? Math.max(0, parseFloat(cs.outlineOffset)) : 0;
        const at = insets(el, box);
        if (at && Math.min(...at) + out < inner - 0.5) bad.push({ state, sig, r: `${cs.borderTopLeftRadius}, inner padding ${Math.round(at[0] + out)}/${Math.round(at[1] + out)} not ${inner}`, t: said });
        if (out > 0) {
          const reach = out + parseFloat(cs.outlineWidth);
          for (let a = el.parentElement; a && a !== document.documentElement; a = a.parentElement) {
            if (!clips(getComputedStyle(a))) continue; const b = a.getBoundingClientRect();
            if (box.left - reach < b.left - 0.5 || box.right + reach > b.right + 0.5) { bad.push({ state, sig, r: `${cs.borderTopLeftRadius}, ring cut by ${a.tagName.toLowerCase()}.${String(a.className).split(' ')[0]} ${Math.round(box.left - b.left)}/${Math.round(b.right - box.right)} of ${reach}`, t: said }); break; }
          }
        }
      }
      if (drawn && !ok(drawn, box)) bad.push({ state, sig, r: drawn.borderTopLeftRadius, t: said });
      if (state === 'focused') el.blur();
    }
  }
  if (was && was.focus) was.focus({ preventScroll: true });
  return bad;
};
