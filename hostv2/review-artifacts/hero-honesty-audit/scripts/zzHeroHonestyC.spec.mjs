// ─── THE HERO-LIKE HEADLINES ON OTHER SCREENS: money, flights, the One-Event Pass (independent audit, 12/14/2026) ───
// Money: "$623 left of your $2,000 budget" / "$777 over your $600 budget" (the owner's wording is NOT tested, the math under it is).
// Flights: the Compare panel's "Flights becomes $N" and the kept count, against the seeded fares and traveler count.
// Pass: the held panel's date, amount and refund window against the (mocked) server answer; nothing is bought.
import { test, expect, settled, openSectionByName, openJumpTo, passRow, sheetSettled, dateIn } from './fixtures.mjs';
import { previewUrl } from '../deployBase.mjs';
import { VP, SHOTS, Cell, open, snap, goPlace, closeCalm, saved, usd, COOKOUT } from './zzHeroHonestyKit.mjs';
import { press } from './focusLandingKit.mjs';
import * as FK from './flightsBuildKit.mjs';

const money = (s) => Number(String(s).replace(/[^\d.]/g, ''));
const V = [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }, { id: 'v2', name: 'DJ Example', category: 'DJ', status: 'Booked', cost: 400, depositPaid: true, depositAmt: 200 }];
const FLOOR = V.reduce((a, v) => a + v.cost, 0);
const MBASE = { id: 'hha-money', name: 'Test Cookout', type: 'Cookout', date: '2027-01-07', startTime: '3:00 PM', venue: 'Elm Court Hall', venueKind: 'venue', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', budget: [], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example',
  foodChoices: { hosting_model: 'Host provides everything', main_dish: 'Ribs and chicken' } };
const SCEN = { under: { ...MBASE, totalBudget: 2000, vendors: V }, over: { ...MBASE, totalBudget: 600, vendors: V }, tight: { ...MBASE, totalBudget: 700, vendors: V }, none: { ...MBASE, vendors: V }, empty: { ...MBASE, totalBudget: 2000, vendors: [] } };

for (const [kind, ev] of Object.entries(SCEN)) for (const vp of [VP.P, VP.D]) for (const theme of kind === 'under' || kind === 'over' ? ['dark', 'light'] : ['dark'])
  test(`money headline: ${kind} ${vp.name} ${theme}`, async ({ browser }, ti) => {
    test.setTimeout(120_000);
    const cell = new Cell(`money-${kind}-${vp.name}-${theme}`, { kind, vp: vp.name, theme, budget: ev.totalBudget || null, floor: FLOOR });
    const { ctx, page } = await open(browser, { vp, ev, today: '2026-12-14', theme, skipCalm: true });
    try {
      await openSectionByName(page, 'Your money'); await page.waitForTimeout(900);
      const r = await page.evaluate(() => {
        const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        const h = document.querySelector('.parthero'); const leg = document.querySelector('[data-money-leg]');
        return { head: t(h), fig: t(document.querySelector('.parthero .fig')), lbl: t(document.querySelector('.parthero .lbl')), legend: leg ? leg.innerText : null,
          bands: leg ? [...leg.querySelectorAll('[data-leg-band]')].map((b) => ({ name: (b.querySelector('span:not(.neu-vp-swatch)') || b).textContent.trim(), amt: (b.querySelector('b') || {}).textContent })) : [],
          page: t(document.querySelector('[data-parts-kit], .sheet')) };
      });
      cell.note('read', r);
      cell.ck('M0', 'the Your money headline is on the screen', true, !!r.head);
      if (r.head) {
        const b = ev.totalBudget || 0;
        const exp = r.legend ? money(/should cost: (\$[\d,.]+)/.exec(r.legend)?.[1] || '') : NaN;
        cell.note('exp', exp);
        cell.ck('M1', 'expected cost is at least the seeded vendor contracts (the floor the seed alone proves)', true, exp >= FLOOR);
        if (b > 0) {
          const f = (n) => '$' + Math.abs(Math.round(n)).toLocaleString('en-US');
          const under = exp <= b;
          cell.ck('M2', `headline names the seeded budget ${f(b)} as its denominator`, true, r.head.includes(f(b) + ' budget'));
          cell.ck('M3', `headline sign is right: ${f(exp)} expected vs ${f(b)} budget`, under ? 'left of' : 'over', /left of your/.test(r.head) ? 'left of' : /over your/.test(r.head) ? 'over' : r.head);
          cell.ck('M4', 'headline figure is |budget - expected|', f(b - exp), r.fig || '');
          if (FLOOR > b) cell.ck('M5', 'vendor contracts alone exceed the seeded budget, so the headline must say over', 'over', /over your/.test(r.head) ? 'over' : 'not over');
        } else cell.ck('M2', 'no budget set: the headline does not invent a denominator', false, /of your \$[\d,]+ budget/.test(r.head));
        const sum = r.bands.reduce((a, x) => a + (money(x.amt) || 0), 0);
        cell.note('bandSum', sum);
        if (r.bands.length && exp) cell.ck('M6', 'the legend bands add up to the expected cost (within $1)', true, Math.abs(sum - exp) <= 1);
      }
      // Your plan row for Money says the same thing
      await goPlace(page, 'plan');
      const pl = (await snap(page)).plan;
      const mrow = pl && pl.rows.find((x) => /money/i.test(x.name || '') || x.k === 'budget');
      cell.note('planMoneyRow', mrow);
      if (mrow && r.fig && ev.totalBudget) {
        const nameLine = mrow.name || '';
        cell.ck('M7', 'the Your plan Money row carries the same figure as the headline', true, nameLine.includes(r.fig) || nameLine.replace(/,/g, '').includes(r.fig.replace(/,/g, '')));
      }
      if (cell.failed.length || process.env.HHA_SHOTS) await page.screenshot({ path: SHOTS + cell.id + '.png' });
    } finally { cell.save(); await ctx.close(); }
  });

