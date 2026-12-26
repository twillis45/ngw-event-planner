// ─── ONE PROGRESS BAR ON NEXT STEP (owner 12/17/2026: "keep the bar above the card") ───
// On an iPad held upright (820) and a desktop (1440) the Next step screen drew the plan's parts twice when the hero card is one lit button
// ("Seat your guests.", a vendor clash): the bar above the card (.neu-dn-prog) and the strip inside it (.neu-strip, "Plan parts · 7 of 8").
// One bar now: the one above the card. The strip stays on the PHONE (390), where it is the only one, and wherever the bar is not drawn.
// Per seed at 390, 820 and 1440, dark and light, the parts figures are counted by what is visible on the page:
//   seat, clash   (a single lit button)  390: strip 1, bar 0.   820 and 1440: bar 1, strip 0.
//   ask, step     (an answer-style hero)  never had a strip; 820 and 1440: bar 1, strip 0.  390: neither.
//   past, day     (no Next step card)     none.
// UPRIGHT (820; owner 12/26/2026, "Approve the quiet iPad version"): neither is on the screen; the count is the side view's Plan parts line, once.
// The lit button is still there in every case (one bar went, not the card's key). Made-up plans only (@example.com).
import { test, expect, settled, openShellMenu } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';

const pad = (n) => String(n).padStart(2, '0');
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const TODAY = '2026-12-14';
const guests = (n, rsvp, extra = {}) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp, email: 'g' + i + '@example.com', ...extra }));
const vend = (id, category, status, extra = {}) => ({ id, name: 'Test ' + category, category, status, email: id + '@example.com', coiStatus: 'n/a', ...extra });
const quiet = (over = {}) => ({
  id: 'one-bar', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: addDays(TODAY, 60), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueConfirmed: true, guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  guests: guests(8, 'Yes', { table: 1 }), vendors: [], budget: [], timeline: [], totalBudget: 1200, dietaryNoted: true, allergiesNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast',
  foodChoices: { fire_type: 'Charcoal grill', grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' },
  ...over,
});
const CLASH = [vend('v1', 'Venue', 'Booked', { arrivalTime: '15:00' }), vend('v2', 'DJ', 'Booked', { arrivalTime: '13:00' })];
const ASKED = { id: 'one-bar-ask', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: addDays(TODAY, 4), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host',
  guests: Array.from({ length: 12 }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp: i < 7 ? 'Yes' : 'Pending', email: 'g' + i + '@example.com' })), vendors: [], budget: [], timeline: [] };
const STEPPED = { ...ASKED, id: 'one-bar-step', totalBudget: 700, dietaryNoted: true, allergiesNoted: true, foodChoices: { hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish', main_dish: 'Roast turkey', drinks: 'Friends bring a bottle' } };

// bar / strip: how many of each are visible. single: the lit button of the hero. none: the seed has no Next step card at all.
const SEEDS = [
  { k: 'seat', ev: quiet({ guests: guests(8, 'Yes') }), single: true },
  { k: 'clash', ev: quiet({ vendors: CLASH, date: addDays(TODAY, 10) }), single: true },
  { k: 'ask', ev: ASKED, single: false },
  { k: 'step', ev: STEPPED, single: false },
  { k: 'past', ev: quiet({ date: addDays(TODAY, -6) }), none: true },
  { k: 'day', ev: quiet({ date: TODAY }), none: true },
];
const VPS = [
  { n: '390', w: 390, h: 844, touch: true, mobile: true, phone: true },
  { n: '820', w: 820, h: 1180, touch: true, up: true },
  { n: '1440', w: 1440, h: 900, touch: false },
];

const read = (page) => page.evaluate(() => {
  const vis = (e) => { const r = e.getBoundingClientRect(); const cs = getComputedStyle(e); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.01 && !e.closest('[inert],[aria-hidden="true"]'); };
  const n = (sel) => [...document.querySelectorAll(sel)].filter(vis).length;
  return { bar: n('.neu-dn-prog'), strip: n('.neu-strip'), side: n('.srail-prog'), lit: n('.board[data-shell-view="next"] > .hero .cta:not([disabled]), [data-shell="pane"] > .shell-panebar .shell-cta .cta:not([disabled])'), ask: (document.querySelector('h2.ask') || {}).textContent || '' };
});

for (const theme of ['dark', 'light']) for (const vp of VPS) for (const c of SEEDS) test(`${c.k} ${vp.n} ${theme}: one parts bar`, async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await newPage(browser, vp);
  try {
    await page.clock.setFixedTime(new Date(TODAY + 'T10:00:00'));
    await page.addInitScript(([ev, th]) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', th);
    }, [c.ev, theme]);
    await page.goto('?elegant=1&neu=1&theme=' + theme + '&noanalytics=1'); await settled(page); await page.waitForTimeout(800);
    const r = await read(page);
    if (c.none) {
      expect(r.bar, 'no Next step card, so no bar above it').toBe(0);
      expect(r.strip, 'no Next step card, so no strip').toBe(0);
    } else if (vp.phone) {
      // the phone: the strip is the only one (the bar is a desktop and iPad part); an answer-style hero has never had a strip
      expect(r.bar, 'the bar is not drawn on the phone').toBe(0);
      expect(r.strip, c.single ? 'the phone keeps the strip' : 'an answer-style hero has no strip').toBe(c.single ? 1 : 0);
    } else if (vp.up) {
      expect(r.bar, 'upright, no bar of parts on the screen').toBe(0);
      expect(r.strip, 'and no strip in its place').toBe(0);
      expect(r.side, 'the count waits in the closed side view').toBe(0);
      await openShellMenu(page);
      expect((await read(page)).side, 'and is there once, when it opens').toBe(1);
    } else {
      expect(r.bar, 'the bar above the card is drawn').toBe(1);
      expect(r.strip, 'and the strip inside the card is not: one parts bar, not two').toBe(0);
    }
    if (!c.none) expect(r.lit, 'the lit key is still there (on the card; upright, in the bar)').toBeGreaterThan(0);
  } finally { await ctx.close(); }
});
