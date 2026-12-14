// ─── PASTE WHAT KAYAK OR SKYSCANNER SHOWS (owner 12/13/2026, option 1 for both sites), clicked for real ───
// The text is real page text copied from each site on 12/13/2026 (BWI to CUN). Nothing is fetched: the app reads the
// pasted text on the device. Pasted options are DRAFTS; keeping one saves it as a pasted fare with its site and paste time.
import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { settled, openSectionByName } from './fixtures.mjs';
import { tapTargets, noSideScroll } from './neuBoardMeasure.mjs';

test.use({ timezoneId: 'America/New_York', locale: 'en-US' });
const FX = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src', 'lib', '__tests__', 'fixtures');
const read = (n) => fs.readFileSync(path.join(FX, n), 'utf8');
const REAL = read('kayak-real-owner-paste-1adult.txt');
const KAYAK = read('kayak-bwi-cun.txt'); const SKY = read('skyscanner-bwi-cun.txt');
const NOTHING = 'Couldn’t read any fares from that text. Paste the results list from Kayak or Skyscanner.';

const TRIP = { id: 'c-pt', name: 'Anniversary in Cancún', type: 'Couples Trip', date: '2027-01-15', endDate: '2027-01-20',
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX',
  guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], vendors: [], budget: [], timeline: [],
  flights: { from: 'BWI', airports: [{ code: 'CUN', name: 'Cancún Intl' }] } };

async function open(page, w, h) {
  await page.setViewportSize({ width: w, height: h });
  const hits = [];
  page.on('request', (r) => { if (/kayak|skyscanner/i.test(new URL(r.url()).hostname)) hits.push(r.url()); });
  await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
  await page.addInitScript((ev) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, TRIP);
  await page.goto('./?neu=1&noanalytics=1'); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await openSectionByName(page, 'Bookings'); await page.waitForTimeout(800);
  page.__hits = hits;
  return page.locator('[data-neu-flights]');
}
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')).find((e) => e.id === 'c-pt'));
const paste = async (page, text) => { await page.getByLabel(/Paste a flight link/i).fill(text); await page.getByRole('button', { name: /Read these results|Read this link/ }).click(); await page.waitForTimeout(400); };

