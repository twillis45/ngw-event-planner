// Shared by everyCtaLandsOnItsFieldWithTheHalo: seeds a plan, and measures a landing in the page with computed styles and geometry only
// (never a screenshot). The halo is the app's one focus ring: 2px in --neu-c-focus-ring, the one ring token (the accent blue, owner 12/28/2026), drawn as an outline or a
// 0-blur spread shadow on the element or on its well wrapper (the wrapper's :focus-within).
export const seedPlan = async (page, ev, clockIso, theme = 'dark') => {
  if (clockIso) await page.clock.setFixedTime(new Date(clockIso));
  await page.addInitScript(([e, th]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th);
  }, [ev, theme]);
};

// In the page. `sel` is the expected landing element; `within` (optional) is a selector for the row that may hold the focus instead
// (a row whose control is the focus target). Returns plain numbers/strings the spec asserts on.
export const measureLanding = (page, sel) => page.evaluate((sel) => {
  const px = (v) => parseFloat(v) || 0;
  const rgb = (s) => (String(s).match(/[\d.]+/g) || []).slice(0, 4).map(Number);
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const host = document.querySelector('[data-neu]') || document.body;
  const tokenColor = (name) => { const d = document.createElement('div'); d.style.cssText = 'position:fixed;left:-99px;top:0;color:var(' + name + ')'; host.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; };
  const accent = tokenColor('--neu-c-focus-ring');
  const el = [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length && !e.closest('[inert]')) || null;
  const out = { sel, exists: !!el, visible: false, inViewport: false, uncovered: false, focused: false, focusIn: '', halo: null, hit: '', rect: null, active: '' };
  const a = document.activeElement;
  out.active = a && a !== document.body ? (a.tagName.toLowerCase() + (a.id ? '#' + a.id : '') + (a.getAttribute('aria-label') ? '[' + a.getAttribute('aria-label') + ']' : '') + '.' + String(a.className || '').split(/\s+/).slice(0, 2).join('.')) : 'body';
  if (!el) return out;
  const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
  out.visible = r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && +cs.opacity > 0.01;
  out.rect = { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) };
  const vv = window.visualViewport; const vw = vv ? vv.width : innerWidth; const vh = vv ? vv.height : innerHeight;
  out.inViewport = r.top >= -0.5 && r.left >= -0.5 && r.bottom <= vh + 0.5 && r.right <= vw + 0.5;
  const cx = Math.min(Math.max(r.left + r.width / 2, 0), vw - 1), cy = Math.min(Math.max(r.top + r.height / 2, 0), vh - 1);
  const top = document.elementFromPoint(cx, cy);
  out.hit = top ? (top.tagName.toLowerCase() + '.' + String(top.className || '').split(/\s+/).slice(0, 2).join('.')) : 'none';
  out.uncovered = !!top && (top === el || el.contains(top) || top.contains(el) && false);
  // The focus: the element itself, or a control inside the row it names.
  out.focused = !!a && (a === el || el.contains(a));
  out.focusIn = out.focused ? (a === el ? 'self' : 'inside') : '';
  // The halo: the focused control, else the element; then up to four wrappers (a well that takes :focus-within).
  const start = out.focused ? a : el;
  const solidBehind = (n) => { let p = n; while (p) { const c = rgb(getComputedStyle(p).backgroundColor); if (c.length >= 3 && (c.length < 4 || c[3] > 0.5)) return c; p = p.parentElement; } return rgb(getComputedStyle(document.body).backgroundColor); };
  const same = (c1, c2) => { const x = rgb(c1), y = rgb(c2); return x.length >= 3 && y.length >= 3 && Math.abs(x[0] - y[0]) < 2 && Math.abs(x[1] - y[1]) < 2 && Math.abs(x[2] - y[2]) < 2; };
  const haloOf = (n) => {
    const c = getComputedStyle(n);
    if (c.outlineStyle !== 'none' && px(c.outlineWidth) >= 1) return { kind: 'outline', width: px(c.outlineWidth), color: c.outlineColor, onToken: same(c.outlineColor, accent), on: n };
    const m = [...c.boxShadow.matchAll(/(rgba?\([^)]*\))\s+0px\s+0px\s+0px\s+([\d.]+)px(?!\s+inset)/g)].find((x) => same(x[1], accent)) || [...c.boxShadow.matchAll(/(rgba?\([^)]*\))\s+0px\s+0px\s+0px\s+([\d.]+)px(?!\s+inset)/g)][0];
    if (m) return { kind: 'shadow', width: px(m[2]), color: m[1], onToken: same(m[1], accent), on: n };
    return null;
  };
  let n = start, h = null, depth = 0;
  for (; n && depth < 5; n = n.parentElement, depth++) { h = haloOf(n); if (h) break; }
  if (h) {
    const behind = solidBehind(h.on);
    out.halo = { kind: h.kind, width: h.width, color: h.color, onToken: h.onToken, wrapperDepth: depth, contrast: Math.round(ratio(rgb(h.color), behind) * 100) / 100, behind: behind.join(',') };
  }
  out.accent = accent;
  out.focusVisible = (() => { try { return a ? a.matches(':focus-visible') : false; } catch { return false; } })();
  out.sheetTitle = (document.querySelector('#sheet-title') || {}).textContent || '';
  return out;
}, sel);

