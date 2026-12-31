// Audit batch 8, "Vendors: finish": she picks what to write, and a vendor can answer more than yes. Nothing is sent: the
// server is a mock and every name is made up.
import { test, expect, settled, dateIn, openVendorCards } from './fixtures.mjs';

const EV = { id: 'cust-vfin', name: 'Dana’s 50th', type: 'Birthday', date: dateIn(40), guestEstimate: 60, guestMode: 'count', guestCountSource: 'host',
  budget: [], guests: [], timeline: [], vendors: [{ id: 'v-cat', name: 'Harvest Table Catering', category: 'Catering', status: 'Confirmed', cost: 900, phone: '(410) 555-0142', email: 'x@example.com' }] };
const SIZES = [[360, 780], [390, 844], [412, 915], [834, 1194], [1194, 834], [1440, 900], [1920, 1080], [2560, 1440], [3440, 1440]];
const API = 'https://e2e-mock.invalid';
const CODE = 'abcdefghij1234567890xy';

test('she picks "Cancel them" and the words and the note follow', async ({ page }) => {
  await page.addInitScript((e) => {
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EV);
  await page.goto('?elegant=1');
  await settled(page);
  await openVendorCards(page);
  await settled(page);
  const card = page.locator('.vcard', { hasText: 'Harvest Table Catering' }).first();
  await card.evaluate((c) => c.click());
  const shot = async (name) => { if (!process.env.B8_SHOTS) return; for (const [w, h] of SIZES) { await page.setViewportSize({ width: w, height: h }); await settled(page); await page.screenshot({ path: `${process.env.B8_SHOTS}/${name}-${w}x${h}.png` }); } await page.setViewportSize({ width: 390, height: 844 }); await settled(page); };
  await shot('card');
  await card.getByRole('button', { name: 'Draft a note instead', exact: true }).click();
  const sheet = page.locator('.sheet').last();
  await sheet.locator('[data-vendor-moment]').selectOption('cancel');
  await expect(sheet.getByLabel('Edit the draft')).toHaveValue(/I need to cancel our booking/);
  await expect(sheet).toContainText('Read what you signed first.');
  await shot('write');
});

test('the vendor page asks the time, and "I can’t make it" is its own answer', async ({ page }) => {
  const sent = [];
  await page.route(`${API}/api/public/vendor-brief/${CODE}`, (r) => r.fulfill({ status: 200, json: { ok: true, brief: {
    vendorId: 'v1', vendorName: 'Harvest Table Catering', category: 'Catering', eventName: 'Dana’s 50th', eventDate: dateIn(30), venue: 'Oak Hall', ros: [], hostName: 'Robin', confirmState: null } } }));
  await page.route(`${API}/api/public/vendor-brief/${CODE}/confirm`, (r) => { sent.push(r.request().postDataJSON()); return r.fulfill({ status: 200, json: { ok: true, submitted_at: new Date().toISOString() } }); });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('?vendor=' + CODE);
  await page.getByRole('button', { name: "All good — I'm confirmed" }).click();
  const send = page.getByRole('button', { name: /^Send to/ });
  if (process.env.B8_SHOTS) for (const [w, h] of SIZES) { await page.setViewportSize({ width: w, height: h }); await page.screenshot({ path: `${process.env.B8_SHOTS}/vendor-page-${w}x${h}.png`, fullPage: true }); }
  await expect(send).toBeDisabled();
  await page.getByLabel('Your time').fill('15:00');
  await expect(send).toBeEnabled();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.getByRole('button', { name: 'I can’t make it' }).click();
  await send.click();
  await expect(page.getByText('Your answer was sent to Robin.')).toBeVisible();
  expect(sent[0]).toMatchObject({ state: 'issue_reported', note: 'I can’t make it:' });
});