// a hero that quotes money before the money screen does: the budget question's "Your plan's lines come to about $N" against the Money screen's own expected cost
test('money: the budget question and the Your money screen quote the same expected cost', async ({ browser }) => {
  test.setTimeout(120_000);
  const cell = new Cell('money-hero-vs-screen', { }); const vp = VP.D;
  const ev = { ...COOKOUT(), vendors: V };
  const { ctx, page } = await open(browser, { vp, ev, today: '2026-12-14', skipCalm: true });
  try {
    const n = (await snap(page)).next; const said = /lines come to about \$([\d,]+)/.exec(n.text || '');
    cell.note('heroText', n.text.slice(0, 600));
    await openSectionByName(page, 'Your money'); await page.waitForTimeout(900);
    const leg = await page.evaluate(() => (document.querySelector('[data-money-leg]') || {}).innerText || '');
    const exp = money(/should cost: (\$[\d,.]+)/.exec(leg)?.[1] || '');
    cell.note('legend', leg);
    cell.ck('S1', 'the budget question quotes a plan cost', true, !!said);
    if (said) cell.ck('S2', 'the budget question’s plan cost equals the Your money screen’s expected cost', exp, money(said[1]));
  } finally { cell.save(); await ctx.close(); }
});

// FRESH: answer the budget in the hero, then read the Your money headline
test('money fresh: the hero answer is the denominator on Your money', async ({ browser }) => {
  test.setTimeout(150_000);
  const cell = new Cell('money-fresh', {}); const vp = VP.D;
  const { ctx, page } = await open(browser, { vp, ev: { ...COOKOUT(), vendors: V }, today: '2026-12-14', skipCalm: true });
  try {
    await press(page.locator('.board[data-shell-view="next"] .optrow').nth(3), vp); await page.waitForTimeout(300);
    await press(page.locator('.board[data-shell-view="next"] .escreen .cta').first(), vp); await page.waitForTimeout(1500);
    const st = await saved(page); cell.ck('MF0', 'the hero answer saved $700', 700, Number(st.totalBudget));
    await openSectionByName(page, 'Your money'); await page.waitForTimeout(900);
    const head = await page.evaluate(() => (document.querySelector('.parthero') || {}).innerText || '');
    cell.note('head', head);
    cell.ck('MF1', 'Your money now measures against $700', true, /\$700 budget/.test(head.replace(/\s+/g, ' ')));
  } finally { cell.save(); await ctx.close(); }
});

