// Independent re-score, lodging (rescore-misc2, 12/15/2026). Measures and captures the five lodging steps; not a gate.
// Writes review-artifacts/rescore-misc2/{shots,data}. Measured here, not read off the builder's spec.
import fs from 'node:fs';
import path from 'node:path';
import { test } from './fixtures.mjs';
import { dateIn, dateAfter } from './lodgingFixesSeed.mjs';

const OUT = path.resolve('review-artifacts/rescore-misc2');
const START = dateIn(120);
const BASE = { id: 'e2e-rs2-lodging', name: 'Mom’s 80th Birthday', type: 'Birthday', isDestination: true, venueCity: 'Santa Fe', venueState: 'NM',
  date: START, endDate: dateAfter(START, 3), guestMode: 'count', guestEstimate: 10, guestCount: 10, guestCountSource: 'host',
  totalBudget: 4800, budget: [], guests: [], vendors: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };
const OPTS = [
  { id: 'p1', label: 'Adobe House near the Plaza', url: 'https://www.airbnb.com/rooms/1001', sleeps: 12, beds: 8, totalPrice: 2400, status: 'option' },
  { id: 'p2', label: 'Canyon Road Casita', url: 'https://www.airbnb.com/rooms/1002', sleeps: 10, beds: 7, totalPrice: 2180, status: 'option' },
];
const STEPS = {
  find: { ...BASE },
  findNoAddr: { ...BASE },
  town: { ...BASE, venueCity: '', venueState: '' },
  weigh: { ...BASE, lodgingOptions: OPTS },
  booked: { ...BASE, lodgingOptions: [{ ...OPTS[0], status: 'chosen' }], lodging: { hotelName: 'Adobe House near the Plaza', from: 'typed off the confirmation', code: 'CONF-12345', totalCost: 2400 } },
};
const SIZES = [['1440x900', 1440, 900], ['1180x820', 1180, 820], ['390x844', 390, 844]];

const MEASURE = `(() => {
  const parse = (c) => { const m = String(c).match(/[\\d.]+/g) || [0,0,0]; const n = m.map(Number); return { r: n[0], g: n[1], b: n[2], a: n.length > 3 ? n[3] : 1 }; };
  const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const ground = (el) => { const chain = []; for (let n = el; n; n = n.parentElement) chain.push(parse(getComputedStyle(n).backgroundColor));
    let bg = { r: 255, g: 255, b: 255 }; for (const c of chain.reverse()) if (c.a > 0) bg = { r: c.r * c.a + bg.r * (1 - c.a), g: c.g * c.a + bg.g * (1 - c.a), b: c.b * c.a + bg.b * (1 - c.a) }; return bg; };
  const ratio = (a, b) => { const x = lum(a) + 0.05, y = lum(b) + 0.05; return Math.max(x, y) / Math.min(x, y); };
  const shown = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const lines = (el) => { const cs = getComputedStyle(el); const lh = cs.lineHeight === 'normal' ? parseFloat(cs.fontSize) * 1.2 : parseFloat(cs.lineHeight); return Math.round(el.getBoundingClientRect().height / lh * 10) / 10; };
  const wrap = document.querySelector('.lc-wrap');
  const small = [];
  for (const el of document.querySelectorAll('.lc-wrap button, .lc-wrap a[href], .lc-wrap summary, .lc-wrap input, .lc-wrap textarea, .lc-wrap select, .lc-wrap [role=button]')) {
    if (!shown(el)) continue; const r = el.getBoundingClientRect();
    if (r.height < 43.5 || r.width < 43.5) small.push((el.getAttribute('aria-label') || el.innerText || el.tagName).trim().slice(0, 36) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height));
  }
  const heads = [...document.querySelectorAll('.lc-wrap h1, .lc-wrap h2, .lc-wrap h3, [data-lc-step-line], .neu-lc-step-t')].filter(shown).map((h) => ({ t: h.innerText.trim().slice(0, 60), lines: lines(h) }));
  const caps = [];
  for (const el of document.querySelectorAll('.lc-wrap *')) { if (!shown(el)) continue; if (getComputedStyle(el).textTransform === 'uppercase') caps.push(el.className + ': ' + el.innerText.trim().slice(0, 30)); }
  const door = document.querySelector('.lc-doors a'); const db = door && door.getBoundingClientRect();
  const field = document.querySelector('textarea.lc-field, .lc-field[aria-label*="Paste"]'); const fb = field && field.getBoundingClientRect();
  const dots = [...document.querySelectorAll('[data-lc-step-key] .neu-light')].map((d) => { const cs = getComputedStyle(d); const bgc = parse(cs.backgroundColor);
    const key = d.parentElement; return { state: [...d.classList].filter((c) => /^is-/.test(c)).join(' '), color: cs.backgroundColor, ratioBase: Math.round(ratio(bgc, ground(key)) * 100) / 100, w: Math.round(d.getBoundingClientRect().width), keyW: Math.round(key.getBoundingClientRect().width), keyH: Math.round(key.getBoundingClientRect().height) }; });
  const txt = document.body.innerText;
  return { vw: innerWidth, vh: innerHeight, scrollW: document.documentElement.scrollWidth, overflowX: document.documentElement.scrollWidth > innerWidth + 1,
    door: db && { text: door.innerText.trim(), top: Math.round(db.top), bottom: Math.round(db.bottom), h: Math.round(db.height) }, paste: fb && { top: Math.round(fb.top), bottom: Math.round(fb.bottom) },
    small, heads, caps, dots, has: { theParty: /The party/.test(txt), theVenue: /The venue:/.test(txt), nOfM: (txt.match(/\\d+ of \\d+/g) || []).slice(0, 4), brought: /What you brought back/.test(txt), change: /Change the venue/.test(txt), addAddr: /Add the venue address/.test(txt), shareDue: /share is due by/.test(txt) },
    wrapW: wrap ? Math.round(wrap.getBoundingClientRect().width) : null, text: txt.slice(0, 1800) };
})()`;

for (const [step, ev] of Object.entries(STEPS)) for (const theme of ['dark', 'light']) for (const [name, w, h] of SIZES) {
  if (step === 'findNoAddr') continue;
  test(`lodging ${step} ${theme} ${name}`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript(([e, th]) => { localStorage.setItem('ngw-theme', th); if (sessionStorage.getItem('s')) return; sessionStorage.setItem('s', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-welcomed', '1'); }, [ev, theme]);
    await page.goto('./?demo=lodging&neu=1&theme=' + theme);
    await page.locator('.lc-wrap').waitFor({ state: 'visible', timeout: 20000 });
    await page.waitForTimeout(600);
    const m = await page.evaluate(MEASURE);
    fs.writeFileSync(path.join(OUT, 'data', `lodging-${step}-${name}-${theme}.json`), JSON.stringify(m, null, 1));
    await page.screenshot({ path: path.join(OUT, 'shots', `now-lodging-${step}-${name}-${theme}.png`) });
  });
}
