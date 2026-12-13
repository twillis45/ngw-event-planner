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
      await fl.getByRole('button', { name: /^Keep this one/ }).first().click(); await page.waitForTimeout(400);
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
      await expect(fl.locator('[data-paste-draft]')).toHaveCount(2);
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
    const chips = await fl.locator('[data-draft-sort] button').allInnerTexts();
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
    await fl.locator('[data-paste-draft]').first().getByRole('button', { name: /^Keep this one/ }).click(); await page.waitForTimeout(300);
    await fl.locator('[data-back-to-drafts]').click(); await page.waitForTimeout(300);
    await expect(fl.locator('[data-paste-draft]')).toHaveCount(9);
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
