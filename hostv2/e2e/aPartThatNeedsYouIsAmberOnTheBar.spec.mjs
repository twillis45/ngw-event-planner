// ─── A PART THAT NEEDS YOU IS AMBER ON THE PARTS BAR (batch 2 item 46) ─────────────────────────────────────────
// Next step's bar drew only done, now and open, so a part with something left before the day looked like any other open one. Inside the
// day-before window each such part's segment is amber (the needs token), from the same map Your plan's keys read; the current part keeps
// blue, and the bar says the amber in its name. The bar is drawn beside the sidebar: an iPad held upright at 1024 and sideways, a desktop.
// (An 820 iPad draws no bar: owner 12/26/2026, the quiet upright iPad.) Made-up plans only (@example.com).
import { test, expect, settled, dateIn } from './fixtures.mjs';
import { seedPlan, newPage } from './focusLandingKit.mjs';

const FED = { grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', game_day: 'No — cookout only', fire_type: 'Charcoal grill', shade_seating: 'Pop-up canopies + chairs', music: 'Curated playlist + good speaker' };
const PLAN = (days, extra = {}) => ({ id: 'e2e-amber', type: 'Cookout', name: 'Test Cookout', date: dateIn(days), startTime: '3:00 PM', startTimeSource: 'host', venue: 'Our place', venueKind: 'home', venueConfirmed: true,
  venueCity: 'Bethesda', venueState: 'MD', venueAddress: '12 Elm St, Bethesda, MD', indoorOutdoor: 'outdoor', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800, budget: [], vendors: [], guests: [], timeline: [],
  createdAt: '2026-11-20', hostName: 'Pat Example', foodChoices: FED, dietaryNoted: true, allergiesNoted: true, ...extra });

const open = async (browser, vp, plan, theme) => {
  const { ctx, page } = await newPage(browser, vp);
  await seedPlan(page, plan);
  await page.addInitScript((t) => localStorage.setItem('ngw-theme', t), theme);
  await page.goto('?elegant=1&neu=1&theme=' + theme);
  await settled(page);
  await expect(page.locator('[data-dn-prog]')).toBeVisible();
  return { ctx, page };
};
// The bar as drawn: each part's state and painted color, the two token colors, and how the segment box is named.
const bar = (page) => page.locator('[data-dn-prog]').evaluate((el) => {
  const paint = (v) => { const s = document.createElement('i'); s.style.background = 'var(' + v + ')'; el.appendChild(s); const c = getComputedStyle(s).backgroundColor; s.remove(); return c; };
  const box = el.querySelector('.neu-dn-segs');
  return { segs: [...box.querySelectorAll('[data-dn-seg]')].map((s) => ({ part: s.dataset.part, state: s.dataset.state, color: getComputedStyle(s).backgroundColor, h: s.getBoundingClientRect().height })),
    amber: paint('--neu-status-needs'), blue: paint('--neu-c-bar'), role: box.getAttribute('role'), name: box.getAttribute('aria-label'), hidden: box.getAttribute('aria-hidden') };
});

const VPS = [{ name: '1024x1366', w: 1024, h: 1366, touch: true }, { name: '1180x820', w: 1180, h: 820, touch: true }, { name: '1440x900', w: 1440, h: 900 }];
for (const theme of ['light', 'dark']) for (const vp of VPS)
  test(`a rain plan still owed is an amber segment, ${theme} ${vp.name}`, async ({ browser }) => {
    const { ctx, page } = await open(browser, vp, PLAN(2), theme);
    const m = await bar(page);
    const rain = m.segs.find((s) => s.part === 'rain');
    const now = m.segs.filter((s) => s.state === 'now');
    expect(rain, JSON.stringify(m.segs)).toMatchObject({ state: 'needs', color: m.amber });
    expect(now.map((s) => s.color), 'one current part, still blue').toEqual([m.blue]);
    expect(m.amber).not.toBe(m.blue);
    expect(rain.h, 'as tall as the current one').toBe(now[0].h);
    expect(m.role).toBe('img');
    expect(m.name).toMatch(/^Needs you: .*Rain plan/);
    expect(m.hidden).toBeNull();
    await page.screenshot({ path: `test-results/amber-bar/${theme}-${vp.name}.png`, animations: 'disabled' });
    // The same state Your plan's keys read: the rain key is lit there too.
    await page.getByRole('button', { name: 'Your plan', exact: true }).filter({ visible: true }).first().click();
    await expect(page.locator('[data-yp-section="rain"]')).toHaveAttribute('data-before-day', '');
    await ctx.close();
  });

// ONE SOURCE (owner 12/29/2026): a part's segment and its sidebar row show the same color, for every part and every state. The one
// exception is the current part, which the bar draws in the accent (every bar is the accent) while its row says "Needs you".
const PAIR_PLANS = [
  ['two days out, rain plan owed', PLAN(2)],
  ['two days out, all written', PLAN(2, { rainPlan: 'Move it indoors' })],
  ['weeks off, little answered', PLAN(30, { foodChoices: {}, dietaryNoted: false, totalBudget: 0, guestEstimate: 0, guestCountSource: '' })],
  ['weeks off, a guest list and a vendor', PLAN(30, { guestMode: 'list', guests: [{ id: 'g1', name: 'Guest One', rsvp: 'Pending', email: 'g1@example.com' }], vendors: [{ id: 'v1', name: 'Test Tents', category: 'Rentals', status: 'Hired', cost: 300 }] })],
];
const pairs = (page) => page.evaluate(() => {
  const paint = (v) => { const e = document.createElement('i'); e.style.background = 'var(' + v + ')'; document.querySelector('[data-dn-prog]').appendChild(e); const c = getComputedStyle(e).backgroundColor; e.remove(); return c; };
  const rowTone = (row) => (row.hasAttribute('data-before-day') || row.querySelector('.yp-st.is-now') ? 'needs' : row.querySelector('.yp-st.is-done') ? 'done' : row.querySelector('.yp-st.is-said') ? 'said' : 'open');
  return { color: { needs: paint('--neu-status-needs'), done: paint('--neu-status-done'), open: paint('--neu-c-seg-open'), said: paint('--neu-c-seg-open'), now: paint('--neu-c-bar') },
    parts: [...document.querySelectorAll('[data-dn-seg]')].map((s) => {
      const k = s.dataset.row || '';
      const row = document.querySelector(k.startsWith('part:') ? `.srail [data-yp-part="${k.slice(5)}"]` : `.srail [data-side-section="${k}"]`);
      return { part: s.dataset.part, key: k, bar: s.dataset.state, row: row ? rowTone(row) : 'no row', painted: getComputedStyle(s).backgroundColor };
    }) };
});
for (const theme of ['light', 'dark']) for (const vp of VPS) for (const [why, plan] of PAIR_PLANS)
  test(`each segment wears its sidebar row's color: ${why}, ${theme} ${vp.name}`, async ({ browser }) => {
    const { ctx, page } = await open(browser, vp, plan, theme);
    const m = await pairs(page);
    expect(m.parts.length).toBeGreaterThanOrEqual(5);
    for (const p of m.parts) {
      expect(p.row, p.part + ' has a sidebar row').not.toBe('no row');
      if (p.bar !== 'now') expect(p.bar, p.part + ' and its row ' + p.key).toBe(p.row);
      expect(p.painted, p.part + ' painted as ' + p.bar).toBe(m.color[p.bar]);
    }
    await ctx.close();
  });

for (const [why, plan] of [['the plan is written', PLAN(2, { rainPlan: 'Move it indoors' })], ['the day is weeks off', PLAN(30)]])
  test(`no amber on the rain part when ${why}`, async ({ browser }) => {
    const { ctx, page } = await open(browser, VPS[1], plan, 'dark');
    const m = await bar(page);
    expect(m.segs.filter((s) => s.part === 'rain' && s.state === 'needs')).toEqual([]);
    if (!m.segs.some((s) => s.state === 'needs')) { expect(m.role).toBeNull(); expect(m.hidden).toBe('true'); }
    await ctx.close();
  });
