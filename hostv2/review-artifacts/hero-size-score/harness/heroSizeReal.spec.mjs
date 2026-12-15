// Real-render proof: the turkey label inside the built JS is replaced by each test label, so the app derives h2.ask and its tier itself.
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { readFileSync, appendFileSync } from 'node:fs';
const SEL = JSON.parse(readFileSync(process.env.HS_SEL, 'utf8')).filter((s) => /edge|shortest/.test(s.tag) || s.tag === 'longest').filter((s, i, a) => a.findIndex((t) => t.tag === s.tag) === i || /edge/.test(s.tag));
const OUT = process.env.HS_OUT; const BUILD = process.env.HS_BUILD || '?';
const START = 'Buy the turkey: about a pound', END = 'a bird and a breast instead';
const DONE = ['t_model', 't_money', 't_invite', 't_assign', 't_assign_main', 't_assign_light', 't_order', 't_order_prepared', 't_kitchen', 't_allergy_route', 't_diet_route'];
const ID = 'e2e-hero-size';
const EVENT = { id: ID, name: 'Vida’s Friendsgiving', type: 'Friendsgiving', createdAt: '2026-10-01', date: dateIn(3), startTime: '16:00', startTimeSource: 'host', venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', totalBudget: 700, dietaryNoted: true,
  guests: Array.from({ length: 12 }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp: i < 7 ? 'Yes' : 'Pending', email: 'g' + i + '@example.com' })), vendors: [], budget: [],
  foodChoices: { hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish', main_dish: 'Roast turkey', drinks: 'Friends bring a bottle; host covers ice, water, and something alcohol-free', serve_time: 'Evening, around 6 or 7', service_style: 'Buffet — fill a plate, sit where there is room', dietary_table: 'One or two needs — label dishes and plan a safe plate', diets_table: 'One or two friends — make sure each has a real dish', cost_split: 'The potluck is the split — no money changes hands' },
  timeline: DONE.map((t) => ({ id: `pbt-${ID}-${t}`, task: t, leadDays: -21, week: '3 weeks out', done: true, owner: '', category: 'planning', phase: 'planning' })) };
test.setTimeout(180_000);
for (const [w, h] of [[1440, 900], [390, 844]]) for (const s of SEL) {
  test(`real ${BUILD} ${w}x${h} ${s.tag}`, async ({ page }) => {
    await page.route(/\/assets\/.*\.js(\?.*)?$/, async (route) => {
      const res = await route.fetch(); let body = await res.text();
      const i = body.indexOf(START);
      if (i >= 0) { const j = body.indexOf(END, i) + END.length; const q = body[i - 1]; const esc = s.label.replace(/\\/g, '\\\\').split(q).join('\\' + q).replace(/\n/g, ' '); body = body.slice(0, i) + esc + body.slice(j); }
      await route.fulfill({ response: res, body });
    });
    await page.setViewportSize({ width: w, height: h });
    await page.addInitScript((e) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-theme', 'dark'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EVENT);
    await page.goto('?elegant=1&neu=1&theme=dark'); await settled(page); await page.waitForTimeout(1200);
    if (await page.locator('[data-neu-calm-go]').count()) await page.locator('[data-neu-calm-go]').click();
    await page.waitForTimeout(1000);
    const r = await page.evaluate(() => { const e = document.querySelector('h2.ask'); const cs = getComputedStyle(e), b = e.getBoundingClientRect(); return { text: e.textContent, fs: parseFloat(cs.fontSize), tier: e.getAttribute('data-ask-tier'), hh: b.height, lines: Math.round(b.height / parseFloat(cs.lineHeight)) }; });
    appendFileSync(OUT, JSON.stringify({ build: BUILD, w, h, tag: s.tag, n: s.n, realLen: r.text.length, sameText: r.text.replace(/\.$/, '') === s.label.replace(/\.$/, ''), ...r, text: r.text.slice(0, 40) }) + '\n');
  });
}
