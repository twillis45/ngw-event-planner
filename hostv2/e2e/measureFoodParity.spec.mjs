// ─── FOOD PARITY, MEASURED (?neu=1) ───────────────────────────────────────────
// For every card the parity rows built or changed: tap targets >= 44px, text contrast >= 4.5:1 (3:1 for large text),
// nothing wider than its card or the screen, and at most one lit key on the screen. Measured in the browser at the
// project's width (390 on the phone project; 768, 1024 and 1440 elsewhere). Writes a screenshot per scenario to
// review-artifacts/food-parity/ for the side-by-side with the board. Prints the numbers; fails on any breach.
import { test, expect, settled, openSectionByName, quietDateIn } from './fixtures.mjs';
import fs from 'node:fs';

const OUT = 'review-artifacts/food-parity/';
const PLAN = { id: 'm', name: 'Cookout', type: 'The Cookout', createdAt: '2026-11-20', date: quietDateIn(30), guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707' };
const ALL = { grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Full bar + punch', game_day: 'No — cookout only', fire_type: 'Charcoal' };
const KEY = '[data-vp-key], [data-part-action]';

const boot = async (page, plan) => {
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, plan);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1' + (process.env.FOOD_THEME ? '&theme=' + process.env.FOOD_THEME : ''));
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
};
const listSheet = async (page) => {
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  return page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet])');
};
const openItem = async (page, name) => {
  const sheet = await listSheet(page);
  await sheet.getByRole('button', { name: new RegExp('^Open ' + name) }).first().click();
  return sheet;
};
const people = [{ id: 'a', name: 'Sam', rsvp: 'yes', diets: ['Vegetarian'] }, { id: 'b', name: 'Kim', rsvp: 'yes', needs: 'shellfish allergy' }];

const SCENES = {
  C24: { roots: ['[data-diet-reopen]'], run: async (p) => boot(p, { ...PLAN, foodChoices: ALL, dietaryNoted: true, allergiesNoted: true, dietaryNotedTags: ['Vegetarian'], guests: people }) },
  W3: { roots: ['[data-menu-calls]', KEY], run: async (p) => boot(p, { ...PLAN, foodChoices: { grill_master: 'Host grills', cooking_model: 'Host cooks everything' } }) },
  W4: { roots: ['[data-vp-step]', KEY], run: async (p) => boot(p, { ...PLAN, foodChoices: ALL, guests: [{ id: 'a', name: 'Sam', rsvp: 'yes', needs: 'nut allergy' }, { id: 'b', name: 'Kim', rsvp: 'yes' }] }) },
  W9: { roots: ['[data-vp-step]', KEY], run: async (p) => boot(p, { ...PLAN, foodChoices: ALL, dietaryNoted: true, allergiesNoted: true }) },
  W6: { roots: ['[data-vp-step]', KEY], run: async (p) => boot(p, { ...PLAN, foodChoices: { ...ALL, cooking_model: 'Potluck — assign dishes' }, dietaryNoted: true, allergiesNoted: true }) },
  F8: { roots: ['[data-no-kitchen]'], run: async (p) => boot(p, { ...PLAN, name: 'Mom’s 80th', type: 'Birthday', date: '2027-06-17', endDate: '2027-06-21', isDestination: true, venueCity: 'Santa Fe', state: 'NM', guestCount: 10, totalBudget: 4000, foodChoices: { food_style: 'Drop-off catering', alcohol: 'Beer + wine', dest_lodging: 'A room block I guarantee fills' } }) },
  SH8: { roots: ['[data-paid-conflict]'], run: async (p) => { await boot(p, { ...PLAN, foodChoices: ALL, paidConflicts: { p_ribs: { amounts: [64.65, 68] } } }); await openItem(p, 'Ribs'); } },
  SH9: { roots: ['[data-swaps]'], run: async (p) => { await boot(p, { ...PLAN, name: 'Game night', type: 'Watch Party' }); await openItem(p, 'Chicken wings'); await p.locator('[data-shop-item-sheet] [data-swaps] summary').click(); await p.locator('[data-shop-item-sheet] [data-swaps] .chips .chip').first().click(); } },
  SH10: { roots: ['[data-where-from]'], run: async (p) => { await boot(p, { ...PLAN, foodChoices: ALL }); await openItem(p, 'Ribs'); await p.locator('[data-shop-item-sheet] [data-where-from] summary').click(); } },
  W15: { roots: ['[data-ni-meter]'], run: async (p) => { await boot(p, { ...PLAN, name: 'Game night', type: 'Watch Party' }); await openItem(p, 'Chicken wings'); } },
  F4: { roots: ['[data-est-lines]'], run: async (p) => { await boot(p, { ...PLAN, foodChoices: ALL }); const s = await listSheet(p); await s.getByRole('button', { name: /^What’s in the estimate$/ }).click(); } },
};

