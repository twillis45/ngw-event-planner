// Independent re-score, dead ends r4 (rescore-misc2, 12/15/2026): my own seeds for F-R4-1 / F-R4-2 and the calm-over-late fix. Not a gate.
// Fixed clock 2026-12-14. Reads the hero (h2.ask), the parts strip and the "N late" text; screenshots at 1440x900 and 390x844, neu dark and light.
import fs from 'node:fs';
import path from 'node:path';
import { test, settled } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';

const OUT = path.resolve('review-artifacts/rescore-misc2');
const pad = (n) => String(n).padStart(2, '0');
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const TODAY = '2026-12-14';
const guests = (n, rsvp, extra = {}) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp, email: 'g' + i + '@example.com', ...extra }));
const quiet = (over = {}) => ({ id: 'rs2-hero', name: 'Pat’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: addDays(TODAY, 60), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueConfirmed: true, guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  guests: guests(8, 'Yes', { table: 1 }), vendors: [], budget: [], timeline: [], totalBudget: 1200, dietaryNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast',
  foodChoices: { fire_type: 'Charcoal grill', grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' }, ...over });
const vend = (id, category, status, extra = {}) => ({ id, name: 'Test ' + category, category, status, email: id + '@example.com', coiStatus: 'n/a', ...extra });
const CASES = [
  { k: 'conflict', lead: 20, ev: () => quiet({ vendors: [vend('v1', 'Venue', 'Booked', { name: 'Test Venue', arrivalTime: '15:00' }), vend('v2', 'DJ', 'Booked', { name: 'Test DJ', arrivalTime: '13:00' })] }) },
  { k: 'catering', lead: 20, ev: () => quiet({ catererCount: 30, vendors: [vend('v1', 'Catering', 'Booked', { name: 'Test Caterer' })] }) },
  { k: 'calm10', lead: 10, ev: () => quiet({ vendors: [vend('v1', 'Venue', 'Booked', { arrivalTime: '15:00' }), vend('v2', 'DJ', 'Booked', { arrivalTime: '15:00' })] }) },
  { k: 'calm20', lead: 20, ev: () => quiet({ vendors: [vend('v1', 'Venue', 'Booked', { arrivalTime: '15:00' }), vend('v2', 'DJ', 'Booked', { arrivalTime: '15:00' })] }) },
  { k: 'calm60', lead: 60, ev: () => quiet({ vendors: [vend('v1', 'Venue', 'Booked', { arrivalTime: '15:00' }), vend('v2', 'DJ', 'Booked', { arrivalTime: '15:00' })] }) },
];
const VPS = { D: [1440, 900, false], P: [390, 844, true] };
for (const c of CASES) for (const [vk, [w, h, mobile]] of Object.entries(VPS)) for (const theme of ['dark', 'light']) {
  test(`hero ${c.k} ${vk} ${theme}`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ctx, page } = await newPage(browser, { name: `${w}x${h}`, w, h, touch: mobile, mobile });
    const e = c.ev(); e.date = addDays(TODAY, c.lead);
    await page.clock.setFixedTime(new Date(TODAY + 'T10:00:00'));
    await page.addInitScript(([event, th]) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([event])); localStorage.setItem('ngw-hostv2-last-event', event.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th); }, [e, theme]);
    await page.goto('?elegant=1&neu=1&theme=' + theme + '&noanalytics=1'); await settled(page); await page.waitForTimeout(800);
    const r = await page.evaluate(() => { const T = (x) => (x ? x.innerText.replace(/\s+/g, ' ').trim() : ''); const ask = document.querySelector('h2.ask');
      const hero = (ask && (ask.closest('.escreen') || ask.closest('.hzone') || ask.closest('.hero'))) || document.querySelector('.hero'); const body = document.body.innerText.replace(/\s+/g, ' ');
      const btns = hero ? [...hero.querySelectorAll('button, a[href]')].filter((b) => b.getClientRects().length).map((b) => T(b) + ' ' + Math.round(b.getBoundingClientRect().width) + 'x' + Math.round(b.getBoundingClientRect().height)) : [];
      return { ask: T(ask), hero: T(hero).slice(0, 400), btns, strip: (body.match(/Plan parts[^.]{0,30}/) || [''])[0], late: (body.match(/\d+ late/) || [''])[0], quiet: /All quiet|Nothing needs you today|Nothing more until|Quiet until/.test(T(hero)) }; });
    fs.writeFileSync(path.join(OUT, 'data', `hero-${c.k}-${vk}-${theme}.json`), JSON.stringify(r, null, 1));
    if (theme === 'dark' || c.k === 'conflict') await page.screenshot({ path: path.join(OUT, 'shots', `hero-${c.k}-${vk}-${theme}.png`) });
    await ctx.close();
  });
}
