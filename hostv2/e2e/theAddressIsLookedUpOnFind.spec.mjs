// ─── THE ADDRESS IS LOOKED UP WHEN SHE ASKS (12/25/2026) ─────────────────────
// Nominatim's usage policy forbids search-as-you-type on the public service. No request leaves on a keystroke: the Find key
// (or Enter, when nothing is picked) asks once, and the US-then-worldwide pair keeps one request a second. The lookup is
// mocked on every request.
import { test, expect, openSectionByName, openPartMore } from './fixtures.mjs';
import { VP, open, COOKOUT } from './zzHeroHonestyKit.mjs';
import { loadRootLib } from './rootLibKit.mjs';

const { LOOKUP_EMPTY, LOOKUP_SEARCHING } = await loadRootLib('addressLookup.js', { bundle: true });

const RENDERS = process.env.KB_RENDERS || '';
const g = (n) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp: 'Maybe', email: 'g' + n + '@example.com' });
// everything else answered, so Next step asks for the place
const PLAN = (o = {}) => ({ ...COOKOUT(), id: 'kb-find', date: '2027-01-18', totalBudget: 1200, guestEstimate: 8, guests: [1, 2, 3, 4, 5, 6, 7, 8].map(g),
  dietaryNoted: true, allergiesNoted: true, rainPlan: 'Move it indoors', must_have_moment: 'The toast',
  foodChoices: { fire_type: 'Charcoal grill', grill_master: 'Host grills', cooking_model: 'Host cooks everything', drinks: 'Red drink + soda + water (family-friendly)', music: 'Curated playlist + good speaker', game_day: 'No — cookout only', shade_seating: 'Existing patio/yard shade' },
  venue: '', venueAddress: '', venueKind: 'venue', venueConfirmed: false, ...o });
const row = (n) => ({ lat: '38.9', lon: '-76.8', name: '', category: 'place', type: 'house', display_name: n + ' Example Way, Greenbelt, Maryland, 20770',
  address: { house_number: n, road: 'Example Way', city: 'Greenbelt', state: 'Maryland', 'ISO3166-2-lvl4': 'US-MD', postcode: '20770', country_code: 'us' } });

async function start(browser, { theme = 'dark', us = [row('8100'), row('8102')] } = {}) {
  const got = await open(browser, { vp: VP.P, ev: PLAN(), today: '2026-12-14', theme, skipCalm: true });
  const asked = [];
  await got.page.route('https://nominatim.openstreetmap.org/**', (r) => { asked.push({ url: r.request().url(), at: Date.now() }); return r.fulfill({ json: /countrycodes=us/.test(r.request().url()) ? us : [row('8104')] }); });
  const field = got.page.locator('input[data-venue-field]').filter({ visible: true }).first();
  await expect(field).toBeVisible();
  return { ...got, asked, field, find: got.page.getByRole('button', { name: 'Find', exact: true }).filter({ visible: true }).first(), answers: got.page.locator('[data-venue-suggestion]').filter({ visible: true }) };
}

test('typing asks nothing; Find asks exactly once; editing clears the old answers', async ({ browser }) => {
  const { ctx, page, asked, field, find, answers } = await start(browser);
  try {
    await field.pressSequentially('8100 Example Way', { delay: 20 });
    await page.waitForTimeout(1500);
    expect(asked, 'no request on a keystroke').toHaveLength(0);
    await find.click();
    await expect(answers).toHaveCount(2);
    await page.waitForTimeout(1200);
    expect(asked, 'one press, one request').toHaveLength(1);
    await field.pressSequentially('x');
    await expect(answers).toHaveCount(0);
    expect(asked).toHaveLength(1);
  } finally { await ctx.close(); }
});

test('Enter is Find while nothing is picked, and not after a pick; the worldwide ask waits its second', async ({ browser }) => {
  const { ctx, page, asked, field, answers } = await start(browser, { us: [] });
  try {
    await field.fill('Example Resort');
    await field.press('Enter');
    await expect(answers).toHaveCount(1);
    expect(asked).toHaveLength(2);
    expect(asked[1].at - asked[0].at, 'one request a second').toBeGreaterThanOrEqual(950);   // the clock here is the test runner's, not the page's
    await answers.first().click();
    const before = asked.length;
    await field.press('Enter');
    await page.waitForTimeout(1500);
    expect(asked.filter((a) => /\/search/.test(a.url)).length, 'a picked place is not searched again').toBe(asked.slice(0, before).filter((a) => /\/search/.test(a.url)).length);
  } finally { await ctx.close(); }
});

test('Save keeps a typed place without ever asking', async ({ browser }) => {
  const { ctx, page, asked, field } = await start(browser);
  try {
    await field.fill('Elm Court Hall');
    await page.getByRole('button', { name: 'Save', exact: true }).filter({ visible: true }).first().click();
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].venue)).toBe('Elm Court Hall');
    expect(asked).toHaveLength(0);
  } finally { await ctx.close(); }
});