const measure = (roots) => {
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', { willReadFrequently: true });
  const toRgb = (s) => { if (!s || s === 'transparent') return { r: 0, g: 0, b: 0, a: 0 }; cx.clearRect(0, 0, 1, 1); cx.fillStyle = '#000'; cx.fillStyle = s; cx.fillRect(0, 0, 1, 1); const d = cx.getImageData(0, 0, 1, 1).data; return { r: d[0], g: d[1], b: d[2], a: d[3] / 255 }; };
  const over = (top, under) => ({ r: top.r * top.a + under.r * (1 - top.a), g: top.g * top.a + under.g * (1 - top.a), b: top.b * top.a + under.b * (1 - top.a), a: 1 });
  const lum = (c) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c.r) + 0.7152 * f(c.g) + 0.0722 * f(c.b); };
  const bgOf = (el) => { const stack = []; for (let n = el; n; n = n.parentElement) { const c = toRgb(getComputedStyle(n).backgroundColor); if (c && c.a > 0) { stack.push(c); if (c.a >= 0.99) break; } } let bg = { r: 30, g: 32, b: 36, a: 1 }; for (const c of stack.reverse()) bg = over(c, bg); return bg; };
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const scope = [...document.querySelectorAll('.sheet[role="dialog"]')].pop() || document;
  const out = { taps: [], contrast: [], overflow: [], lit: 0, keys: [] };
  const vw = window.innerWidth;
  const els = [];
  for (const sel of roots) for (const r of scope.querySelectorAll(sel)) if (vis(r)) els.push(r);
  if (!els.length) return { missing: roots };
  for (const root of els) {
    const rr = root.getBoundingClientRect();
    const all = [root, ...root.querySelectorAll('*')];
    if (root.scrollWidth > root.clientWidth + 1 && getComputedStyle(root).overflowX !== 'visible') out.overflow.push('root clips: ' + root.className);
    for (const el of all) {
      if (!vis(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.right > vw + 1 || r.left < -1) out.overflow.push('off-screen: ' + (el.className || el.tagName) + ' ' + Math.round(r.left) + '..' + Math.round(r.right));
      if (root !== el && r.right > rr.right + 1 && getComputedStyle(root).overflowX === 'visible' && el.tagName !== 'SPAN') out.overflow.push('past card: ' + (el.className || el.tagName));
      if (el !== root && el.scrollWidth > el.clientWidth + 1 && !['visible'].includes(getComputedStyle(el).overflowX) && el.clientWidth > 1) out.overflow.push('clipped: ' + (el.className || el.tagName));
      if (el.matches('button, a[href], [role="radio"], [role="button"], summary, input, select, textarea')) out.taps.push({ el: (el.getAttribute('data-nk-door') || el.getAttribute('data-price-key') || el.getAttribute('data-bring') || el.textContent || el.tagName).trim().slice(0, 28), w: Math.round(r.width), h: Math.round(r.height) });
      const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (own) {
        const cs = getComputedStyle(el);
        const fg = toRgb(cs.color); const bg = bgOf(el);
        const f = over(fg, bg); const L1 = lum(f); const L2 = lum(bg);
        const ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
        const size = parseFloat(cs.fontSize); const bold = Number(cs.fontWeight) >= 700;
        const need = size >= 24 || (size >= 18.66 && bold) ? 3 : 4.5;
        out.contrast.push({ t: el.textContent.trim().slice(0, 30), ratio: Math.round(ratio * 100) / 100, need, size });
      }
    }
  }
  out.keys = [...scope.querySelectorAll('[data-vp-key], [data-part-action]')].filter(vis).map((e) => e.textContent.trim().slice(0, 30));
  out.lit = out.keys.length;
  return out;
};

for (const [row, sc] of Object.entries(SCENES)) {
  test('measure ' + row, async ({ page }, info) => {
    if (info.project.name === 'mobile') await page.setViewportSize({ width: 390, height: 844 });
    await sc.run(page);
    await page.waitForTimeout(500);
    fs.mkdirSync(OUT, { recursive: true });
    await page.screenshot({ path: OUT + row + '-' + info.project.name + '.png' });
    const m = await page.evaluate(measure, sc.roots);
    expect(m.missing, row + ' root not on screen').toBeUndefined();
    const smallTaps = m.taps.filter((t) => t.w < 44 || t.h < 44);
    const lowText = m.contrast.filter((c) => c.ratio < c.need);
    console.log('MEASURE ' + row + ' ' + info.project.name + ' ' + JSON.stringify({ taps: m.taps.length, smallTaps, texts: m.contrast.length, minContrast: Math.min(...m.contrast.map((c) => c.ratio)), lowText, overflow: m.overflow, litKeys: m.keys }));
    expect.soft(smallTaps, row + ' taps under 44').toEqual([]);
    expect.soft(lowText, row + ' text under contrast').toEqual([]);
    expect.soft(m.overflow, row + ' overflow').toEqual([]);
    expect.soft(m.lit, row + ' lit keys').toBeLessThanOrEqual(1);
  });
}
