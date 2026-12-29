// ─── A SUGGESTION LIST MOVES NOTHING BESIDE ITS FIELD (iPad walk, 12/28/2026) ───
// "For what?" opening its list stretched the $ box from 46 to 404 tall: the list opens in the page, the field's cell grows,
// and a row that stretches (the default) grows its neighbours with it. A row that directly holds a pick field aligns its
// items to the start (styles.css, [data-pick-field]). The source check below makes a new use of either field join this.
import { readFileSync, readdirSync } from 'node:fs';
import { test, expect, settled, openSectionByName, dateIn } from './fixtures.mjs';
import { groupBooked, bootCockpit } from './lodgingFixesSeed.mjs';

const VPS = [{ width: 390, height: 844 }, { width: 820, height: 1180 }, { width: 1180, height: 820 }, { width: 1440, height: 900 }];

const seed = (page, ev) => page.addInitScript((e) => {
  if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
  localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
  localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
}, ev);

// Every control on the field's own line, placed against the row that holds them (so a scroll on focus reads as no move).
const beside = (input) => input.evaluate((el) => {
  const root = el.parentElement; const row = root.parentElement; const at = row.getBoundingClientRect().top; const i = el.getBoundingClientRect();
  const read = (e) => { const r = e.getBoundingClientRect(); return { what: e.tagName + ' ' + (e.getAttribute('aria-label') || e.textContent.trim().slice(0, 30)), top: Math.round(r.top - at), height: Math.round(r.height) }; };
  return { field: read(el), others: [...row.children].filter((e) => e !== root).filter((e) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.top < i.bottom && r.bottom > i.top; }).map(read) };
});

const holds = async (page, input, open) => {
  await input.scrollIntoViewIfNeeded();
  const before = await beside(input);
  expect(before.others.length, 'the sweep reads a real neighbour').toBeGreaterThan(0);
  await open();
  const root = input.locator('xpath=..');
  await expect(root.locator('button.later-row, [data-address-answer], button:not([aria-label^="Find"])').first(), 'the list is open').toBeVisible();
  await page.waitForTimeout(250);
  const after = await beside(input);
  // `others` is re-read on the field's line, which a stretched control still crosses.
  expect(after).toEqual(before);
};

for (const vp of VPS) {
  const at = vp.width + 'x' + vp.height;
  test(`Split the costs, "For what?" at ${at}`, async ({ page }) => {
    await page.setViewportSize(vp);
    await seed(page, { id: 'e2e-pick-split', name: 'Friendsgiving', type: 'Friendsgiving', date: dateIn(12), startTime: '16:00', guestMode: 'list', budget: [], vendors: [], timeline: [{ id: 't1', task: 'Buy the turkey', done: false }],
      guests: [{ id: 'g1', name: 'Jordan Example', rsvp: 'Yes' }, { id: 'g2', name: 'Ana Example', rsvp: 'Yes' }],
      costSplit: { people: [{ id: 'p1', name: 'Jordan Example' }, { id: 'p2', name: 'Ana Example' }], expenses: [{ id: 'x1', by: 'p1', what: 'Turkey', amount: 60 }, { id: 'x2', by: 'p2', what: 'Drinks', amount: 30 }] } });
    await page.goto('?elegant=1&neu=1');
    await settled(page);
    await openSectionByName(page, 'Split the costs');
    await settled(page);
    const input = page.locator('[data-cost-split]').getByLabel('What it was for');
    await holds(page, input, () => input.focus());
  });

  test(`the lodging town on its own page at ${at}`, async ({ page }) => {
    await page.setViewportSize(vp);
    await bootCockpit(page, groupBooked({ venueCity: '', venueState: '', lodging: {}, lodgingOptions: [], budget: [] }));
    const input = page.getByLabel('Town', { exact: true });
    await holds(page, input, () => input.fill('Sant'));
  });

  test(`"Use this town" in the places-to-stay sheet at ${at}`, async ({ page }) => {
    await page.setViewportSize(vp);
    // The sheet with its search doors is reached by the bookmarklet's hand-back (its other doors go to the cockpit).
    await seed(page, groupBooked({ venueCity: '', venueState: '', lodging: {}, lodgingOptions: [], budget: [] }));
    await page.goto('?elegant=1&neu=1#lodging=' + encodeURIComponent(JSON.stringify([{ url: 'https://www.airbnb.com/rooms/20421338', lines: ['Made-up Lake House', 'Sleeps 10', '$2,180 total'] }])));
    await settled(page);
    const input = page.getByLabel('Town, state or ZIP');
    await holds(page, input, () => input.fill('Sant'));
  });
}

// A new use of either field must be read by someone who knows this rule, and join the sweep above.
test('every search-and-pick field is listed here', () => {
  const src = new URL('../src/', import.meta.url);
  const found = {};
  for (const f of readdirSync(src).filter((n) => n.endsWith('.jsx'))) {
    const n = (readFileSync(new URL(f, src), 'utf8').match(/<(CityField|AddressField)\b/g) || []).length;
    if (n) found[f] = n;
  }
  expect(found).toEqual({ 'CostSplitSheet.jsx': 1, 'CreatePage.jsx': 1, 'FlightsCockpit.jsx': 1, 'HostShellV2.jsx': 13, 'LodgingCockpit.jsx': 1, 'TripFlights.jsx': 1 });
  for (const [f, mark] of [['CityField.jsx', /<div data-pick-field/], ['HostShellV2.jsx', /<div data-pick-field data-lookup-row/]]) expect(readFileSync(new URL(f, src), 'utf8')).toMatch(mark);
});
