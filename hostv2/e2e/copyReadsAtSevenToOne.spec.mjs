// ─── GRAY COPY READS AT 7:1, ON EVERY MAIN SCREEN (owner, 12/5/2026: "Steel is
// still the accent. But need more copy contrast for readability."; option B) ──
//
// The delivery check for copyTokensClearSeven.test.mjs. It opens ten screens the
// way a host does (Next step, Your plan, The Day, After, Calls to make, What
// could go wrong, Guests, Your invite, Your money, the shopping list), light and
// dark, at 390x844 and 1194x834, and walks every text node a host can SEE:
// each scroller is stepped through and a node counts only when a hit test at it
// lands on it, so a page stacked under a part page does not count.
//
// Each node's ground is composited up to the first opaque layer with every
// ancestor's opacity applied; a gradient fill (the steel button) is read at its
// worst stop, and the canvas glow is tried stop by stop for the floor.
//
//  (1) FLOOR: every node clears 4.5:1 (3:1 when large) at its worst point.
//      Disabled controls are exempt (WCAG 1.4.3).
//  (2) TARGET: a node painted with a gray copy token (--ink-soft, --muted,
//      --faint, --carbon-muted, or the Guests kit's --ink-2) clears 7:1 on its
//      ground, where that ground is plain (no tint laid over it).
//  (3) ONE SOURCE: every node's color is a token theme.js sets (or the kit's
//      --ink-2), never a raw color written at a component.
//
// Red on main (12/5/2026): see the commit that added this file for the counts.
import { test, expect, settled } from './fixtures.mjs';

const SCREENS = [
  { name: 'Next step', place: 'next' },
  { name: 'Your plan', place: 'plan' },
  { name: 'The Day', place: 'day' },
  { name: 'After', place: 'after' },
  { name: 'Calls to make', part: 'decisions' },
  { name: 'What could go wrong', part: 'risks' },
  { name: 'Guests', part: 'guests' },
  { name: 'Your invite', open: 'invite' },
  { name: 'Your money', part: 'budget' },
  { name: 'Shopping list', open: 'trim' },
];

const boot = async (page, [w, h], theme, query = '') => {
  await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((th) => {
    localStorage.setItem('ngw-hostv2-last-event', 'ev-x-retirement-party');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-analytics-notice-seen', '1');
    localStorage.setItem('ngw-theme', th);
  }, theme);
  await page.goto('?elegant=1' + query);
  await settled(page);
};

const open = async (page, s, w) => {
  const phone = w < 640;
  if (s.open) return;
  if (s.place) {
    await page.locator(phone ? `[data-shell-tab="${s.place}"]` : `[data-shell-side] [data-shell-place="${s.place}"]`).first().click();
  } else {
    const side = page.locator(`[data-shell-side] [data-side-section="${s.part}"], [data-shell-side] [data-yp-part="${s.part}"]`).first();
    if (!phone && await side.count()) await side.click();
    else {
      await page.locator(phone ? '[data-shell-tab="plan"]' : '[data-shell-side] [data-shell-place="plan"]').first().click();
      await page.locator(`[data-yp-section="${s.part}"], [data-yp-part="${s.part}"]`).first().click();
    }
  }
  await page.waitForTimeout(1200);
};

