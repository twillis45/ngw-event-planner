// ─── NO SIDEWAYS SCROLL, 1440 AND 1180 (hero re-score of 6322a30bf, item 2; "not new": the first score had it too) ───
// `.app` is overflow-x: clip, so the page never scrolled, but its content was 4px wider than its box (scrollWidth - clientWidth = 4) on the calm entry, the calm
// top, the seat ask and the Seats page. The element: `.neu-rail-txt` of the focused rail key. `.neu-rail-b.is-focus .neu-rail-txt` nudges the text 4px right
// (a transform does not take space), and the span fills the key to the app's right edge, so its last 4px sat outside. Fixed in the one rule (neu-money.css),
// not per screen. This spec reads scrollWidth - clientWidth of `.app`, the document and the body on those four screens, and names the element if it is not 0.
import { test, expect, settled } from './fixtures.mjs';
import { newPage } from './focusLandingKit.mjs';

const pad = (n) => String(n).padStart(2, '0');
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
const TODAY = '2026-12-14';
const guests = (n, rsvp, extra = {}) => Array.from({ length: n }, (_, i) => ({ id: 'g' + i, name: 'Guest Number' + i, rsvp, email: 'g' + i + '@example.com', ...extra }));
const quiet = (over = {}) => ({
  id: 'no-side', name: 'Todd’s Winter Cookout', type: 'Cookout', createdAt: '2026-10-01', date: addDays(TODAY, 60), startTime: '15:00', startTimeSource: 'host',
  venue: 'Elm Court Hall', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueConfirmed: true, guestMode: 'list', guestEstimate: 8, guestCountSource: 'host',
  guests: guests(8, 'Yes', { table: 1 }), vendors: [], budget: [], timeline: [], totalBudget: 1200, dietaryNoted: true, allergiesNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast',
  foodChoices: { fire_type: 'Charcoal grill', grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' },
  ...over,
});
const CASES = [
  { k: 'calm entry', ev: quiet(), seen: false, nav: false },
  { k: 'calm top', ev: quiet(), seen: true, nav: false },
  { k: 'seat ask', ev: quiet({ guests: guests(8, 'Yes') }), seen: true, nav: false },
  { k: 'seats page', ev: quiet({ guests: guests(8, 'Yes') }), seen: true, nav: true },
];
const VPS = [{ n: '1440x900', w: 1440, h: 900, touch: false }, { n: '1180x820', w: 1180, h: 820, touch: true }];

// In the page: how far past its box the content runs, and which element goes furthest past the app's right edge.
const sideways = (page) => page.evaluate(() => {
  const app = document.querySelector('.app'); const el = document.documentElement;
  const ar = app.getBoundingClientRect();
  const past = [...app.querySelectorAll('*')].map((e) => ({ e, r: e.getBoundingClientRect().right })).filter((x) => x.r > ar.left + app.clientWidth + 0.01)
    .sort((a, b) => b.r - a.r).slice(0, 3).map((x) => x.e.tagName + '.' + String(x.e.className).slice(0, 40) + ' right=' + x.r.toFixed(1));
  return { app: app.scrollWidth - app.clientWidth, doc: el.scrollWidth - el.clientWidth, body: document.body.scrollWidth - document.body.clientWidth, past };
});

async function boot(browser, vp, c) {
  const { ctx, page } = await newPage(browser, vp);
  const e = { ...c.ev, date: addDays(TODAY, 60) };
  await page.clock.setFixedTime(new Date(TODAY + 'T10:00:00'));
  await page.addInitScript(([ev, seen]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); if (seen) sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', 'dark');
  }, [e, c.seen]);
  await page.goto('?elegant=1&neu=1&theme=dark&noanalytics=1'); await settled(page); await page.waitForTimeout(800);
  if (c.nav) {   // the hero's key reads "Seat 8 more" (979394635, the key names the work): it is the host's way to the Seats page
    await page.getByRole('button', { name: /^Seat \d+ more$/ }).first().click();
    await expect(page.getByText('Who sits where', { exact: true }).first()).toBeVisible();
    await page.waitForTimeout(900);
  }
  return { ctx, page };
}

for (const vp of VPS) for (const c of CASES) test(`${c.k} ${vp.n}: the content is as wide as its box`, async ({ browser }) => {
  test.setTimeout(120_000);
  const { ctx, page } = await boot(browser, vp, c);
  try {
    const s = await sideways(page);
    expect(s.app, `.app content runs ${s.app}px past its box; furthest elements: ${s.past.join(' | ')}`).toBe(0);
    expect(s.doc, 'the document scrolls sideways').toBe(0);
    expect(s.body, 'the body scrolls sideways').toBe(0);
  } finally { await ctx.close(); }
});

// The detector flags a 4px overhang (red-proof, any branch): a block 4px wider than the app is injected and must be reported.
test('the detector flags a 4px overhang', async ({ browser }) => {
  const { ctx, page } = await boot(browser, VPS[0], CASES[1]);
  try {
    await page.evaluate(() => { const d = document.createElement('div'); d.id = 'overhang'; d.style.cssText = 'height:4px;margin-right:-4px'; document.querySelector('.app').appendChild(d); });
    const s = await sideways(page);
    expect(s.app, 'a 4px margin past the app box is reported').toBeGreaterThanOrEqual(4);
  } finally { await ctx.close(); }
});
