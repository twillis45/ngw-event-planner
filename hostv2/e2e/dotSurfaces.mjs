// ─── EVERY SURFACE THAT CAN SHOW A STATUS DOT, AND HOW TO FIND THE DOTS ON IT (shared by everyDotIsTheOneDot.spec.mjs) ───
// One list: a scene is "the plan" (the Your plan page) or a section opened by name. A dot is any visible element or ::before/::after that is a small
// (<= 16px) round box with a fill, classed by the status token it is nearest to (done, needs, now). OKLab distance x100 is the delta E.
// The surfaces: the plan page, then every plan tile's page (the part list sits there), as planListsMatch opens them: the tile row by data-yp-section.
export const SECTIONS = ['venue', 'guests', 'food', 'budget', 'decisions', 'tasks', 'vendors', 'calendar', 'seating', 'messages', 'days', 'meaning'];
export const visitDoors = async (page, vp, toPlan, fn) => {
  const seen = []; page.setDefaultTimeout(4000);
  for (const k of SECTIONS) {
    try {
      await toPlan(page, vp);
      if (vp.width < 1024 && await page.locator('.sheet').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(250); }
      const row = (vp.width < 1024 ? page.locator('[data-your-plan] [data-yp-section="' + k + '"]') : page.locator('.board[data-shell-view="plan"] .yp-row[data-yp-section="' + k + '"]')).first();
      if (!(await row.count())) { console.log('DOTSURFACE', k, 'no tile'); continue; }
      await row.click({ timeout: 3000 }); await page.waitForTimeout(500); await fn(k); seen.push(k);
    } catch (e) { console.log('DOTSURFACE', k, 'not reachable', String(e).split('\n')[0].slice(0, 80)); }
  }
  return seen;
};
export const DELTA_E = 1;

// THE PLAIN LIGHTS: the only done / on-now dots that may show the bare carved floor. They are not status marks (a key's LED, a radio, a handle, a
// picked option, a counted guest or seat), so no glyph. Any other done or on-now dot without its glyph is a failure: add here only with a reason.
export const PLAIN_LIGHTS = [
  '.neu-led', '.neu-fl-dot.is-on', '.neu-inv-led', '.neu-lc-led', '.neu-dn-kicker', '.neu-iv-here', '.neu-iv-led', '.neu-iv-segkey', '.neu-cat', '.neu-pay-go', '.neu-cut-dot', '.neu-cut',
  '.neu-copy', '.optdot', '.radio', '.mini', '.toast-eye', '.srctier-name', '.nr-l', '.sl-when', '.pulse-day', '.vc-pill', '.vd-reply-apply', '.cta', '.neu-key', '.neu-hr-lit',
  '.neu-set-key', '.primary', '.neu-handoff-go', '.neu-live-done', '.store-busy-dot', '.busy-dot', '.fcheck', '.tok', '.seat', '.tq-tok', '.neu-sent-led', '.trim-gap b', '[data-qr-save]',
  '.neu-hr-light.is-ok', '.acts .a',
  // handles and counted lights converted 1/1/2027: the dial's knob and state light, a picked money way, the timelines' beads
  '.neu-bd-knob', '.neu-bd-state', '.neu-wq-wled', '.neu-bo-bead', '.neu-off-bead',
  '.neu-mh-led',   // room left under the budget: nothing was finished
  '.neu-fl-chipdot',   // which fare is chosen or "Lowest total": nothing was finished
];

