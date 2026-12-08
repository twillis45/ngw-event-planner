// ─── A PLACE TYPED ON YOUR INVITE SAVES LIKE THE VENUE SHEET (coordinator,
// 12/4/2026, replacing a source-text sweep of HostShellV2) ─────────────────────
// Your invite's in-row place fix (owner-approved invite renders, frame 2) and
// hostv2's Venue sheet both save a typed place, picked from no lookup, through
// lib/typedPlaceEdit. This proves it by behavior: the same words typed in each
// leave the same venue fields on the plan, for a place's name, a ZIP, and an
// address with its ZIP.
// The lookup is mocked empty, so nothing is picked and no geocoder is called;
// every non-GET request is aborted. Made-up place, nothing is sent.
import fs from 'node:fs';
import { test, expect, settled, dateIn, partTitle, openSectionByName, openPartMore } from './fixtures.mjs';
import { PART_NAME } from './partNames.mjs';

const SEED = JSON.parse(fs.readFileSync(new URL('../../src/lib/__tests__/fixtures/guestsAuditSeed.json', import.meta.url), 'utf8'));
const NO_PLACE = { ...SEED.plan, date: dateIn(16), rsvpDeadline: dateIn(8), venueKind: '', venueAddress: '', venueCity: '', venueState: '', venueZip: '', venueStreet: '', venue: '' };

const boot = async (page, query) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.route('https://nominatim.openstreetmap.org/**', (r) => r.fulfill({ status: 200, json: [] }));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, NO_PLACE);
  await page.goto(query);
  await settled(page);
};
// The venue fields the plan holds after the save.
const venueFields = (page) => page.evaluate(() => {
  const e = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0];
  return Object.fromEntries(Object.entries(e).filter(([k]) => /^venue/.test(k)).sort(([a], [b]) => a.localeCompare(b)));
});

const onTheInvite = async (page, typed) => {
  await boot(page, '?elegant=1&open=invite');
  await expect(partTitle(page)).toHaveText('Your invite', { timeout: 10_000 });
  const row = page.locator('[data-guests-kit="invite"] [data-gap="place"]');
  await row.getByLabel('Where it is').fill(typed);
  await row.locator('[data-place-save]').click();
  await expect(page.locator('[data-guests-kit="invite"] [data-done]')).toBeVisible();
  return venueFields(page);
};
const onTheVenueSheet = async (page, typed) => {
  await boot(page, '?elegant=1');
  await openSectionByName(page, PART_NAME.venue);
  await openPartMore(page, 'venue', 'Everything on one page');
  const field = page.locator('.sheet').last().locator('[data-venue-field]').first();
  await field.fill(typed);
  await field.locator('xpath=ancestor::label/..').getByRole('button', { name: 'Save', exact: true }).click();
  await page.waitForTimeout(600);
  return venueFields(page);
};

for (const [what, typed, expectOn] of [
  ['a place’s name', 'The Barn at Elm Farm', { venue: 'The Barn at Elm Farm' }],
  ['a ZIP', '21401', { venueZip: '21401' }],
  // A typed address keeps its ZIP, town and state (owner 12/3/2026; coordinator 12/4/2026).
  ['an address with its ZIP', 'The Barn, 100 Example Lane, Annapolis, MD 21401',
    { venue: 'The Barn, 100 Example Lane, Annapolis, MD 21401', venueCity: 'Annapolis', venueState: 'MD', venueZip: '21401' }],
]) {
  test(`${what} typed on Your invite saves the same venue fields as the Venue sheet`, async ({ browser }) => {
    test.setTimeout(90_000);
    const a = await browser.newPage(); const b = await browser.newPage();
    const invite = await onTheInvite(a, typed);
    const sheet = await onTheVenueSheet(b, typed);
    expect(invite, 'the plan after the in-row fix').toMatchObject(expectOn);
    expect(invite).toEqual(sheet);
    await a.close(); await b.close();
  });
}