for (const [w, h] of [[390, 844], [1194, 834]]) {
  for (const [site, text] of [['Kayak', KAYAK], ['Skyscanner', SKY]]) {
    test(`${site} text at ${w}x${h}: three drafts with the source tag, none counted, keeping one moves it to Compare`, async ({ page }) => {
      const fl = await open(page, w, h);
      await expect(page.getByRole('button', { name: 'Read this link' })).toBeDisabled();
      await page.getByLabel(/Paste a flight link/i).fill(text);
      await expect(page.getByRole('button', { name: 'Read these results' })).toBeEnabled();
      await page.getByRole('button', { name: 'Read these results' }).click(); await page.waitForTimeout(400);
      await expect(fl).toHaveAttribute('data-flights-stage', 'pasted');
      await expect(fl.locator('[data-paste-count]')).toHaveText('Read 3 options.');
      await expect(fl.locator('[data-paste-draft]')).toHaveCount(3);
      const tags = await fl.locator('[data-paste-draft] [data-fare-source="paste"]').allInnerTexts();
      expect(tags).toHaveLength(3);
      for (const t of tags) expect(t).toMatch(new RegExp('^From ' + site + ', pasted · \\d{1,2}:\\d{2} [AP]M$'));
      expect(await fl.innerText()).not.toMatch(/duffel/i);
      expect(await fl.innerText()).toMatch(/none counts toward your total until you keep it/);
      expect((await saved(page)).flights.options || []).toEqual([]);            // drafts are not saved, so they count for nothing
      await tapTargets(page, '[data-neu-flights]'); await noSideScroll(page);
      expect(page.__hits).toEqual([]);                                           // no request ever went to either site
      // keep the first one
      const firstAir = await fl.locator('[data-paste-draft] .neu-fl-air').first().innerText();
      // these two copies carry no traveler count: prices are as listed and Keep waits for the host's own answer
      await expect(fl.locator('[data-paste-basis]')).toContainText('did not say how many travelers');
      // wide screens: a checkbox row and a Keep bar, several fares at once, and the host stays on Drafts (owner requirement)
      const wide = w >= 720; const keepOne = wide ? fl.locator('[data-draft-check]').first() : fl.getByRole('button', { name: /^Keep this one/ }).first();
      await expect(keepOne).toBeDisabled();
      await expect(fl.locator('[data-travelers][aria-pressed="true"]')).toHaveCount(0);   // nothing is preselected
      await expect(fl.locator('[data-paste-draft] .neu-fl-price small').first()).toHaveText('as listed');
      await fl.locator('[data-travelers="1"]').click();
      await expect(keepOne).toBeEnabled();
      if (wide) {
        await keepOne.check(); await fl.locator('[data-keep-bar]').getByRole('button', { name: 'Keep 1 fare' }).click(); await page.waitForTimeout(400);
        await expect(fl).toHaveAttribute('data-flights-stage', 'pasted');                 // stays on Drafts
        await fl.locator('[data-see-kept]').click(); await page.waitForTimeout(400);
      } else { await keepOne.click(); await page.waitForTimeout(400); }
      await expect(fl).toHaveAttribute('data-flights-stage', 'compare');
      const opts = (await saved(page)).flights.options;
      expect(opts).toHaveLength(1);
      expect(opts[0]).toMatchObject({ airline: firstAir, source: 'paste', site, expiresAt: null });
      expect(opts[0].total).toBeGreaterThan(0);
      expect(opts[0].searchedAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
      await expect(fl.locator('[data-fare-row] [data-fare-source="paste"]')).toHaveText(new RegExp('^From ' + site + ', pasted'));
      await expect(fl.locator('[data-paste-sourceline]')).toContainText(site);
      await expect(fl.locator('[data-back-to-drafts]')).toHaveText('See the other 2 pasted options');
      await tapTargets(page, '[data-neu-flights]'); await noSideScroll(page);
      // the other two are still drafts and still count for nothing
      await fl.locator('[data-back-to-drafts]').click(); await page.waitForTimeout(300);
      await expect(fl.locator('[data-paste-draft]')).toHaveCount(wide ? 3 : 2);        // wide Drafts keeps the kept row, marked Kept
      expect((await saved(page)).flights.options).toHaveLength(1);
    });
  }
}

test('Kayak text with an ad row says how many it read and how many it skipped', async ({ page }) => {
  const fl = await open(page, 390, 844);
  await paste(page, KAYAK + 'Sponsored\nBook on Expedia\n$489\nSelect\n');
  await expect(fl.locator('[data-paste-count]')).toHaveText('Read 3 options. Skipped 1 that were ads or incomplete.');
  await expect(fl.locator('[data-paste-draft]')).toHaveCount(3);
});

test('text with no fares in it says why, saves nothing, and offers a way on', async ({ page }) => {
  const fl = await open(page, 390, 844);
  await paste(page, 'hello there\nthis is not a flight list\nmilk, eggs');
  await expect(fl).toHaveAttribute('data-flights-stage', 'pasted');
  await expect(fl.locator('[data-paste-none]')).toContainText(NOTHING);
  await expect(fl.locator('[data-paste-draft]')).toHaveCount(0);
  expect((await saved(page)).flights.options || []).toEqual([]);
  await tapTargets(page, '[data-neu-flights]'); await noSideScroll(page);
  await fl.getByRole('button', { name: 'Paste again' }).click(); await page.waitForTimeout(300);
  await expect(fl).toHaveAttribute('data-flights-stage', 'find');
});

test('a pasted address still goes to the link reader, not the results reader', async ({ page }) => {
  const fl = await open(page, 390, 844);
  await paste(page, 'https://www.kayak.com/flights/IAD-CUN/2027-03-13/2027-03-18');
  await expect(fl).toHaveAttribute('data-flights-stage', 'link');
  expect((await saved(page)).flights.from).toBe('IAD');
});

test('the owner\'s real Kayak copy at 390x844: ten drafts, four ads skipped, and none of the ads or hotels is a draft', async ({ page }) => {
  const fl = await open(page, 390, 844);
  await paste(page, REAL);
  await expect(fl).toHaveAttribute('data-flights-stage', 'pasted');
  await expect(fl.locator('[data-paste-count]')).toHaveText('Read 10 options. Skipped 4 that were ads or incomplete.');
  await expect(fl.locator('[data-paste-draft]')).toHaveCount(10);
  // the order is the suggested one now, so find the cards by what they say
  const first = fl.locator('[data-paste-draft]').filter({ hasText: '6:00a → 12:19p' }).filter({ hasText: 'via CLT' }).first();
  await expect(first).toContainText('American Airlines');
  await expect(first).toContainText('$670');
  await expect(first).toContainText('Basic Economy');
  await expect(first).toContainText('6:00a → 12:19p');
  await expect(first).toContainText('via CLT');
  const cheapest = fl.locator('[data-paste-draft]').filter({ hasText: 'Frontier and JetBlue' });
  await expect(cheapest).toHaveCount(1);
  await expect(cheapest).toContainText('Kayak marks it Cheapest');
  const text = await fl.locator('[data-paste-drafts]').innerText();
  for (const bad of ['$556', '$401', '$944', '$365']) expect(text).not.toContain(bad);
  expect((await saved(page)).flights.options || []).toEqual([]);
  await tapTargets(page, '[data-neu-flights]'); await noSideScroll(page);
  await first.getByRole('button', { name: /^Keep this one/ }).click(); await page.waitForTimeout(400);
  await expect(fl).toHaveAttribute('data-flights-stage', 'compare');
  expect((await saved(page)).flights.options[0]).toMatchObject({ airline: 'American Airlines', total: 670, source: 'paste', site: 'Kayak', fareClass: 'Basic Economy' });
});

test('long text in a layout the reader does not know says how many lines it read, not that it skipped them', async ({ page }) => {
  const fl = await open(page, 390, 844);
  await paste(page, REAL.replace(/ – /g, ' to '));
  await expect(fl.locator('[data-paste-none]')).toContainText(/Read 0 of \d+ lines; the page layout may differ/);
  await expect(fl.locator('[data-paste-none]')).not.toContainText('Skipped');
  expect((await saved(page)).flights.options || []).toEqual([]);
});

// ─── the suggested order (owner 12/13/2026): explainable from the numbers read, no verdict words ───
const firstNums = (fl) => fl.locator('[data-paste-draft] .neu-fl-price').allInnerTexts().then((a) => a.map((t) => Number(/\$([\d,]+)/.exec(t)[1].replace(/,/g, ''))));
for (const [w, h] of [[390, 844], [1194, 834]]) {
  test(`the sort chips reorder the real Kayak drafts at ${w}x${h}; each draft says why, in numbers, with no verdict words`, async ({ page }) => {
    const fl = await open(page, w, h);
    await paste(page, REAL);
    // (wide tabs carry their own best answer on a second line, so only the label line is the chip's name)
    const chips = (await fl.locator('[data-draft-sort] button').allInnerTexts()).map((t) => t.split('\n')[0]);
    expect(chips).toEqual(['Suggested', 'Cheapest', 'Fastest', 'Fewest stops']);
    await expect(fl.locator('[data-sort="suggested"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(fl.locator('[data-draft-sort] [aria-pressed="true"]')).toHaveCount(1);
    await fl.locator('[data-sort="cheapest"]').click();
    const cheap = await firstNums(fl);
    expect(cheap).toEqual([...cheap].sort((a, b) => a - b));
    expect(cheap[0]).toBe(534);
    await expect(fl.locator('[data-draft-rank-reason]').first()).toHaveText(/^Cheapest of 10 · /);
    await fl.locator('[data-sort="suggested"]').click();
    const sug = await firstNums(fl);
    expect(sug).not.toEqual(cheap);                               // a different order than price alone
    await expect(fl.locator('[data-draft-rank-reason]').first()).toHaveText(/^Suggested: .+ cheapest of 10 and (.+ )?quickest$/);
    const reasons = await fl.locator('[data-draft-rank-reason]').allInnerTexts();
    expect(reasons).toHaveLength(10);
    for (const r of reasons) expect(r).not.toMatch(/best|recommended|top pick|score/i);
    // facts only: some drafts carry a basic-fare tag and a long-layover tag, taken from the text
    const flags = await fl.locator('[data-draft-flag]').allInnerTexts();
    expect(flags).toContain('Basic fare (bags may cost extra)');
    expect(flags.some((f) => /^Long layover \d+h/.test(f))).toBe(true);
    await tapTargets(page, '[data-neu-flights]'); await noSideScroll(page);
    // ranking saves nothing and keeping one does not lose the order's meaning
    expect((await saved(page)).flights.options || []).toEqual([]);
    if (w >= 720) {   // wide: tick the row, Keep 1 fare, stay on Drafts with the kept row still listed
      await fl.locator('[data-paste-draft]').first().locator('[data-draft-check]').check(); await fl.locator('[data-keep-bar]').getByRole('button', { name: 'Keep 1 fare' }).click(); await page.waitForTimeout(300);
      await expect(fl.locator('[data-paste-draft]')).toHaveCount(10);
    } else {
    await fl.locator('[data-paste-draft]').first().getByRole('button', { name: /^Keep this one/ }).click(); await page.waitForTimeout(300);
    await fl.locator('[data-back-to-drafts]').click(); await page.waitForTimeout(300);
    await expect(fl.locator('[data-paste-draft]')).toHaveCount(9);
    }
    await expect(fl.locator('[data-draft-rank-reason]').first()).toHaveText(/of 10/);   // still ranked over the ten read
  });
}
test('changing the order on a phone does not move the page', async ({ page }) => {
  const fl = await open(page, 390, 844);
  await paste(page, REAL);
  await fl.locator('[data-draft-sort]').scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, 200));
  const before = await page.evaluate(() => [window.scrollY, document.querySelector('[data-draft-sort]').getBoundingClientRect().top]);
  await fl.locator('[data-sort="fastest"]').click(); await page.waitForTimeout(200);
  const after = await page.evaluate(() => [window.scrollY, document.querySelector('[data-draft-sort]').getBoundingClientRect().top]);
  expect(Math.abs(after[0] - before[0])).toBeLessThanOrEqual(2);
  expect(Math.abs(after[1] - before[1])).toBeLessThanOrEqual(2);
});
test('a single option read says it is the only one, and the old Skyscanner copy ranks too', async ({ page }) => {
  const fl = await open(page, 390, 844);
  await paste(page, SKY);
  await expect(fl.locator('[data-draft-rank-reason]').first()).toHaveText(/^Suggested: .+ of 3/);
  await expect(fl.locator('[data-draft-flag]').filter({ hasText: 'Arrives next day' })).toHaveCount(1);
});

// ─── airline marks (owner 12/13/2026): a neutral IATA-code tile, never a logo, and nothing fetched ───
test('each draft shows a neutral code tile beside the airline name; two airlines show two tiles; an unknown airline shows its first letter', async ({ page }) => {
  const fl = await open(page, 390, 844);
  const outside = [];
  page.on('request', (r) => { const u = new URL(r.url()); if (!/^(localhost|127\.0\.0\.1)$/.test(u.hostname) && !/^(data|blob):/.test(r.url()) && u.hostname !== 'e2e-mock.invalid') outside.push(r.url()); });
  await paste(page, KAYAK.replace(/Aeromexico/g, 'Flybondi'));
  const two = fl.locator('[data-paste-draft]').filter({ hasText: 'Frontier and JetBlue' });
  expect(await two.locator('[data-mark]').evaluateAll((els) => els.map((e) => e.getAttribute('data-mark')))).toEqual(['F9', 'B6']);   // by attribute: a bundled logo draws an image, not letters
  const unk = fl.locator('[data-paste-draft]').filter({ hasText: 'Flybondi' });
  await expect(unk.locator('[data-mark]')).toHaveAttribute('data-mark', 'F');
  await expect(unk.locator('[data-mark]')).toHaveAttribute('data-mark-known', 'no');
  await expect(unk.locator('[data-mark]')).toHaveAttribute('aria-label', 'Flybondi');
  await expect(fl.locator('[data-airline-marks]').first()).toHaveAttribute('aria-hidden', 'true');
  const sizes = await fl.locator('[data-mark]').evaluateAll((els) => els.map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }));
  expect(sizes.every(([w, h]) => h === 32 && w >= 32 && w <= 64)).toBe(true);   // 32px tall; a wide wordmark may be up to 64px wide
  expect(await fl.locator('[data-paste-drafts] img').evaluateAll((els) => els.every((i) => new URL(i.src).origin === location.origin))).toBe(true);   // any logo is the app's own file
  expect(outside).toEqual([]);                                                                          // nothing left the device
  await fl.getByRole('button', { name: 'Find a fare' }).click(); await page.waitForTimeout(300);   // back to the paste field
  await paste(page, REAL);
  await expect(fl.locator('[data-paste-draft]').filter({ hasText: 'United Airlines' }).first().locator('[data-mark]')).toHaveAttribute('data-mark', 'UA');
  await expect(fl.locator('[data-paste-draft]').filter({ hasText: 'American Airlines' }).first().locator('[data-mark]')).toHaveAttribute('data-mark', 'AA');
  expect(outside).toEqual([]);
});

