// Shared by the field-parity guard: one in-page collector for every text field on the screen, resting and focused, and the walk
// that reaches the screens that have one. Not a spec itself. Computed styles only, never a look (CLAUDE.md rule 5).
import { dateIn } from './fixtures.mjs';
import { AHEAD } from './phoneSweepKit.mjs';

// A text field: input (not a check, radio, range, file, color or button), textarea, select, or a contenteditable / textbox role styled as one.
export const FIELD_SEL = 'input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=color]):not([type=hidden]):not([type=button]):not([type=submit]):not([type=image]), textarea, select, [contenteditable=""], [contenteditable="true"], [role="textbox"], [role="searchbox"], [role="combobox"]';

// In the page: every visible field with its resting and focused computed style. `probe` is the canonical shadow, computed from
// the token itself in this document, so the check follows the theme.
export const collect = (page, screen) => page.evaluate(([sel, screen]) => {
  const px = (v) => parseFloat(v) || 0;
  const vis = (el) => { const cs = getComputedStyle(el); const r = el.getBoundingClientRect(); return el.getClientRects().length && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.01 && r.width > 4 && r.height > 4; };
  const host = document.querySelector('[data-neu]') || document.body;
  const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;left:-99px;top:0;width:10px;height:10px;box-shadow:var(--neu-carve)';
  host.appendChild(probe); const carve = getComputedStyle(probe).boxShadow; probe.remove();
  const ring = document.createElement('div'); ring.style.cssText = 'position:fixed;left:-99px;top:0;color:var(--neu-c-focus-ring)'; host.appendChild(ring); const focusColor = getComputedStyle(ring).color; ring.remove();
  const pr = document.createElement('div'); pr.style.cssText = 'position:fixed;left:-99px;top:0;width:10px;border-radius:var(--neu-r-field);min-height:var(--neu-sz-tap)'; host.appendChild(pr); const pcs = getComputedStyle(pr); const fieldRadius = pcs.borderTopLeftRadius, tapMin = px(pcs.minHeight); pr.remove();
  const solid = (e) => { const m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g) || []; return m.length < 4 || +m[3] > 0.02; };
  const boxOf = (el) => { if (solid(el)) return el; let a = el.parentElement; for (let i = 0; i < 3 && a; i++, a = a.parentElement) if ((solid(a) || getComputedStyle(a).boxShadow !== 'none') && a.getBoundingClientRect().height < 140) return a; return el; };
  const underOf = (b) => { let a = b.parentElement; while (a) { if (solid(a)) return getComputedStyle(a).backgroundColor; a = a.parentElement; } return getComputedStyle(document.body).backgroundColor; };
  const ro = (el) => { const cs = getComputedStyle(el); return { tl: cs.borderTopLeftRadius, tr: cs.borderTopRightRadius, br: cs.borderBottomRightRadius, bl: cs.borderBottomLeftRadius }; };
  const haloOf = (cs) => {
    if (cs.outlineStyle !== 'none' && px(cs.outlineWidth) > 0) return { kind: 'outline', color: cs.outlineColor, width: px(cs.outlineWidth), offset: px(cs.outlineOffset) };
    const m = cs.boxShadow.match(/rgba?\([^)]*\)\s+0px\s+0px\s+(\d+(?:\.\d+)?)px\s+(\d+(?:\.\d+)?)px(?!\s+inset)/g);
    const sh = (cs.boxShadow.match(/(rgba?\([^)]*\))\s+0px\s+0px\s+0px\s+([\d.]+)px(?!\s+inset)/) || []);
    if (sh[1]) return { kind: 'shadow', color: sh[1], width: px(sh[2]), offset: 0 };
    return { kind: 'none', color: '', width: 0, offset: 0, m: !!m };
  };
  const nameOf = (el) => (el.getAttribute('aria-label') || el.getAttribute('placeholder') || el.getAttribute('name') || el.id || (el.labels && el.labels[0] && el.labels[0].textContent) || el.className || el.tagName).toString().trim().slice(0, 48);
  const out = [];
  for (const el of document.querySelectorAll(sel)) {
    if (!vis(el) || el.closest('[inert], [aria-hidden="true"]')) continue;
    const box = boxOf(el); const wrapped = box !== el; const cs = getComputedStyle(box); const r = box.getBoundingClientRect();
    const rest = { h: Math.round(r.height * 10) / 10, w: Math.round(r.width), radius: ro(box), border: cs.borderTopWidth + ' ' + cs.borderTopStyle + ' ' + cs.borderTopColor, bg: cs.backgroundColor, shadow: cs.boxShadow, pad: cs.padding, fs: cs.fontSize, color: cs.color, outline: cs.outlineStyle === 'none' ? 'none' : cs.outlineWidth + ' ' + cs.outlineStyle + ' ' + cs.outlineColor };
    let ph = ''; try { ph = getComputedStyle(el, '::placeholder').color; } catch (e) {}
    const rec = { screen, wrapped, under: underOf(box), boxCls: String(box.className || '').slice(0, 60), fieldRadius, tapMin, tag: el.tagName.toLowerCase(), type: el.getAttribute('type') || '', cls: String(el.className || '').slice(0, 80), name: nameOf(el), disabled: !!el.disabled || el.readOnly === true, in: (el.closest('[role="dialog"]') ? 'dialog' : el.closest('.sheet') ? 'sheet' : 'page'), rest, placeholder: ph, hasPh: !!el.getAttribute('placeholder'), carve, focusColor };
    // the focused state: Shift first so :focus-visible matches, as a keyboard user would
    try { el.focus({ preventScroll: true }); const f = getComputedStyle(box); rec.focus = { shadow: f.boxShadow, border: f.borderTopColor, borderW: f.borderTopWidth, halo: haloOf(f), focused: document.activeElement === el, vv: el.matches(':focus-visible') }; el.blur(); } catch (e) { rec.focus = null; }
    out.push(rec);
  }
  return out;
}, [FIELD_SEL, screen]);

export const parseRgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
export const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
export const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

export const boot = async (page, vp, theme, plan, query = '') => {
  await page.setViewportSize({ width: vp.w, height: vp.h });
  await page.addInitScript(([e, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th);
  }, [plan, theme]);
  await page.goto('?elegant=1&neu=1&theme=' + theme + query);
  await page.waitForTimeout(1200);
};

export { AHEAD, dateIn };
