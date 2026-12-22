// ─── THE CALM HERO COUNTS WHAT IS LATE (audit R3 F-R3-3; owner 12/15/2026: "the hero has to be honest with the rest of screen") ───
// The hero said "Quiet until Dec 17. All quiet" while the Calendar read "14 late" and the aside "Nothing else is waiting."
// The calm gate counted late rows by its own rule (taskWindowClosed over event.timeline); the tile, the rail and the Calendar read calendarLate.
// One list now (neuMode.lateItems). The expected N is read from the page's own Calendar tile, never typed here; the premise (N > 0) is asserted,
// so this cannot pass by the seed going quiet (the audit's own test, everyAskHasADoor "[def 6] calm hero", skips when the hero is not calm).
// Owner ruling 12/15 ("N late" wording; drop "Everything else can wait." whenever any late row exists) is asserted at the same time.
import { test, expect, settled } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';

const pad = (n) => String(n).padStart(2, '0');
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const TODAY = '2026-12-14';
const guests = (n, rsvp, extra = {}) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp, email: 'g' + i + '@example.com', ...extra }));
const vend = (id, category, status, extra = {}) => ({ id, name: 'Test ' + category, category, status, email: id + '@example.com', coiStatus: 'n/a', ...extra });
// the audit's seed: a cookout with every ordinary question answered, a booked venue and DJ created by a plan made in October
const EV = {
  id: 'calm-late', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: addDays(TODAY, 10), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueConfirmed: true, guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  guests: guests(8, 'Yes', { table: 1 }), vendors: [vend('v1', 'Venue', 'Booked', { arrivalTime: '15:00' }), vend('v2', 'DJ', 'Booked', { arrivalTime: '13:00' })], budget: [], timeline: [],
  totalBudget: 1200, dietaryNoted: true, allergiesNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast',
  foodChoices: { fire_type: 'Charcoal grill', grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' },
};
const VPS = [{ k: '1440x900', w: 1440, h: 900, touch: false }, { k: '390x844', w: 390, h: 844, touch: true, mobile: true }];

for (const vp of VPS) test(`the hero is not calm over late rows, and says how many, at ${vp.k}`, async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await newPage(browser, vp);
  try {
    await page.clock.setFixedTime(new Date(TODAY + 'T10:00:00'));
    await page.addInitScript((e) => {
      if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', 'dark');
    }, EV);
    await page.goto('?elegant=1&neu=1&theme=dark&noanalytics=1');
    await settled(page); await page.waitForTimeout(900);
    const t = await page.evaluate(() => {
      const T = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : '');
      const board = document.querySelector('section.board');
      // every "N late" the screen states outside the hero (the Calendar tile, the rail), and the hero's own words
      const hero = document.querySelector('[data-neu-cm]') || document.querySelector('.hero') || document.querySelector('h2.ask');
      return { board: T(board), body: T(document.body), hero: T(hero), calmTop: !!document.querySelector('[data-neu-cm]'), empty: T(document.querySelector('[data-overdue-here]')) };
    });
    const tiles = [...t.body.matchAll(/(\d+) late/g)].map((m) => +m[1]);
    expect(tiles.length, 'premise: the screen states "N late" somewhere (the Calendar tile or the rail); body: ' + t.body.slice(0, 400)).toBeGreaterThan(0);
    const N = Math.max(...tiles);
    expect(N, 'premise: the seed leaves rows late').toBeGreaterThan(0);
    expect(t.calmTop, 'the calm top ("Quiet until ...") is not drawn over ' + N + ' late').toBe(false);
    expect(t.body, 'no "All quiet" / "Quiet until" over late rows').not.toMatch(/All quiet|Quiet until|Nothing more until/);
    expect(t.body, 'owner 12/15: "Everything else can wait." is dropped whenever a late row exists').not.toMatch(/Everything else can wait/);
    // the hero says the count in the app's one word, and it is the count the Calendar says
    const say = /(\d+) late/.exec(t.empty || t.hero);
    expect(say, `the hero leads with the late rows ("N late"); hero: "${t.hero.slice(0, 160)}" late block: "${t.empty.slice(0, 120)}"`).not.toBeNull();
    expect(+say[1], 'the hero count equals the Calendar count').toBe(N);
  } finally { await ctx.close(); }
});
