// ─── A ROW'S SECOND ACTION IS DRAWN AS A KEY (owner 12/25/2026: "Find one near you" "Doesn't look clickable") ───
// Beside the raised "Add" key the link was plain text with a faint underline. A link that is a row's action takes the key recipe (.mini, UX_05
// Secondary Button), the same one "Add" wears: same fill and same raise, no underline, 44px tall. Measured with computed styles, dark and light.
import { test, expect, quietDateIn, settled, openSectionByName, scratchDir } from './fixtures.mjs';
import { seedPlan, newPage, press } from './focusLandingKit.mjs';

const VP = { name: '390x844', w: 390, h: 844, touch: true, mobile: true };
const PLAN = { id: 'e2e-rowact', type: 'Cookout', name: 'Test Cookout', date: quietDateIn(24), startTime: '3:00 PM', startTimeSource: 'host', venue: 'Elm Court Hall', venueKind: 'venue', venueConfirmed: true, venueCity: 'Bethesda', venueState: 'MD',
  venueAddress: '12 Elm St, Bethesda, MD', indoorOutdoor: 'indoor', parkingNotes: 'Street both sides', houseRules: 'Music down by 9', venueContact: 'Sam Example', loadInNotes: 'Side door', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 800, budget: [], vendors: [{ id: 'v1', name: 'Sample Sounds', category: 'DJ', status: 'Researching' }], guests: [], timeline: [], createdAt: '2026-11-20', hostName: 'Pat Example' };

const look = (loc) => loc.evaluate((el) => { const c = getComputedStyle(el); const r = el.getBoundingClientRect(); return { raise: c.boxShadow, fill: c.backgroundColor, line: c.textDecorationLine, h: r.height, w: r.width }; });

for (const theme of ['dark', 'light'])
  test(`the find-one-near-you links wear the key recipe, ${theme}`, async ({ browser }) => {
    test.setTimeout(90_000);
    const { ctx, page } = await newPage(browser, VP);
    await seedPlan(page, PLAN, null, theme);
    await page.goto('?elegant=1&neu=1&theme=' + theme);
    await settled(page);
    // the hiring sheet with its suggestions, by the Venue page's "Book the venue" (no venue on the list yet)
    await openSectionByName(page, 'Venue');
    await press(page.locator('[data-vn-ask-key]').first(), VP);
    const find = page.locator('[data-vendor-find]').first();
    await expect(find).toBeVisible();
    await find.scrollIntoViewIfNeeded();
    const add = find.locator('xpath=..').getByRole('button', { name: 'Add', exact: true });
    const key = await look(add);
    const check = async (loc, who) => {
      const got = await look(loc);
      expect({ raise: got.raise, fill: got.fill, line: got.line }, who).toEqual({ raise: key.raise, fill: key.fill, line: 'none' });
      expect(Math.min(got.h, got.w), who + ' ' + JSON.stringify(got)).toBeGreaterThanOrEqual(44);
    };
    expect(key.raise, 'the Add key is raised').not.toBe('none');
    await page.screenshot({ path: scratchDir('rowact') + '/suggest-' + theme + '.png' });
    await check(find, 'Find one near you');
    await page.locator('.vcard[data-vid="v1"]').getByText('Sample Sounds').first().click();
    const other = page.locator('[data-vendor-find-other]');
    await expect(other).toBeVisible();
    await other.scrollIntoViewIfNeeded();
    await page.screenshot({ path: scratchDir('rowact') + '/card-' + theme + '.png' });
    await check(other, 'Find another near you');
    await ctx.close();
  });
