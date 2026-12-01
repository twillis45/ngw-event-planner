// ─── "PAY VIA" SHOWS ONCE ON A VENDOR CARD (Wave 2 spec read, 11/29/2026) ────
// The vendor card's money row rendered the same "Pay via {method}" link twice:
// one block pasted two times in HostShellV2. A host saw two identical links to
// the same payment page. Made-up plan; nothing is sent.
import { test, expect, settled, dateIn } from './fixtures.mjs';
// The views this spec was written against, from before the 12/1/2026 flip
// (?shell=old&parts=old for one release; see fixtures.mjs).
test.use({ shellOld: true, partsOld: true });

const EV = { id: 'e2e-payonce', name: 'The Wedding', type: 'Wedding', date: dateIn(21), createdAt: '2026-11-20',
  guestMode: 'count', guestCount: 80, totalBudget: 40000, budget: [], guests: [], timeline: [],
  vendors: [{ id: 'v1', name: 'Fired Up', category: 'Catering', status: 'Deposit Paid', cost: 9000, depositAmt: 2000,
    contact: 'chef@firedup.test', contractSigned: true, depositPaid: true, balancePaid: false, venmo: 'firedup-test' }] };

test('a booked vendor with a balance shows one "Pay via" link, not two', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1');
  await settled(page);
  await page.evaluate(() => { const b = [...document.querySelectorAll('button,[role="button"],a')].find((x) => /Vendors|People you/i.test(x.innerText || '')); if (b) b.click(); });
  await page.waitForTimeout(900);
  await settled(page);
  const card = page.locator('.vcard', { hasText: 'Fired Up' }).first();
  await card.click();
  await page.waitForTimeout(700);
  await expect(card.getByRole('link', { name: 'Pay via Venmo' }).first()).toBeVisible();
  await expect(card.getByRole('link', { name: /^Pay via / })).toHaveCount(1);
});
