// ─── THE BUDGET NUMBERS AGREE (budget audit, 12/5/2026; owner-approved A–L) ──
//
// The live audit read every money figure a host meets and checked them against
// each other. On the mid plan the money sheet said "$90.50" room left over a bar
// keyed "$308 of $600 not yet spent or booked"; "spoken for $250" sat beside
// "$142 spent · $150 booked"; the part page's "$142 spent · $150 booked, not
// paid · of $600" did not add up to its own headline; "spent" printed $141.50
// on one screen and $142 on the next; and with no budget, Where you stand
// suggested $200 while the budget question lit $300.
//
// This reads the PRINTED figures, as a host would, and asserts the relations
// between them, not fixed dollar amounts (the default food source is moving to
// grocery, so expected totals shift; the arithmetic between them must not):
//   C1  Where you stand's suggested budget = the figure the question lights
//   C2  the headline = budget − expected
//   C3  the bar's left = the headline's left (or over)
//   C4  the bar's parts add up to expected
//   C5  the Expected costs rows add up to expected
//   C6  the part page names the expected cost its headline is measured on
//   C7  "spent" prints one value on every screen
//   C8  with no budget, the money sheet names what the plan is expected to cost
// Self-pinned: 390x844 and 1194x834, dark and light. Local plans; nothing sent.
import { test, expect, settled, quietDateIn, openSectionByName, openMoneySheet, closeKitLayer } from './fixtures.mjs';