// ─── traveler filters (owner 12/13/2026): from what was read, counted from the data, ranked after filtering ───
const showing = (fl) => fl.locator('[data-draft-showing]').innerText();
for (const [w, h] of [[390, 844], [1194, 834]]) {
  test(`stops chips carry counts from the data and filter the drafts at ${w}x${h}; Clear brings them back`, async ({ page }) => {
    const fl = await open(page, w, h);
    await paste(page, KAYAK);                                                // stops by worse leg: 1, 2, 1
    if (w >= 900) await fl.locator('[data-filters-toggle]').click();          // wide screens: the stops chips live in the Filters popover (build ruling), which is open while they are used
    const counts = await fl.locator('[data-filter-stops]').evaluateAll((els) => els.map((e) => e.textContent.trim()));
    expect(counts).toEqual(['Any 3', 'Nonstop 0', '1 stop or fewer 2', '2+ stops 1']);
    await expect(fl.locator('[data-filter-stops="0"]')).toBeDisabled();       // none read, so the chip is off
    await expect(fl.locator('[data-draft-showing]')).toHaveText('Showing 3 of 3 read.');
    await fl.locator('[data-filter-stops="2+"]').click();
    await expect(fl.locator('[data-paste-draft]')).toHaveCount(1);
    await expect(fl.locator('[data-draft-showing]')).toContainText('Showing 1 of 3 read');
    await expect(fl.locator('[data-draft-rank-reason]')).toHaveText('Only option shown, 3 read.');
    await tapTargets(page, '[data-neu-flights]'); await noSideScroll(page);
    if (w >= 900) await fl.getByRole('button', { name: 'Done' }).click();     // the popover is modal: Done before the controls behind it
    await fl.locator('[data-filters-clear]').click();
    await expect(fl.locator('[data-paste-draft]')).toHaveCount(3);
    await expect(fl.locator('[data-filters-clear]')).toHaveCount(0);
    expect((await saved(page)).flights.options || []).toEqual([]);            // filters save nothing
  });
}
test('airline, price and time filters, the panel at both sizes, rank wording over what is shown, and a zero result that names real counts', async ({ page }) => {
  for (const [w, h] of [[390, 844], [1194, 834]]) {
    const fl = await open(page, w, h);
    await paste(page, REAL);
    const wideScreen = w >= 900;                                              // wide screens: the panel is a modal popover (build ruling); it is closed with Done before anything behind it is used
    const closePanel = async () => { if (wideScreen) await fl.getByRole('button', { name: 'Done' }).click(); };
    const openPanel = async () => { if (wideScreen) await fl.locator('[data-filters-toggle]').click(); };
    await fl.locator('[data-filters-toggle]').click();                        // phones open the sheet, wide screens the popover
    await expect(fl.locator('[data-filters-panel]')).toBeVisible();
    const aa = fl.locator('[data-filter-airline="American Airlines"]');
    await expect(aa.locator('[data-mark]')).toHaveAttribute('data-mark', 'AA');
    await expect(aa).toContainText('from $655');
    await tapTargets(page, '[data-neu-flights]'); await noSideScroll(page);
    await aa.getByRole('button', { name: 'Only' }).click();
    await expect(fl.locator('[data-draft-showing]')).toContainText('Showing 5 of 10 read');
    await expect(fl.locator('[data-paste-draft]')).toHaveCount(5);
    await expect(fl.locator('[data-draft-rank-reason]').first()).toContainText('of 5 shown, 10 read');
    await closePanel();
    await fl.locator('[data-sort="cheapest"]').click();
    expect(await firstNums(fl)).toEqual([655, 670, 670, 670, 670]);
    await openPanel();
    // a leaving-time window: 6:00 am is "Early" (before 8), all five American cards leave then
    await fl.locator('[data-filter-band="leaves:early"]').click();
    await expect(fl.locator('[data-paste-draft]')).toHaveCount(5);            // all five American cards leave at 6:00 am
    await fl.locator('[data-filter-band="leaves:morning"]').click();         // Early and Morning together: still the same five
    await expect(fl.locator('[data-paste-draft]')).toHaveCount(5);
    await fl.locator('[data-filter-band="leaves:morning"]').click();
    await fl.locator('[data-filter-band="leaves:early"]').click();
    // a zero result: the lowest price step with United only
    await fl.getByRole('button', { name: 'Clear airlines' }).click();
    await fl.locator('[data-filter-airline="United Airlines"]').getByRole('button', { name: 'Only' }).click();
    await fl.locator('[data-filter-price]').first().click();
    await closePanel();
    await expect(fl.locator('[data-paste-draft]')).toHaveCount(0);
    await expect(fl.locator('[data-draft-zero]')).toHaveText(/^No options with up to \$\d+ and the chosen airlines\. Without “up to \$\d+”, 1 shows; Without “the chosen airlines”, 1 shows\.$/);
    await fl.locator('[data-filters-clear]').click();
    await expect(fl.locator('[data-paste-draft]')).toHaveCount(10);
    await openPanel();
    // the rows that cannot be read are off, with the reason in words
    await expect(fl.locator('[data-filter-overnight]')).toBeDisabled();
    await expect(fl.locator('[data-filters-panel]')).toContainText('not when it starts');
    await expect(fl.locator('[data-filters-panel]')).toContainText('Based on the fare class on the page');
    await expect(fl.locator('[data-filter-airport]')).toHaveCount(0);        // one origin and one destination: no airport chips
  }
});
test('a fare that was kept stays in Compare whatever the filters say', async ({ page }) => {
  const fl = await open(page, 390, 844);
  await paste(page, KAYAK);
  await fl.locator('[data-travelers="1"]').click();
  await fl.getByRole('button', { name: /^Keep this one/ }).first().click(); await page.waitForTimeout(300);
  await expect(fl).toHaveAttribute('data-flights-stage', 'compare');
  await fl.locator('[data-back-to-drafts]').click();
  await fl.locator('[data-filter-stops="2+"]').click();
  await expect(fl.locator('[data-draft-showing]')).toContainText('Showing');
  expect((await saved(page)).flights.options).toHaveLength(1);
});