// Runs in the page: one row per seen text-bearing element.
const walk = (page) => page.evaluate(async () => {
  const anims = document.getAnimations().filter((a) => { const t = a.effect && a.effect.getComputedTiming && a.effect.getComputedTiming(); return t && Number.isFinite(t.endTime); }).map((a) => a.finished.catch(() => {}));
  await Promise.race([Promise.all(anims), new Promise((r) => setTimeout(r, 5000))]);
  const cv = document.createElement('canvas').getContext('2d');
  const parse = (s) => {
    if (!s || s === 'transparent') return null;
    const m = String(s).match(/^color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.]+))?\)/);
    if (m) return { r: +m[1] * 255, g: +m[2] * 255, b: +m[3] * 255, a: m[4] === undefined ? 1 : +m[4] };
    const n = String(s).match(/^rgba?\(([^)]+)\)/);
    if (n) { const p = n[1].split(/[ ,/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; }
    cv.fillStyle = '#01020300'; cv.fillStyle = s; const h = cv.fillStyle;
    if (h === '#01020300' || h === 'rgba(1, 2, 3, 0)') return null;
    if (h.startsWith('#')) return { r: parseInt(h.slice(1, 3), 16), g: parseInt(h.slice(3, 5), 16), b: parseInt(h.slice(5, 7), 16), a: 1 };
    const x = h.match(/[\d.]+/g).map(Number); return { r: x[0], g: x[1], b: x[2], a: x.length > 3 ? x[3] : 1 };
  };
  const over = (t, b) => { const a = t.a + b.a * (1 - t.a); const ch = (k) => (t[k] * t.a + b[k] * b.a * (1 - t.a)) / a; return { r: ch('r'), g: ch('g'), b: ch('b'), a }; };
  const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
  const key = (c) => [c.r, c.g, c.b].map((v) => Math.round(v)).join(',') + '/' + Math.round(c.a * 100);
  // The token table: every color theme.js set on the root, plus the kit's --ink-2.
  const tok = {};
  const add = (k, v) => { const c = parse(v); if (c) (tok[key(c)] = tok[key(c)] || []).push(k); };
  const st = document.documentElement.style;
  const root = getComputedStyle(document.documentElement);
  for (let i = 0; i < st.length; i++) { const k = st[i]; if (k.startsWith('--')) { const v = root.getPropertyValue(k).trim(); if (!/gradient|shadow|cubic|ms$|px/.test(v)) add(k, v); } }
  const gk = document.querySelector('.gk.gk-v2');
  if (gk) { const probe = document.createElement('i'); probe.style.color = 'var(--ink-2)'; gk.appendChild(probe); add('--ink-2', getComputedStyle(probe).color); probe.remove(); }
  const COPY = ['--ink-soft', '--muted', '--faint', '--carbon-muted', '--ink-2'];

  const els = new Set();
  const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.nodeValue.trim().length > 1 ? 1 : 2) });
  for (let n = tw.nextNode(); n; n = tw.nextNode()) if (n.parentElement) els.add(n.parentElement);
  const cands = [...els];
  const seen = new Set();
  const scrollerOf = (n) => { for (; n && n !== document.body; n = n.parentElement) { const o = getComputedStyle(n).overflowY; if ((o === 'auto' || o === 'scroll') && n.scrollHeight > n.clientHeight + 4) return n; } return document.scrollingElement; };
  const sc = new Set();
  for (const fx of [0.1, 0.3, 0.5, 0.7, 0.9]) for (const fy of [0.3, 0.6]) { const t = document.elementFromPoint(innerWidth * fx, innerHeight * fy); if (t) sc.add(scrollerOf(t)); }
  const look = () => {
    for (const e of cands) {
      if (seen.has(e)) continue;
      const r = e.getBoundingClientRect();
      if (!(r.width > 0 && r.height > 0) || r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) continue;
      const x = Math.min(Math.max(r.left + Math.min(r.width / 2, 8), 0), innerWidth - 1), y = Math.min(Math.max(r.top + r.height / 2, 0), innerHeight - 1);
      const t = document.elementFromPoint(x, y);
      if (t && (t === e || e.contains(t) || t.contains(e))) seen.add(e);
    }
  };
  look();
  for (const s of sc) {
    const start = s.scrollTop;
    for (let i = 0; i < 14 && s.scrollTop + s.clientHeight < s.scrollHeight - 2; i++) { s.scrollTop += Math.max(200, s.clientHeight * 0.7); await new Promise((r) => setTimeout(r, 180)); look(); }
    s.scrollTop = start;
  }
  const out = [];
  for (const el of seen) {
    if (el.closest('[inert], [data-under], [aria-hidden="true"], svg, .sr-only')) continue;
    const cs = getComputedStyle(el);
    if (cs.visibility === 'hidden') continue;
    let opacity = 1; const layers = [];
    const fc = parse(cs.color); if (!fc) continue;
    const textOn = (bg) => over({ ...fc, a: fc.a * opacity }, bg);
    for (let p = el; p && p.nodeType === 1; p = p.parentElement) {
      const ps = getComputedStyle(p);
      opacity *= parseFloat(ps.opacity);
      if (layers.some((l) => l.base.a >= 1)) continue;
      const img = ps.backgroundImage && ps.backgroundImage !== 'none' && !/url\(/.test(ps.backgroundImage)
        ? (ps.backgroundImage.match(/(rgba?\([^)]+\)|color\([^)]+\)|#[0-9a-f]{3,8}|transparent)/gi) || []).map((s) => parse(s) || { r: 0, g: 0, b: 0, a: 0 }) : [];
      const fill = img.length > 0 && img.every((c) => c.a >= 1);
      const bc = parse(ps.backgroundColor);
      if ((bc && bc.a > 0) || img.length) layers.push({ base: fill ? { ...img[0], a: 1 } : (bc || { r: 0, g: 0, b: 0, a: 0 }), stops: img, fill });
    }
    if (opacity < 0.05) continue;
    const body = parse(getComputedStyle(document.body).backgroundColor);
    const ground = body && body.a > 0 ? { ...body, a: 1 } : { r: 0, g: 0, b: 0, a: 1 };
    for (const l of layers) if (l.fill) l.base = l.stops.reduce((w, s) => (ratio(textOn(s), s) < ratio(textOn(w), w) ? s : w));
    const compose = (pick) => { let bg = ground; for (let i = layers.length - 1; i >= 0; i--) { bg = over(layers[i].base, bg); const s = !layers[i].fill && pick(i); if (s) bg = over(s, bg); } return bg; };
    const plainBg = compose(() => null);
    const plain = ratio(textOn(plainBg), plainBg);
    let worst = plain;
    layers.forEach((l, i) => l.stops.forEach((s) => { const bg = compose((j) => (j === i ? s : null)); worst = Math.min(worst, ratio(textOn(bg), bg)); }));
    const size = parseFloat(cs.fontSize), weight = Number(cs.fontWeight);
    const names = tok[key(fc)] || [];
    out.push({
      text: [...el.childNodes].filter((c) => c.nodeType === 3).map((c) => c.nodeValue).join(' ').replace(/\s+/g, ' ').trim().slice(0, 40),
      cls: String(el.className || el.tagName).slice(0, 30),
      large: size >= 24 || (size >= 18.66 && weight >= 700),
      disabled: !!el.closest(':disabled, [aria-disabled="true"]'),
      copy: names.find((n) => COPY.includes(n)) || null,
      token: names[0] || null,
      tinted: layers.some((l) => !l.fill && l.base.a > 0 && l.base.a < 1),
      plain: Math.round(plain * 100) / 100, worst: Math.round(worst * 100) / 100,
    });
  }
  return out;
});