export const collectDots = (plain = []) => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const rgb = (c) => { cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = c; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lin = (v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lab = ([r, g, b]) => { r = lin(r); g = lin(g); b = lin(b); const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b); return [0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s, 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s]; };
  const dE = (a, b) => 100 * Math.hypot(...lab(a).map((v, i) => v - lab(b)[i]));
  const tok = {}; for (const k of ['done', 'needs', 'now']) { const p = document.createElement('i'); p.style.cssText = 'position:fixed;background:var(--neu-dot-' + k + ')'; document.body.appendChild(p); tok[k] = rgb(getComputedStyle(p).backgroundColor); p.remove(); }
  // a state's mark is its carve over the plain floor (a key's LED, a radio) or its glyph face; late is amber, so it is one of needs' two faces
  const recipe = {}; for (const k of ['done', 'needs', 'now']) { const faces = []; let shadow; for (const face of ['bead', k + '-face', ...(k === 'needs' ? ['late-face'] : [])]) { const p = document.createElement('i'); p.style.cssText = `position:fixed;background-image:var(--neu-dot-${face});box-shadow:var(--neu-dot-${k}-shadow)`; document.body.appendChild(p); const c = getComputedStyle(p); faces.push(c.backgroundImage); shadow = c.boxShadow; p.remove(); } recipe[k] = { faces, shadow }; }
  const STRIP = (s) => s.replace(/color\([^)]*\)|rgba?\([^)]*\)|oklab\([^)]*\)|oklch\([^)]*\)|hsla?\([^)]*\)|#[0-9a-fA-F]{3,8}\b/g, 'C').replace(/\s+/g, ' ').trim();
  const out = [];
  const name = (e, ps) => e.tagName.toLowerCase() + (e.classList.length ? '.' + [...e.classList].slice(0, 3).join('.') : '') + (e.closest('[data-shell-view],[data-part],[data-neu-vp-day],.vcard') ? '' : '') + (ps || '');
  for (const e of document.querySelectorAll('body *')) for (const ps of [null, '::before', '::after']) {
    if (e.closest('svg') || e.tagName === 'svg') continue;
    if (e.closest('.neu-rail-dot') || e.classList.contains('watch-dot')) continue;   // list bullets (the hero's watch list, steel) and the calendar rail's beads are structure, not status lights
    if (false) continue;   // the calendar rail's raised and pressed beads are structure, not status lights
    const cs = getComputedStyle(e, ps); if (ps && (cs.content === 'none' || cs.content === 'normal')) continue;
    if (!e.getClientRects().length) continue;
    const w = parseFloat(cs.width), h = parseFloat(cs.height); if (!(w >= 5 && w <= 16 && h >= 5 && h <= 16) || Math.abs(w - h) > 1) continue;
    if (parseFloat(cs.borderTopLeftRadius) < Math.min(w, h) / 2 - 0.5 && !/50%/.test(cs.borderTopLeftRadius)) continue;
    const c = rgb(cs.backgroundColor); if (c[3] < 0.9) continue;
    // a status dot: chromatic (the open grey is not one) and within 25 degrees of a status token's hue; its distance is then measured to that token
    const hue = (x) => { const [, a, b] = lab(x); return { h: (Math.atan2(b, a) * 180 / Math.PI + 360) % 360, c: Math.hypot(a, b) }; };
    const hc = hue(c); if (hc.c < 0.05) continue;
    let best = null; for (const k of Object.keys(tok)) { const hk = hue(tok[k]); const dh = Math.abs(((hc.h - hk.h) + 540) % 360 - 180); if (dh <= 25 && (best === null || dh < best.dh)) best = { k, dh, d: dE(c, tok[k]) }; }
    if (!best) continue;
    out.push({ sel: name(e, ps || ''), cls: [...e.classList].join(' '), state: best.k, dE: best.d, structural: recipe[best.k].faces.some((f) => STRIP(f) === STRIP(cs.backgroundImage)) && STRIP(cs.boxShadow) === STRIP(recipe[best.k].shadow), fill: cs.backgroundColor, size: w, bare: cs.backgroundImage === 'none', plainLight: plain.some((q) => e.matches(q)) || (e.matches('.neu-light.is-now') && !!e.parentElement && e.parentElement.matches('.neu-af-cta, .neu-key.is-lit')), tile: (e.closest('[class]') || {}).className || '' });
  }
  return out;
};