// ─── the price basis (owner ruling 12/13/2026): the traveler count is read when the page says it, asked when it does not ───
test('the real Kayak copy says "1 adult": the count is read, said in words, and nothing is asked', async ({ page }) => {
  const fl = await open(page, 390, 844);
  await paste(page, REAL);
  await expect(fl.locator('[data-paste-travelers]')).toHaveCount(0);
  await expect(fl.locator('[data-paste-basis]')).toHaveText('Kayak listed these for 1 traveler, as the page says. Counted per person from 1 traveler.');
  await expect(fl.locator('[data-paste-draft] .neu-fl-price small').first()).toHaveText(/^per person · listed \$[\d,]+ for 1 traveler$/);
});
test('SYNTHETIC "2 adults" copy (the real copy with the count edited): per person is the listed total over 2, and the kept fare says so', async ({ page }) => {
  const fl = await open(page, 390, 844);
  await paste(page, REAL.replace(/1 adult/g, '2 adults'));
  await expect(fl.locator('[data-paste-basis]')).toHaveText('Kayak listed these for 2 travelers, as the page says. Counted per person from 2 travelers.');
  const card = fl.locator('[data-paste-draft]').filter({ hasText: 'Frontier and JetBlue' });
  await expect(card.locator('.neu-fl-price')).toContainText('$267');            // $534 listed over 2
  await expect(card.locator('.neu-fl-price small')).toHaveText('per person · listed $534 for 2 travelers');
  await card.getByRole('button', { name: /^Keep this one/ }).click(); await page.waitForTimeout(300);
  const o = (await saved(page)).flights.options[0];
  expect(o).toMatchObject({ total: 267, listedTotal: 534, travelers: 2, source: 'paste', site: 'Kayak' });
  await expect(fl.locator('[data-fare-row] [data-paste-basis]')).toHaveText('Listed $534 for 2 travelers; counted per person from 2.');
});
test('a paste with no count blocks Keep until the host chooses one, and the choice is the host\'s', async ({ page }) => {
  const fl = await open(page, 390, 844);
  await paste(page, SKY);
  await expect(fl.locator('[data-paste-travelers]')).toBeVisible();
  const keeps = fl.getByRole('button', { name: /^Keep this one/ });
  for (let i = 0; i < 3; i += 1) await expect(keeps.nth(i)).toBeDisabled();
  expect((await saved(page)).flights.options || []).toEqual([]);
  await tapTargets(page, '[data-neu-flights]');
  await fl.locator('[data-travelers="2"]').click();
  await expect(fl.locator('[data-paste-basis]')).toHaveText('Skyscanner listed these for 2 travelers, as you chose. Counted per person from 2 travelers.');
  const cheapest = fl.locator('[data-paste-draft]').filter({ hasText: 'Frontier Airlines and jetBlue' });
  await expect(cheapest.locator('.neu-fl-price')).toContainText('$226');         // $452 listed over 2
  await cheapest.getByRole('button', { name: /^Keep this one/ }).click(); await page.waitForTimeout(300);
  expect((await saved(page)).flights.options[0]).toMatchObject({ total: 226, listedTotal: 452, travelers: 2 });
});
test('Kayak\'s own label is a small source tag, apart from our reason line, and the layover chip says "4h or less"', async ({ page }) => {
  const fl = await open(page, 390, 844);
  await paste(page, REAL);
  const tag = fl.locator('[data-source-label]').filter({ hasText: 'Kayak marks it Cheapest' });
  await expect(tag).toHaveCount(1);
  await expect(tag.locator('xpath=ancestor::li').locator('[data-draft-rank-reason]')).not.toContainText('Kayak');
  expect((await fl.locator('[data-draft-rank-reason]').allInnerTexts()).join(' ')).not.toMatch(/marks it/);
  expect(await fl.locator('[data-sort]').count()).toBe(4);                           // no chip for a site label
  await fl.locator('[data-filters-toggle]').click();
  await expect(fl.locator('[data-filter-nolong]')).toHaveText('Layovers 4h or less');
  await fl.locator('[data-filter-nolong]').click();
  await expect(fl.locator('[data-draft-showing]')).toContainText('layovers of 4h or less');
});