for (const theme of ['light', 'dark']) {
  for (const vp of [[390, 844], [1194, 834]]) {
    test(`${theme} at ${vp.join('x')}: every main screen's copy clears the floor and gray copy reads at 7:1`, async ({ page }) => {
      test.setTimeout(420_000);
      const floor = [], target = [], raw = [];
      let total = 0, copy = 0;
      for (const s of SCREENS) {
        await boot(page, vp, theme, s.open ? `&open=${s.open}` : '');
        await open(page, s, vp[0]);
        const rows = await walk(page);
        total += rows.length;
        for (const r of rows) {
          const at = `${s.name}: "${r.text}" (${r.cls})`;
          if (!r.disabled && r.worst < (r.large ? 3 : 4.5)) floor.push(`${at} ${r.worst}:1`);
          if (r.copy) { copy += 1; if (!r.tinted && r.plain < 7) target.push(`${at} ${r.copy} ${r.plain}:1`); }
          if (!r.token) raw.push(at);
        }
      }
      expect(total, 'the walk reaches the screens').toBeGreaterThan(300);
      expect(copy, 'the walk finds the gray copy').toBeGreaterThan(150);
      expect(floor, `${floor.length} nodes under the 4.5:1 floor`).toEqual([]);
      expect(target, `${target.length} gray copy nodes under 7:1`).toEqual([]);
      expect(raw, `${raw.length} nodes on a raw color, not a token`).toEqual([]);
    });
  }
}
