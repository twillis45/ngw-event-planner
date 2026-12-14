import { test, quietDateIn } from './fixtures.mjs';
import { bootNeu } from './neuBoardMeasure.mjs';
import fs from 'node:fs';
const base = { id: 'e2e-mg', name: 'Test Cookout', type: 'Cookout', date: quietDateIn(24), startTime: '3:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', budget: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example', foodChoices: { hosting_model: 'Host provides everything', main_dish: 'Ribs and chicken' } };
const V = [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }, { id: 'v2', name: 'DJ Example', category: 'DJ', status: 'Booked', cost: 400, depositPaid: true, depositAmt: 200 }];
const SC = { under: { ...base, totalBudget: 2000, vendors: V }, over: { ...base, totalBudget: 600, vendors: V } };
const out = [];
for (const [w, h] of [[360, 780], [390, 844], [375, 667], [360, 640]]) for (const th of ['dark', 'light']) for (const k of ['under', 'over']) test(`b ${k} ${w}x${h} ${th}`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h });
  await bootNeu(page, SC[k], { section: 'Your money', query: '&neu=1&theme=' + th });
  await page.waitForTimeout(400);
  const m = await page.evaluate(() => {
    const lum = (c) => { const m = c.match(/[\d.]+/g).map(Number).slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; };
    const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    const bgOf = (e) => { for (let a = e; a; a = a.parentElement) { const c = getComputedStyle(a).backgroundColor; if (!/rgba?\(.*, 0\)$|transparent/.test(c)) return c; } return 'rgb(255,255,255)'; };
    const hero = document.querySelector('.parthero');
    const ls = [...hero.querySelectorAll('.lbl')].map((e) => { const cs = getComputedStyle(e), r = e.getBoundingClientRect(); const rng = document.createRange(); rng.selectNodeContents(e); return { txt: e.innerText.slice(0, 20), top: +r.top.toFixed(1), bot: +r.bottom.toFixed(1), fs: cs.fontSize, fw: cs.fontWeight, lh: cs.lineHeight, color: cs.color, bg: bgOf(e), ratio: +ratio(cs.color, bgOf(e)).toFixed(2), lines: rng.getClientRects().length, sh: e.scrollHeight, ch: e.clientHeight }; });
    const wq = document.querySelector('[data-money-wq]').getBoundingClientRect(); const f = document.querySelector('[data-money-footnote]');
    return { ls, wellTop: wq.top, wellBot: wq.bottom, footTop: f ? f.getBoundingClientRect().top : null, vh: innerHeight, figTop: hero.querySelector('.fig').getBoundingClientRect().top };
  });
  out.push({ k, w, h, th, ...m }); fs.writeFileSync('review-artifacts/money-rescore-3/geom-b.json', JSON.stringify(out, null, 1));
  if (th === 'dark' && k === 'under' && h === 640) await page.screenshot({ path: `review-artifacts/money-rescore-3/under-${w}x${h}-dark-top.png` });
});