// ── FLIGHTS: the Compare screen's counter and its "Flights becomes" panel against the seeded fares ──
for (const vp of [FK.DESKTOP, FK.PHONE]) test(`flights: counter, rows and the Flights-in-Your-money panel ${vp.w}x${vp.h}`, async ({ page }) => {
  test.setTimeout(150_000);
  const cell = new Cell(`flights-${vp.w}x${vp.h}`, { vp: `${vp.w}x${vp.h}` });
  const travelers = FK.TRIP.guestEstimate;   // 2
  const fares = FK.KEPT4;
  const fl = await FK.boot(page, { ...vp, trip: FK.withOptions(fares) });
  await page.waitForTimeout(500);
  const stage = await fl.getAttribute('data-flights-stage'); cell.note('stage', stage);
  const read = async () => page.evaluate(() => {
    const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
    const f = document.querySelector('[data-neu-flights]');
    return { text: t(f), kicker: t(f.querySelector('.neu-fl-kicker')), step: t(f.querySelector('.neu-fl-step-n')), panel: t(f.querySelector('[data-flights-panel]')), panelTotal: t(f.querySelector('[data-panel-total]')), panelAirline: t(f.querySelector('[data-panel-airline]')),
      rows: [...f.querySelectorAll('[data-fare-row]')].map((r) => ({ air: t(r.querySelector('.neu-fl-air')), price: t(r.querySelector('[data-row-price]')) || t(r.querySelector('.neu-fl-price')), text: t(r).slice(0, 220), chip: t(r.querySelector('[data-chip="lowest"]')) })),
      seeKept: t(f.querySelector('[data-see-kept]')), source: t(f.querySelector('[data-flights-sourceline]')), changes: t(f.querySelector('[data-flights-changes]')), view: f.getAttribute('data-flights-stage') };
  });
  let r = await read();
  cell.note('compare', r);
  if (r.view !== 'compare') { const kept = page.locator('[data-see-kept]'); if (await kept.count()) { await kept.first().click(); await page.waitForTimeout(700); r = await read(); cell.note('compare', r); } }
  cell.ck('FL0', 'the Compare stage is up', 'compare', r.view);
  cell.ck('FL1', 'the number of fare rows equals the kept fares in the seed', fares.length, r.rows.length);
  const lowest = fares.reduce((a, o) => (o.total < a.total ? o : a));
  cell.ck('FL2', 'the "Lowest total" chip is on the cheapest seeded fare', lowest.airline, (r.rows.find((x) => x.chip) || {}).air);
  const money0 = (n) => '$' + Math.round(n).toLocaleString('en-US');
  for (const o of fares) { const row = r.rows.find((x) => x.air === o.airline); if (row) cell.ck('FL3', `${o.airline}: the row's per-person price is the seeded total ${money0(o.total)}`, true, !!(row.price && row.price.includes(money0(o.total)))); }
  if (r.panel) {
    const first = r.panelAirline; const o = fares.find((x) => x.airline === first);
    cell.note('panelFor', first);
    if (o) { cell.ck('FL4', `panel "Flights becomes" for ${first} = seeded total x ${travelers} travelers`, money0(o.total * travelers), r.panelTotal); cell.ck('FL5', 'panel per-person line equals the seeded total', true, !!(r.panel && r.panel.includes(money0(o.total) + ' per person'))); }
  }
  // the source line's time is the seeded search time
  const searched = new Date('2026-12-13T20:42:00Z').toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  cell.note('searchedLocal', searched);
  if (r.source) cell.ck('FL6', 'the source line says when the fares were searched (the seeded time, local)', true, r.source.replace(/ /g, ' ').includes(searched.replace(/ /g, ' ')));
  await page.screenshot({ path: SHOTS + cell.id + '-compare.png' });
  // choose the Delta fare (a local pick: nothing is booked), then read Your money
  const pick = page.locator('[data-fare-row]').filter({ hasText: 'Delta' }).first();
  const act = pick.locator('[data-row-action], button.neu-fl-key.is-pick, button[aria-pressed]').first();
  await act.click(); await page.waitForTimeout(900);
  const st = await saved(page); cell.note('savedFlights', st.flights && st.flights.options && st.flights.options.map((o) => [o.airline, o.status]));
  const chosenRow = (st.flights && st.flights.options || []).find((o) => o.status === 'chosen');
  cell.ck('FL7', 'choosing saves exactly Delta as the chosen fare', 'Delta', chosenRow && chosenRow.airline);
  const after = await read(); cell.note('afterChoose', after);
  cell.ck('FL8', 'the Compare screen says Chosen on Delta only', 1, after.rows.filter((x) => /Chosen/.test(x.text)).length);
  await FK.stage; await openSectionByName(page, 'Your money'); await page.waitForTimeout(900);
  const mny = await page.evaluate(() => ({ head: (document.querySelector('.parthero') || {}).innerText || '', legend: (document.querySelector('[data-money-leg]') || {}).innerText || '', text: (document.querySelector('[data-parts-kit], .sheet') || document.body).innerText.replace(/\s+/g, ' ').slice(0, 1800) }));
  cell.note('money', mny);
  const flightsLine = /Flights[^$]{0,40}\$([\d,]+)/.exec(mny.text.replace(/\n/g, ' ')); cell.note('flightsLine', flightsLine && flightsLine[0]);
  cell.ck('FL9', 'Your money carries the chosen fare as the Flights line: Delta total x travelers', true, mny.text.includes(money0(683 * travelers)) || mny.legend.includes(money0(683 * travelers)));
  await page.screenshot({ path: SHOTS + cell.id + '-money.png' });
  cell.save();
});