// The plan whose venue has a name and no address shows the "Venue address" box (AddressField). The lookup answers `answer`.
async function addressBox(page, answer, e = { ...PLAN({ venue: 'Lake House' }), id: 'kb-find-old' }) {
  await page.addInitScript((ev) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, e);
  const asked = [];
  await page.route('https://nominatim.openstreetmap.org/**', (r) => { asked.push(r.request().url()); return r.fulfill({ json: answer }); });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('?elegant=1&shell=old');
  const ask = page.getByText(/add the address for lake house/i).first();
  await ask.locator('xpath=..').getByRole('button', { name: 'Add it' }).click();
  return { box: page.getByRole('textbox', { name: 'Venue address' }), asked };
}

test('the "Add the address" field on the one-page Venue sheet and its Find', async ({ page }) => {
  const { box, asked } = await addressBox(page, [row('8100')]);
  await box.pressSequentially('8100 Example Way', { delay: 10 });
  await page.waitForTimeout(1200);
  expect(asked, 'no request on a keystroke').toHaveLength(0);
  await box.press('Enter');
  await expect(page.getByRole('button', { name: /8100 Example Way/ })).toBeVisible();
  expect(asked).toHaveLength(1);
});

test('Find with no match says so in that field too, and an edit clears the line', async ({ page }) => {
  const { box, asked } = await addressBox(page, []);
  const none = page.locator('[data-lookup-empty]').filter({ visible: true });
  await box.fill('Nowhere At All');
  await box.press('Enter');
  await expect(none).toHaveText(LOOKUP_EMPTY);
  expect(asked, 'the US ask, then the worldwide one').toHaveLength(2);
  await box.pressSequentially('x');
  await expect(none).toHaveCount(0);
});

// A SHORT NAME IS FOUND IN THE EVENT'S TOWN (owner report, 12/30/2026). The town's box is asked once, then inside it the
// name, then "The " and the name; the wider search follows.
const named = (name, n) => ({ ...row(n), name, display_name: name + ', ' + n + ' Example Way, Washington, District of Columbia',
  address: { house_number: n, road: 'Example Way', city: 'Washington', 'ISO3166-2-lvl4': 'US-DC', country_code: 'us' } });
for (const [w, h] of [[390, 844], [360, 740], [820, 1180], [1180, 820], [1440, 900], [2560, 1440]]) {
  test(`"Hamilton" in a plan in Washington, DC offers The Hamilton first (${w}x${h})`, async ({ browser }) => {
    const { ctx, page } = await open(browser, { vp: VP.P, ev: PLAN({ venueCity: 'Washington', venueState: 'DC' }), today: '2026-12-14', skipCalm: true });
    try {
      const asked = [];
      await page.route('https://nominatim.openstreetmap.org/**', (r) => {
        const u = new URL(r.request().url()), q = u.searchParams.get('q');
        asked.push(q);
        if (q === 'Washington, DC') return r.fulfill({ json: [{ boundingbox: ['38.79', '38.99', '-77.11', '-76.90'] }] });
        if (!u.searchParams.get('bounded')) return r.fulfill({ json: [named('Hamilton County', '7')] });
        return r.fulfill({ json: q === 'The Hamilton' ? [named('The Hamilton', '600')] : [named('Hamilton Hotel', '1001'), named('Hamilton Park', '4')] });
      });
      await page.setViewportSize({ width: w, height: h });
      const field = page.locator('input[data-venue-field]').filter({ visible: true }).first();
      await field.fill('Hamilton');
      await field.press('Enter');
      const answers = page.locator('[data-venue-suggestion]').filter({ visible: true });
      await expect(answers).toHaveCount(3, { timeout: 10000 });
      await expect(answers.first()).toContainText('The Hamilton');
      expect(asked).toEqual(['Washington, DC', 'Hamilton', 'The Hamilton']);
      await answers.last().scrollIntoViewIfNeeded();
      if (RENDERS) await page.screenshot({ path: `${RENDERS}/town-${w}x${h}.png` });
    } finally { await ctx.close(); }
  });
}

test('the "Add the address" field searches the event town too', async ({ page }) => {
  const e = { ...PLAN({ venue: 'Lake House', venueCity: 'Washington', venueState: 'DC' }), id: 'kb-find-town' };
  const { box, asked } = await addressBox(page, [], e);
  await box.fill('Hamilton');
  await box.press('Enter');
  await expect.poll(() => asked.length, { timeout: 10000 }).toBeGreaterThan(0);
  expect(new URL(asked[0]).searchParams.get('q')).toBe('Washington, DC');
});