const FC = { hosting_model: 'Potluck — host makes the main, friends each bring an assigned dish', main_dish: 'Roast turkey', drinks: 'Friends bring a bottle; host covers ice, water, and something alcohol-free' };
const base = (id, extra) => ({ id, name: 'Test Friendsgiving', type: 'Friendsgiving', date: quietDateIn(24), startTime: '4:00 PM',
  venue: "Vida's", venueKind: 'venue', guestMode: 'count', guestEstimate: 15, guestCountSource: 'host',
  budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20', dietaryNoted: true, allergiesNoted: true, foodChoices: FC, hostName: 'Pat Example', ...extra });
const PLANS = {
  // $600, a photographer booked at $250 with $100 paid, the turkey bought on a $41.50 receipt.
  mid: base('tbna-mid', { totalBudget: 600,
    vendors: [{ id: 'v1', name: 'Sam Example Photo', category: 'Photographer', status: 'Booked', cost: 250, depositPaid: true, depositAmt: 100 }],
    foodGot: { p_turkey: true }, foodLocked: { p_turkey: 41.5 }, foodReal: { p_turkey: true }, foodPaidFrom: { p_turkey: 'receipt' },
    foodReceipts: [{ id: 'rc-tbna', store: 'Butcher', at: '2026-12-05T13:28:04.876Z', total: 41.5, notForParty: 0, lineIds: ['p_turkey'] }] }),
  // $200 against a plan expected to cost more.
  over: base('tbna-over', { totalBudget: 200 }),
  // No budget yet, the menu set.
  fresh: base('tbna-fresh', {}),
};
const VIEWPORTS = [[390, 844], [1194, 834]];

const n = (s) => Number(String(s).replace(/[$,]/g, ''));
// Paid money keeps its cents and an estimate is whole dollars (owner ruling,
// 12/5/2026). Sums are compared to the cent; where whole-dollar estimates sit
// in a sum, each one printed may differ from its value by at most 50¢, so the
// sum is allowed exactly that much per estimate printed, and no more.
const c2 = (x) => Math.round(x * 100) / 100;
const within = (sum, total, estimates) => Math.abs(c2(sum - total)) <= 0.5 * estimates;
const grab = (s, re) => { const m = (s || '').match(re); return m ? n(m[1]) : null; };
const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const txt = async (loc) => ((await loc.count()) ? flat(await loc.first().innerText()) : '');
// A headline figure, signed: "Expected over by $68" is −68.
const signed = (s) => {
  const m = (s || '').match(/(Room left in your budget|Expected over by)[^$]*\$([\d,.]+)/);
  return m ? (/over/i.test(m[1]) ? -n(m[2]) : n(m[2])) : null;
};

const boot = async (page, plan, [w, h], theme, query = '') => {
  await page.setViewportSize({ width: w, height: h });
  await page.emulateMedia({ colorScheme: theme });
  await page.addInitScript(([e, t]) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-theme', t);
  }, [plan, theme]);
  await page.goto('?elegant=1' + query);
  await settled(page);
};

// The Budget tile in Where you stand (visible in the old shell).
const wysBudget = (page) => page.locator('.tile.tile-c').filter({ has: page.locator('.t-label', { hasText: /^Budget$/ }) }).first();

// What the money part page and its sheet print.
const readMoney = async (page) => {
  await openSectionByName(page, 'Your money');
  const kit = page.locator('[data-parts-kit="money"]');
  const part = {
    hero: await txt(kit.locator('[data-part-hero]')),
    lead: await txt(kit.locator('[data-part-lead]')),
    spentStep: await txt(kit.locator('[data-step="spent"]')),
    rows: (await kit.locator('[data-part-rows="costs"] [data-row]').allInnerTexts()).map(flat),
  };
  await openMoneySheet(page);
  const sh = page.locator('.sheet').last();
  const keyParts = [];
  const spans = sh.locator('.mbar-key > span:not(.mbar-cap)');
  for (let i = 0; i < await spans.count(); i++) keyParts.push(flat(await spans.nth(i).innerText()));
  const sheet = { text: flat(await sh.innerText()), keyParts, cap: await txt(sh.locator('.mbar-cap')) };
  return { part, sheet };
};

const sheetExpected = (t) => grab(t, /\$([\d,.]+) expected/);
const sheetSpent = (t) => grab(t, /\$([\d,.]+) paid/);

for (const [w, h] of VIEWPORTS) for (const theme of ['dark', 'light']) {
  for (const key of ['mid', 'over']) {
    test(`${w} ${theme} ${key}: every printed money figure agrees`, async ({ page }) => {
      const plan = PLANS[key];
      const B = plan.totalBudget;
      await boot(page, plan, [w, h], theme, '&shell=old');
      const wys = await txt(wysBudget(page));
      await boot(page, plan, [w, h], theme);
      const { part, sheet } = await readMoney(page);
      const E = sheetExpected(sheet.text);
      expect(E, 'premise: the sheet prints the expected cost').not.toBeNull();
      const head = signed(sheet.text);

      // C2 the headline is budget − expected.
      expect.soft(head, 'C2 the sheet headline').toBe(c2(B - E));
      expect.soft(signed(part.hero), 'C2 the part page headline').toBe(c2(B - E));

      // C3 the bar's left is the headline's.
      const capFig = grab(sheet.cap, /\$([\d,.]+)/);
      const capSigned = /over/i.test(sheet.cap) ? -capFig : capFig;
      if (head < 0) expect.soft(sheet.cap, 'C3 over: the bar says the budget is the line').toMatch(new RegExp('your budget \\$' + B.toLocaleString('en-US') + ' is the line'));
      else expect.soft(capSigned, `C3 the bar's left ("${sheet.cap}") = the headline's`).toBe(head);

      // C4 the bar's parts add up to expected.
      const part$ = (re) => c2(sheet.keyParts.filter((s) => re.test(s)).reduce((t, s) => t + (grab(s, /\$([\d,.]+)/) || 0), 0));
      const total = sheet.keyParts.find((s) => /expected/.test(s));
      if (total) {
        expect.soft(grab(total, /\$([\d,.]+)/), 'C4 the bar names the expected cost').toBe(E);
        expect.soft(part$(/ paid$|booked/), 'C4 paid + booked fit inside it').toBeLessThanOrEqual(E);
      } else {
        const sum = c2(part$(/^\$[\d,.]+ paid$/) + part$(/booked/) + part$(/estimated/));
        // The still-estimated part is printed whole, and so is the expected
        // total it sits in: at most two roundings of 50¢ between them.
        const ests = sheet.keyParts.some((s) => /estimated/.test(s)) ? 2 : 0;
        expect.soft(within(sum, E, ests), `C4 the bar's parts (${sheet.keyParts.join(' · ')}) add up to $${E}`).toBe(true);
      }

      // C5 the Expected costs rows add up to expected.
      const rowsSum = c2(part.rows.reduce((t, s) => t + (grab(s, /\$([\d,.]+)(?: est\.)?\s*$/) || 0), 0));
      // Each row marked est. is printed whole, and so is the total when any is.
      const estRows = part.rows.filter((r) => / est\.\s*$/.test(r)).length;
      if (part.rows.length) expect.soft(within(rowsSum, E, estRows ? estRows + 1 : 0), `C5 the rows (${rowsSum}) add up to $${E}`).toBe(true);

      // C6 the part page names the expected cost its headline is measured on.
      expect.soft(grab(part.lead, /\$([\d,.]+) expected/), `C6 the part page lead ("${part.lead}") names expected`).toBe(E);
      expect.soft(grab(part.lead, /your \$([\d,.]+) budget/), 'C6 … against the budget').toBe(B);

      // C7 "spent" prints one value on every screen.
      // The Where you stand tile must print the figure, under either word, or it drops out of the comparison unseen.
      const wysSpent = grab(wys, /\$([\d,.]+) (?:spent|paid)/);
      expect(wysSpent, `premise: Where you stand prints what is paid ("${wys}")`).not.toBeNull();
      expect.soft(wys, 'Where you stand uses the money line’s word').toMatch(/\$[\d,.]+ paid\b/);
      const spents = [['sheet', sheetSpent(sheet.text)], ['bar', grab(sheet.keyParts.join(' · '), /\$([\d,.]+) paid/)],
        ['part page', grab(part.spentStep, /\$([\d,.]+)/)], ['Where you stand', wysSpent]].filter(([, v]) => v != null);
      expect.soft(new Set(spents.map(([, v]) => v)).size, `C7 spent: ${spents.map(([k, v]) => k + ' $' + v).join(' · ')}`).toBeLessThanOrEqual(1);
      if (key === 'mid') expect(spents.length, 'premise: spent is printed').toBeGreaterThan(1);
      // Rounded once, to the cent: the bar keeps the cents the sheet prints.
      if (key === 'mid') expect.soft(sheet.keyParts.join(' · '), 'the bar keeps the receipt’s cents').toMatch(/\$[\d,]+\.\d\d paid/);
    });
  }

  test(`${w} ${theme} fresh: the suggested budget is the one the question lights, and the sheet names the cost`, async ({ page }) => {
    const plan = PLANS.fresh;
    await boot(page, plan, [w, h], theme, '&shell=old');
    const wys = await txt(wysBudget(page));
    const suggested = grab(wys, /^Budget \$([\d,.]+)/);
    expect(suggested, `premise: Where you stand suggests a budget ("${wys}")`).not.toBeNull();
    await boot(page, plan, [w, h], theme);
    await openSectionByName(page, 'Your money');
    const lit = n(await txt(page.locator('[data-parts-kit="money"] [data-budget-fig]')));
    // C1
    expect.soft(suggested, 'C1 Where you stand = the question').toBe(lit);
    // C8
    // Escape closes the part page a beat AFTER the key (it was caught still drawn, 12/25/2026), and openMoneySheet branches on whether the page is up:
    // closeKitLayer is the existing door that presses it and waits until the page is gone.
    await closeKitLayer(page);
    await openMoneySheet(page);
    const t = flat(await page.locator('.sheet').last().innerText());
    const E = grab(t, /\$([\d,.]+) expected in total/);
    expect(E, 'premise: the sheet prints the expected cost').toBeGreaterThan(0);
    expect.soft(t, 'C8 no promise of what it already shows').not.toMatch(/Once food and vendors have prices/);
    expect.soft(grab(t, /expected to cost about \$([\d,.]+)/), 'C8 it names the expected cost').toBe(E);
  });
}
