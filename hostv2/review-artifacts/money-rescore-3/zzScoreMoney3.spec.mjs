import { test, quietDateIn } from './fixtures.mjs';
import { bootNeu } from './neuBoardMeasure.mjs';
import fs from 'node:fs';
const D = 'review-artifacts/money-rescore-3/';
const base = { id: 'e2e-mg', name: 'Test Cookout', type: 'Cookout', date: quietDateIn(24), startTime: '3:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', budget: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example', foodChoices: { hosting_model: 'Host provides everything', main_dish: 'Ribs and chicken' } };
const V = [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }, { id: 'v2', name: 'DJ Example', category: 'DJ', status: 'Booked', cost: 400, depositPaid: true, depositAmt: 200 }];
const LONGV = [{ ...V[0], name: 'Hartwell Lakeside Wedding Photography and Videography Collective', category: 'Wedding photography and videography collective' }, V[1]];
const SC = { under: { ...base, totalBudget: 2000, vendors: V }, over: { ...base, totalBudget: 600, vendors: V }, longover: { ...base, totalBudget: 600, vendors: LONGV }, nearunder: { ...base, totalBudget: 1450, vendors: V }, nearover: { ...base, totalBudget: 1300, vendors: V }, midover: { ...base, totalBudget: 1000, vendors: V } };
const H = { 360: 780, 390: 844, 430: 932 };
const out = [];
for (const w of [360, 390, 430]) for (const th of ['dark', 'light']) for (const k of Object.keys(SC)) {
  if ((k === 'nearunder' || k === 'nearover' || k === 'midover' || k === 'longover') && (th === 'light' || w === 430)) continue;
  test(`m ${k} ${w} ${th}`, async ({ page }) => {
    test.skip(page.viewportSize().width > 600 && w !== 430, 'x');
    await page.setViewportSize({ width: w, height: H[w] });
    await bootNeu(page, SC[k], { section: 'Your money', query: '&neu=1&theme=' + th });
    await page.waitForTimeout(500);
    const tag = `${k}-${w}-${th}`;
    await page.screenshot({ path: `${D}${tag}-top.png` });
    const m = await page.evaluate(() => {
      const R = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return { l: +r.left.toFixed(1), r: +r.right.toFixed(1), t: +r.top.toFixed(1), b: +r.bottom.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) }; };
      const hit = (a, b) => a && b && a.l < b.r - 0.5 && b.l < a.r - 0.5 && a.t < b.b - 0.5 && b.t < a.b - 0.5;
      const hero = document.querySelector('.parthero');
      const lbls = [...hero.querySelectorAll('.lbl')].map((e) => ({ t: e.innerText.replace(/\s+/g, ' '), color: getComputedStyle(e).color, fs: getComputedStyle(e).fontSize, ...R(e), lines: Math.round(e.getBoundingClientRect().height / parseFloat(getComputedStyle(e).lineHeight || 16)) }));
      const lbl = document.querySelector('[data-money-linelbl]');
      const lr = R(lbl);
      const bands = [...document.querySelectorAll('.neu-wq-band')].map((e) => ({ r: R(e), label: (e.querySelector('span') || {}).innerText, fig: R(e.querySelector('b')), lab: R(e.querySelector('span')) }));
      const bandHits = bands.filter((b) => hit(lr, b.r)).map((b) => ({ n: b.label, overText: hit(lr, b.lab) || hit(lr, b.fig) }));
      const past = document.querySelector('[data-money-past]');
      const cs = lbl && getComputedStyle(lbl);
      const cx = lr ? (lr.l + lr.r) / 2 : 0, cy = lr ? (lr.t + lr.b) / 2 : 0;
      const el = lbl && document.elementFromPoint(cx, cy);
      const wq = document.querySelector('[data-money-wq]');
      const bar = [...document.querySelectorAll('button')].find((b) => /Review vendor payments|Open your money/.test(b.textContent));
      const legrows = [...document.querySelectorAll('[data-leg-band]')].map((e) => R(e));
      const dline = R(document.querySelector('.neu-wq-line'));
      return { vw: innerWidth, vh: innerHeight, lbls, fig: R(hero.querySelector('.fig')), hero: R(hero), well: R(wq), lbl: lr, lblTxt: lbl && lbl.textContent, lblFs: cs && cs.fontSize, lblColor: cs && cs.color, lblBg: cs && cs.backgroundColor, lblHidden: !!(lbl && lbl.closest('[aria-hidden="true"]')), lblBelow: lbl && lbl.classList.contains('is-below'), lblHitIsLbl: el === lbl, hitCls: el && el.className && String(el.className), bandHits, pastOverlap: hit(lr, R(past)), line: dline, bar: R(bar), legrows, sw: document.documentElement.scrollWidth, bandN: bands.length, bands: bands.map((b) => ({ n: b.label, t: b.r.t, b: b.r.b })), body: hero.innerText.replace(/\s+/g, ' ') };
    });
    out.push({ k, w, th, ...m });
    fs.writeFileSync(D + 'geom.json', JSON.stringify(out.sort((a, b) => (a.k + a.w + a.th).localeCompare(b.k + b.w + b.th)), null, 1));
    // pixel clips (3x device scale on mobile project): the label, and the basis line
    if (m.lbl) await page.screenshot({ path: `${D}${tag}-label.png`, clip: { x: Math.max(0, m.lbl.l - 6), y: m.lbl.t - 6, width: m.lbl.w + 12, height: m.lbl.h + 12 } });
    const basis = m.lbls.find((x) => /Based on/.test(x.t));
    if (basis) await page.screenshot({ path: `${D}${tag}-basis.png`, clip: { x: basis.l, y: basis.t, width: basis.w, height: basis.h } });
    await page.screenshot({ path: `${D}${tag}-well.png`, clip: { x: 0, y: Math.max(0, m.well.t - 20), width: m.vw, height: Math.min(m.vh - Math.max(0, m.well.t - 20), m.well.h + 40) } });
  });
}