// The matrix: the two sizes the owner named first, then the iPad both ways (820x1180 portrait, 1180x820 landscape). Touch where the device has it.
export const VIEWPORTS = [
  { name: '1440x900 mouse', w: 1440, h: 900, touch: false },
  { name: '390x844 touch', w: 390, h: 844, touch: true, mobile: true },
  { name: '820x1180 iPad portrait touch', w: 820, h: 1180, touch: true },
  { name: '1180x820 iPad landscape touch', w: 1180, h: 820, touch: true },
];
// CTA_BROWSER=webkit runs the same cells in Playwright's WebKit build (still not a real iPad: no Safari chrome, no on-screen keyboard, no iOS focus rules).
let wk = null;
export const newPage = async (chromium, vp) => {
  const browser = process.env.CTA_BROWSER === 'webkit' ? (wk = wk || await (await import('@playwright/test')).webkit.launch(process.env.CTA_WEBKIT_EXE ? { executablePath: process.env.CTA_WEBKIT_EXE } : {})) : chromium;
  const ctx = await browser.newContext({ viewport: { width: vp.w, height: vp.h }, hasTouch: vp.touch, isMobile: !!vp.mobile });
  await ctx.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  const page = await ctx.newPage();
  return { ctx, page };
};
// A tap on a touch device, a click with a mouse: the same CTA, pressed the way that device presses it.
export const press = (loc, vp) => (vp.touch ? loc.tap({ timeout: 5000 }) : loc.click({ timeout: 5000 }));
// What a landing owes the host, as one list of failures (empty is a pass). `vp` sets the tap floor and the keyboard allowance.
export const owed = (m, vp, { needHalo = true, contrast = true } = {}) => {
  const f = [];
  if (!m.exists) return ['the landing element ' + m.sel + ' is not on screen (active: ' + m.active + ')'];
  if (!m.visible) f.push('not visible');
  if (!m.inViewport) f.push('outside the viewport ' + JSON.stringify(m.rect));
  if (!m.uncovered) f.push('covered by ' + m.hit);
  if (!m.focused) f.push('keyboard focus is on ' + m.active + ', not the landing');
  if (needHalo) {
    if (!m.halo) f.push('no halo drawn (focus-visible=' + m.focusVisible + ')');
    else {
      if (m.halo.width < 2) f.push('halo ' + m.halo.width + 'px, under 2px');
      if (!m.halo.onToken) f.push('halo color ' + m.halo.color + ' is not the accent ' + m.accent);
      if (contrast && m.halo.contrast < 3) f.push('halo contrast ' + m.halo.contrast + ':1 against ' + m.halo.behind + ', under 3:1');
    }
  }
  if (vp.touch && m.rect && Math.min(m.rect.h, m.rect.w) < 44 && m.rect.h < 44) f.push('tap target ' + m.rect.w + 'x' + m.rect.h + ', under 44px tall');
  // No real on-screen keyboard here: a landed field must sit in the upper part of the screen, where an iPad keyboard (about 40% of the height) leaves it.
  if (vp.touch && m.rect && vp.h && m.rect.y + m.rect.h > vp.h * 0.62) f.push('lower than the keyboard-safe 62% line (bottom ' + (m.rect.y + m.rect.h) + ' of ' + vp.h + ')');
  return f;
};