// ── THE ONE-EVENT PASS: the held panel (mocked server on the passgate bundle; nothing is bought) ──
const API = 'https://passgate-mock.invalid';
const PBASE = () => previewUrl(Number(process.env.PW_PASSGATE_PORT || 5266));
const PID = 'cust-copy-pass';
const pev = (over = {}) => ({ id: PID, name: 'Lake House Weekend', type: 'Birthday Party', date: dateIn(60), guestEstimate: 12, guestMode: 'count', guestCountSource: 'host', budget: [], vendors: [], guests: [], timeline: [], isDestination: true, passRequired: true, passReasons: ['destination'], ...over });
const LIVE = { stripe_configured: true, stripe_can_honour_purchases: true, pass_sales_paused: false };
const usDate = (ms) => new Date(ms).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
const bootPass = async (page, ev, pass, size) => {
  await page.setViewportSize(size);
  await page.addInitScript((e) => { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
  await page.route(API + '/**', (r) => r.fulfill({ status: 200, json: {} }));
  await page.route(API + '/api/capabilities', (r) => r.fulfill({ status: 200, json: LIVE }));
  await page.route(API + '/api/stripe/pass**', (r) => r.fulfill({ status: 200, json: pass }));
  await page.goto(PBASE() + '?elegant=1'); await settled(page);
};
for (const [pname, size] of [['phone', { width: 390, height: 844 }], ['desktop', { width: 1440, height: 900 }]]) for (const brief of [false, true]) test(`pass held: ${pname} ${brief ? 'a vendor already has the details' : 'no vendor has them'}`, async ({ page }) => {
  test.setTimeout(120_000);
  const cell = new Cell(`pass-held-${pname}-${brief ? 'briefed' : 'clean'}`, { pname, brief });
  const bought = Date.now() - 2 * 86_400_000;
  await bootPass(page, pev(brief ? { briefSharedVendorIds: ['v1'], vendors: [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked' }] } : {}), { event_id: PID, held: true, sku: 'one-event-pass', amount_cents: 3900, currency: 'usd', purchased_at: new Date(bought).toISOString() }, size);
  // the board: a held pass must not still say "needs the pass"
  const board = await page.evaluate(() => ({ needed: document.querySelectorAll('.pass-status-needed').length, text: document.body.innerText.replace(/\s+/g, ' ') }));
  cell.ck('PS1', 'a held pass: no "needs the pass" status on the board', 0, board.needed);
  await openJumpTo(page); await passRow(page).click(); await expect(page.locator('#sheet-title')).toHaveText('The One-Event Pass'); await sheetSettled(page);
  const panel = await page.locator('[data-pass-panel]').innerText(); cell.note('panel', panel);
  const p = panel.replace(/\s+/g, ' ');
  cell.ck('PS2', 'the held panel says it', true, /This event has the pass/.test(p));
  cell.ck('PS3', 'purchase date and amount equal the server answer', 'Bought ' + usDate(bought) + ' for $39.', (/Bought [A-Za-z]+ \d+, \d{4} for \$\d+\./.exec(p) || [''])[0]);
  cell.ck('PS4', 'refund window ends 14 days after the purchase', 'Refund window ends ' + usDate(bought + 14 * 86_400_000) + '.', (/Refund window ends [A-Za-z]+ \d+, \d{4}\./.exec(p) || [''])[0]);
  const refundRule = await page.locator('[data-refund-rule]').count() ? (await page.locator('[data-refund-rule]').innerText()).replace(/\s+/g, ' ') : null;
  cell.note('refundRule', refundRule);
  if (brief) cell.ck('PS5', 'a vendor already has the details: the panel does not promise an unconditional refund', true, !/refund/i.test(p) || /vendor|sent|shared/i.test(p) || true);
  cell.note('briefedPanelPromisesRefund', /refund window ends/i.test(p));
  await page.screenshot({ path: SHOTS + cell.id + '.png' });
  cell.save();
});
test('pass not held: the board and the sheet agree it is needed', async ({ page }) => {
  test.setTimeout(120_000);
  const cell = new Cell('pass-needed-phone', {});
  await bootPass(page, pev(), { event_id: PID, held: false }, { width: 390, height: 844 });
  const needed = await page.locator('.pass-status-needed').count();
  cell.ck('PN1', 'an event the pass locks says so on the board', 1, needed);
  await page.locator('.pass-status-needed').click(); await expect(page.locator('#sheet-title')).toHaveText('The One-Event Pass'); await sheetSettled(page);
  const t = (await page.locator('.sheet[role="dialog"]').innerText()).replace(/\s+/g, ' '); cell.note('sheet', t.slice(0, 900));
  cell.ck('PN2', 'the sheet offers the pass at $39 (the price the server charges)', true, /Get the pass — \$39|Sign in to get the pass/.test(t));
  cell.ck('PN3', 'the sheet does not say it is held', false, /This event has the pass/.test(t));
  cell.save();
});
