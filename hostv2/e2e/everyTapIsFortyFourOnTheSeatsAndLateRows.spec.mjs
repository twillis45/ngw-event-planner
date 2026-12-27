// ─── 44 BY 44 ON THE SEATS PAGE AND THE LATE-ROW LINKS, ON DESKTOP TOO (hero re-score of 6322a30bf, item 3) ───
// everyTapIsFortyFourSquare is skipped on every project that is not touch (`test.skip(!TOUCH.test(project), 'the 44x44 floor is a touch rule (UX_03 rule 2)')`): the rule
// was written for fingers, and its probe (floorProbes.underFloor) walks outward with elementFromPoint, which also passes a control whose hit area is padded past its box.
// The re-score measured the BOXES at 1440 with a mouse: seated name tokens 34x34 (Tia, Jon, Ada ...) and the two late-row links ("See all 14 in your checklist",
// "Open your checklist") 32 tall. An iPad at 1180 is a desktop-width screen with fingers, so the floor is asserted at both widths, on the box itself.
// Fixed in the shared recipes (neu-seats.css .neu-s-slot and its ring, neu.css [data-overdue-all]), not per screen.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';

const pad = (n) => String(n).padStart(2, '0');
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const TODAY = '2026-12-14';
const guests = (n, rsvp, extra = {}) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp, email: 'g' + i + '@example.com', ...extra }));
const vend = (id, category, status, extra = {}) => ({ id, name: 'Test ' + category, category, status, email: id + '@example.com', coiStatus: 'n/a', ...extra });
const quiet = (over = {}) => ({
  id: 'tap-44-desk', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: addDays(TODAY, 60), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueConfirmed: true, guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  guests: guests(8, 'Yes', { table: 1 }), vendors: [], budget: [], timeline: [], totalBudget: 1200, dietaryNoted: true, allergiesNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast',
  foodChoices: { fire_type: 'Charcoal grill', grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' },
  ...over,
});
const NM = ['Tia', 'Jon', 'Ada', 'Dee', 'Ray', 'Bo', 'Sam', 'Kim', 'Marcus', 'Tasha', 'Lena', 'Neal'];
// the boards' own cast: 12 guests, 7 seated on 2 tables, 5 still need a seat; and a 12-seat table, where 44px seats must still not overlap
const SEATS = quiet({ tables: 2, guestEstimate: 12, guests: NM.map((n, i) => ({ id: 'g' + i, name: n, rsvp: 'Yes', email: 'g' + i + '@example.com', table: i < 4 ? 1 : i < 7 ? 2 : null })) });
const BIG = quiet({ tables: 1, guestEstimate: 12, guests: NM.map((n, i) => ({ id: 'g' + i, name: n, rsvp: 'Yes', email: 'g' + i + '@example.com', table: 1 })) });
const CLEAN = [vend('v1', 'Venue', 'Booked', { arrivalTime: '13:00' }), vend('v2', 'DJ', 'Booked', { arrivalTime: '15:00' })];
const VPS = [{ n: '1440x900', w: 1440, h: 900, touch: false }, { n: '1180x820', w: 1180, h: 820, touch: true }];

async function boot(browser, vp, ev, lead, seats) {
  const { ctx, page } = await newPage(browser, vp);
  const e = { ...ev, date: addDays(TODAY, lead) };
  await page.clock.setFixedTime(new Date(TODAY + 'T10:00:00'));
  await page.addInitScript((event) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([event])); localStorage.setItem('ngw-hostv2-last-event', event.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', 'dark');
  }, e);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1&theme=dark&noanalytics=1'); await settled(page); await page.waitForTimeout(1500);
  if (seats) { await openSectionByName(page, 'Who sits where'); await page.waitForTimeout(1000); }
  return { ctx, page };
}
// the boxes under 44 on either axis among the controls matching `sel` that are on screen
const small = (page, sel) => page.evaluate((s) => [...document.querySelectorAll(s)].map((e) => ({ e, r: e.getBoundingClientRect() })).filter((x) => x.r.width > 0 && x.r.height > 0 && !x.e.closest('[inert],[aria-hidden="true"]'))
  .map((x) => ({ name: (x.e.getAttribute('aria-label') || x.e.innerText || x.e.className).toString().replace(/\s+/g, ' ').slice(0, 30), w: Math.round(x.r.width * 10) / 10, h: Math.round(x.r.height * 10) / 10 })), sel);

for (const vp of VPS) {
  test(`seats page ${vp.n}: every seated name token and tray token is 44 by 44`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ctx, page } = await boot(browser, vp, SEATS, 60, true);
    try {
      const all = await small(page, '.neu-s-slot .neu-g-tok, .neu-s-toks .neu-g-tok, .neu-s-pick, .neu-s-pick .neu-g-disc');
      expect(all.length, 'premise: the page draws seated and tray tokens').toBeGreaterThan(4);
      expect(all.filter((x) => x.w < 44 || x.h < 44), 'tokens under 44: ' + JSON.stringify(all.filter((x) => x.w < 44 || x.h < 44).slice(0, 4))).toEqual([]);
    } finally { await ctx.close(); }
  });
  test(`seats page ${vp.n}: 44px seats around a 12-seat table do not overlap`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ctx, page } = await boot(browser, vp, BIG, 60, true);
    try {
      const gap = await page.evaluate(() => { const c = [...document.querySelectorAll('.neu-s-ring')].map((ring) => [...ring.querySelectorAll('.neu-s-slot')].map((e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })).sort((a, b) => b.length - a.length)[0] || [];
        let m = Infinity; for (let i = 0; i < c.length; i++) for (let j = i + 1; j < c.length; j++) m = Math.min(m, Math.hypot(c[i][0] - c[j][0], c[i][1] - c[j][1])); return { n: c.length, m }; });
      expect(gap.n, 'premise: a table with 12 seats').toBeGreaterThanOrEqual(12);
      expect(gap.m, 'the nearest two seat centers are at least 44px apart').toBeGreaterThanOrEqual(43.5);
    } finally { await ctx.close(); }
  });
  for (const [k, lead] of [['late-10', 10], ['late-20', 20]]) test(`${k} ${vp.n}: the late-row links are 44 tall`, async ({ browser }) => {
    test.setTimeout(120_000);
    const { ctx, page } = await boot(browser, vp, quiet({ vendors: CLEAN }), lead, false);
    try {
      const links = await small(page, '[data-overdue-all], [data-overdue-step]');
      // These late rows are vendor promises, which only the Calendar holds, so the link names it (owner, 12/26/2026).
      expect(links.some((l) => /your calendar/i.test(l.name)), 'premise: the late list and its link to the calendar are on the screen: ' + JSON.stringify(links.slice(0, 3))).toBe(true);
      expect(links.filter((x) => x.w < 44 || x.h < 44), 'links under 44').toEqual([]);
    } finally { await ctx.close(); }
  });
}