// "SEARCHING…" WHILE IT RUNS (review of 12/30/2026): a town search is a few requests a second apart. The line shows, a second
// Find for the same words sends nothing, and it goes when the answers land. Both kinds of address input.
for (const kind of ['venue', 'address']) {
  test(`the ${kind} input says it is searching, and a repeat Find asks nothing more`, async ({ browser, page: plain }) => {
    let release; const held = new Promise((r) => { release = r; });
    const asked = [];
    const slow = async (r) => { asked.push(r.request().url()); await held; await r.fulfill({ json: [row('8100')] }); };
    let ctx, page, field, find;
    if (kind === 'venue') {
      ({ ctx, page, field, find } = await start(browser));
      await page.route('https://nominatim.openstreetmap.org/**', slow);
    } else {
      page = plain;
      ({ box: field } = await addressBox(page, []));
      await page.route('https://nominatim.openstreetmap.org/**', slow);
      find = page.locator('[data-address-find]').filter({ visible: true }).first();
    }
    try {
      const searching = page.locator('[data-lookup-searching]').filter({ visible: true });
      const said = page.getByRole('status').filter({ hasText: LOOKUP_SEARCHING });
      await field.fill('8100 Example Way');
      await field.press('Enter');
      await expect(searching).toHaveText(LOOKUP_SEARCHING);
      await expect(said).toHaveCount(1);
      // on its own line under the input and Find: beside them it squeezes the field on a phone
      const under = await searching.boundingBox(), box = await field.boundingBox();
      expect(under.y).toBeGreaterThanOrEqual(box.y + box.height);
      if (RENDERS) await page.screenshot({ path: `${RENDERS}/searching-${kind}.png` });
      await find.click();
      await field.press('Enter');
      await page.waitForTimeout(1500);
      expect(asked).toHaveLength(1);
      release();
      await expect(searching).toHaveCount(0);
      await expect(said).toHaveCount(0);
      await expect(page.getByRole('button', { name: /8100 Example Way/ }).first()).toBeVisible();
    } finally { if (ctx) await ctx.close(); }
  });
}

// TEN ROWS ON A PHONE: five from the town and five from the wider search. The last row and Save are reached by scrolling.
for (const [w, h] of [[360, 740], [390, 844], [412, 915]]) {
  test(`ten answers: the last one and Save are reached (${w}x${h})`, async ({ browser }) => {
    const { ctx, page } = await open(browser, { vp: VP.P, ev: PLAN({ venueCity: 'Washington', venueState: 'DC' }), today: '2026-12-14', skipCalm: true });
    try {
      await page.route('https://nominatim.openstreetmap.org/**', (r) => {
        const u = new URL(r.request().url()), q = u.searchParams.get('q');
        if (q === 'Washington, DC') return r.fulfill({ json: [{ boundingbox: ['38.79', '38.99', '-77.11', '-76.90'] }] });
        const five = (at) => [1, 2, 3, 4, 5].map((n) => named('Hamilton Court ' + at + n, at + n));
        if (u.searchParams.get('bounded')) return r.fulfill({ json: /^The /.test(q) ? [] : five('1') });
        return r.fulfill({ json: five('9') });
      });
      await page.setViewportSize({ width: w, height: h });
      const field = page.locator('input[data-venue-field]').filter({ visible: true }).first();
      await field.fill('Hamilton');
      await field.press('Enter');
      const answers = page.locator('[data-venue-suggestion]').filter({ visible: true });
      await expect(answers).toHaveCount(10, { timeout: 10000 });
      // Reached means on screen and on top: what is under its middle is the control itself, not the tab bar.
      const onTop = (loc) => loc.evaluate((el) => { el.scrollIntoView({ block: 'center' }); const b = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)); });
      expect(await onTop(answers.last())).toBe(true);
      if (RENDERS) await page.screenshot({ path: `${RENDERS}/ten-${w}x${h}.png` });
      expect(await onTop(page.getByRole('button', { name: 'Save', exact: true }).filter({ visible: true }).first())).toBe(true);
    } finally { await ctx.close(); }
  });
}

for (const theme of ['dark', 'light']) {
  test(`the answers read as keys to press, and the source line names the source only (${theme})`, async ({ browser }) => {
    const { ctx, page, field, find, answers } = await start(browser, { theme });
    try {
      await field.fill('8100 Example Way');
      if (RENDERS) await page.screenshot({ path: `${RENDERS}/find-${theme}-390x844-typed.png` });
      await find.click();
      await expect(answers).toHaveCount(2);
      for (const a of await answers.all()) {
        await expect(a).toHaveClass(/\bdecopt\b/);
        expect(await a.evaluate((el) => { const c = getComputedStyle(el); return c.boxShadow !== 'none' || parseFloat(c.borderTopWidth) > 0; }), 'a row with an edge, not loose text').toBe(true);
      }
      await expect(page.getByText(/^Suggestions by OpenStreetMap\.$/).filter({ visible: true })).toHaveCount(1);
      await page.waitForTimeout(400);
      if (RENDERS) await page.screenshot({ path: `${RENDERS}/find-${theme}-390x844.png` });
      await field.focus();   // the keyboard is up only while she is in the field
      await page.setViewportSize({ width: 390, height: 508 });
      await page.waitForTimeout(600);
      if (RENDERS) await page.screenshot({ path: `${RENDERS}/find-${theme}-390x508.png` });
    } finally { await ctx.close(); }
  });
}
