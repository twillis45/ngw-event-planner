// THE BALANCE IS READ WHOLE (live preview 749311c5f, 12/28/2026): in the narrow vendor pane at 1194 the card's line read
// "Catering · $45/head · $600 still t…". The line may take a second row; it never ends in dots.
import { test, expect, settled, sheetSettled, openVendorCards, dateIn } from './fixtures.mjs';

const EVENT = { id: 'vd-balance', name: 'Catered Dinner Party', type: 'Dinner Party', createdAt: '2026-10-01', date: dateIn(11), startTime: '18:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home',
  venueCity: 'Austin', venueState: 'TX', guestMode: 'count', guestEstimate: 20, guestCount: 20, guestCountSource: 'host', totalBudget: 1500, guests: [], budget: [], timeline: [],
  vendors: [{ id: 'v1', name: 'Maple Table Catering', category: 'Catering', status: 'Deposit paid', cost: 900, depositAmt: 300, depositPaid: true, balanceDueDate: dateIn(-9) }] };

for (const look of ['', '&neu=1']) for (const [width, height] of [[390, 844], [834, 1194], [1024, 768], [1194, 834], [1440, 900]]) {
  test(`${look ? 'the depth look' : 'classic'} ${width}x${height}: "$600 still to pay" is whole on the opened card`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript((e) => { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EVENT);
    await page.goto('?elegant=1' + look); await settled(page);
    const go = page.locator('[data-neu-calm-go]');
    if (await go.count()) await go.first().click();
    await openVendorCards(page, { settle: 600 }); await sheetSettled(page);
    const card = page.locator('.vcard[data-vid="v1"]:visible').first();
    if (!(await card.evaluate((c) => c.classList.contains('open')))) await card.locator('.vc-name').click();
    await expect(card).toHaveClass(/\bopen\b/);
    await page.waitForTimeout(800);
    const line = card.locator('.vc-cat');
    await expect(line).toContainText('$600 still to pay');
    await card.locator('.vc-head').screenshot({ path: `test-results/vendor-balance/${look ? 'neu' : 'classic'}-${width}.png`, animations: 'disabled' });
    expect(await line.evaluate((e) => ({ cut: e.scrollWidth > e.clientWidth + 1 })), await line.innerText()).toEqual({ cut: false });
  });
}
