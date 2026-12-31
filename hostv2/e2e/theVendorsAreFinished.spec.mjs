// Audit batch 8, "Vendors: finish": she picks what to write, and a vendor can answer more than yes. Nothing is sent: the
// server is a mock and every name is made up.
import { test, expect, settled, dateIn, openVendorCards, openSectionByName, quietDateIn, pinToday, goToStage } from './fixtures.mjs';
import { bootNeu } from './neuBoardMeasure.mjs';

const EV = { id: 'cust-vfin', name: 'Dana’s 50th', type: 'Birthday', date: dateIn(40), guestEstimate: 60, guestMode: 'count', guestCountSource: 'host',
  budget: [], guests: [], timeline: [], vendors: [{ id: 'v-cat', name: 'Harvest Table Catering', category: 'Catering', status: 'Confirmed', cost: 900, phone: '(410) 555-0142', email: 'x@example.com' }] };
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
  await card.getByRole('button', { name: 'Draft a note instead', exact: true }).click();
  const sheet = page.locator('.sheet').last();
  await sheet.locator('[data-vendor-moment]').selectOption('cancel');
  await expect(sheet.getByLabel('Edit the draft')).toHaveValue(/I need to cancel our booking/);
  await expect(sheet).toContainText('Read what you signed first.');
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
  await expect(send).toBeDisabled();
  await page.getByLabel('Your time').fill('15:00');
  await expect(send).toBeEnabled();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.getByRole('button', { name: 'I can’t make it' }).click();
  await send.click();
  await expect(page.getByText('Your answer was sent to Robin.')).toBeVisible();
  expect(sent[0]).toMatchObject({ state: 'issue_reported', note: 'I can’t make it:' });
});

// ── Review of 2a7b95d45 ──
const seed = (page, ev) => page.addInitScript((e) => {
  localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
  localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
}, ev);
const CUE = { id: 'cue-food', time: '17:00', segment: 'Food arrives', vendorId: 'v-cat', vendorName: 'Harvest Table Catering' };

test('G6-C5: in the depth look the day’s moments have Call and Text', async ({ page }) => {
  await pinToday(page, '2026-12-19');
  await bootNeu(page, { ...EV, date: '2026-12-19', startTime: '8:00 AM', startTimeSource: 'host', ros: [
    { id: 'cue-a', time: '08:00', segment: 'Set the tables', vendorId: 'v-cat', vendorName: 'Harvest Table Catering' }, CUE, { id: 'cue-c', time: '18:00', segment: 'Cake' }] });
  await goToStage(page, 'The Day');
  await expect(page.locator('[data-neu-live-day] [data-cue-contact] a[data-contact="call"]').first()).toBeVisible();
  await expect(page.locator('[data-neu-live-day] [data-cue-contact] a[data-contact="text"]').first()).toBeVisible();
});

test('N1: on a wide screen no unnamed second pair of keys floats under the Done key', async ({ page }) => {
  await page.setViewportSize({ width: 1194, height: 834 });
  await pinToday(page, '2026-12-19');
  const two = [EV.vendors[0], { id: 'v-dj', name: 'Night Owl DJ', category: 'DJ', status: 'Confirmed', phone: '(410) 555-0199' }];
  const ros = [{ id: 'cue-a', time: '17:00', segment: 'Food arrives', vendorId: 'v-cat' }, { id: 'cue-b', time: '18:00', segment: 'Music starts', vendorId: 'v-dj' }, { id: 'cue-c', time: '19:00', segment: 'Dancing', vendorId: 'v-dj' }];
  await bootNeu(page, { ...EV, date: '2026-12-19', startTime: '8:00 AM', startTimeSource: 'host', vendors: two, ros });
  await goToStage(page, 'The Day');
  const keys = page.locator('[data-neu-live-day] [data-cue-contact]:visible');
  await expect(keys).toHaveCount(1);   // the moment that is on; the rows below are not shown here, so neither are their keys
  const on = (await page.locator('[data-neu-live-name]').textContent()).includes('Food') ? 'Harvest Table Catering' : 'Night Owl DJ';
  await expect(keys).toHaveAccessibleName(on);
});

test('5.10: the vendor page says the time’s own word and when it ends', async ({ page }) => {
  await page.route(`${API}/api/public/vendor-brief/${CODE}`, (r) => r.fulfill({ status: 200, json: { ok: true, brief: {
    vendorId: 'v1', vendorName: 'Sweet Flour', category: 'Bakery', eventName: 'Dana’s 50th', eventDate: dateIn(30), venue: 'Oak Hall', ros: [], hostName: 'Robin',
    arrivalTime: '14:00', startTime: '18:00', endTime: '21:00' } } }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('?vendor=' + CODE);
  await expect(page.locator('[data-brief="time-word"]')).toHaveText('Pickup or delivery');
  await expect(page.locator('[data-brief="when"]')).toContainText('9:00 PM');
});

test('F14: the send key says what is missing', async ({ page }) => {
  await page.route(`${API}/api/public/vendor-brief/${CODE}`, (r) => r.fulfill({ status: 200, json: { ok: true, brief: {
    vendorId: 'v1', vendorName: 'Harvest Table Catering', category: 'Catering', eventName: 'Dana’s 50th', eventDate: dateIn(30), ros: [], hostName: 'Robin' } } }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('?vendor=' + CODE);
  await page.getByRole('button', { name: 'Ask a question' }).click();
  await expect(page.locator('[data-brief="send-missing"]')).toHaveText('Type your question first.');
});

test('5.T: the pickup spot is on the saved row, and the kind is said once', async ({ page }) => {
  await seed(page, { id: 'c-ride', name: 'Charleston', type: 'Couples Trip', date: dateIn(90), endDate: dateIn(94), isDestination: true, venueCity: 'Charleston', venueState: 'SC',
    guestMode: 'count', guestEstimate: 2, guestCountSource: 'host', guests: [], vendors: [] });
  await page.goto('./?neu=1'); await settled(page);
  if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
  await openSectionByName(page, 'Bookings');
  const arr = page.locator('[data-trip-arrangements]').first();
  await arr.locator('[data-arr-add="ground"]').click();
  await arr.getByLabel('What kind of ride').selectOption('rideshare');
  await arr.getByLabel('Pickup spot').fill('Curb B');
  await arr.locator('[data-arr-save="ground"]').click();
  const rows = arr.locator('[data-part-rows="ground"]');
  await expect(rows).toContainText('Curb B');
  expect((await rows.innerText()).match(/Rideshare or taxi/g)).toHaveLength(1);
});

const endSaved = (page) => expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].endTime));
const DAY = { ...EV, id: 'cust-end', date: quietDateIn(40), startTime: '18:00', startTimeSource: 'host', venue: 'Oak Hall', venueKind: 'venue' };
for (const look of ['?elegant=1', '?elegant=1&neu=1']) {
  test(`5.10: the end time is asked and kept on Date & time (${look})`, async ({ page }) => {
    await seed(page, DAY);
    await page.goto(look + '&parts=new'); await settled(page);
    if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
    // Date & time's doors: the depth look's wide rail, the board's chip where there is one, else Space's Dates row.
    const rail = page.getByRole('button', { name: /^Date & time ,/ }).first();
    const chip = page.locator('button.chip', { hasText: /^Date & time$/ }).first();
    if (await rail.isVisible().catch(() => false)) await rail.click();
    else if (await chip.isVisible().catch(() => false)) await chip.click();
    else {
      await openSectionByName(page, 'Space, seats & helpers', { settle: 700 });
      await page.locator('[data-parts-kit="space"] [data-row="dates"]').click();
    }
    // The depth look asks it in a row and a sheet (phones) or in the date editor's own field (wider screens).
    const row = page.locator('[data-dt-row="ends"]:visible').first();
    const field = page.getByLabel('When it ends').first();
    await expect(row.or(field).first()).toBeVisible();
    if (await row.isVisible()) {
      await row.click();
      await page.locator('[data-dt-hour="9"]').click();
      await page.locator('[data-dt-ampm="pm"]').click();
      await page.locator('[data-dt-commit]').click();
    } else await field.fill('21:00');
    await endSaved(page).toBe('21:00');
  });
}

// A vendor already told: the plan moved since (60 people then, 70 now; or a new day).
const TOLD = (toldWas) => ({ ...EV, id: 'cust-told', date: dateIn(40), startTime: '18:00', startTimeSource: 'host', guestEstimate: 70,
  vendors: [{ ...EV.vendors[0], markedSentAt: '2026-12-01', arrivalTime: '14:00', toldWas: { date: dateIn(40), start: '18:00', end: '', venue: '', guests: 70, arrival: '14:00', ...toldWas } }] });
const card = async (page) => {
  await page.goto('?elegant=1'); await settled(page); await openVendorCards(page); await settled(page);
  return page.locator('.vcard', { hasText: 'Harvest Table Catering' }).first();
};
const stillHeld = (page) => page.evaluate(() => !!JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].vendors[0].toldWas);

test('F4: a new guest count keeps them confirmed and says to check with them', async ({ page }) => {
  await seed(page, TOLD({ guests: 60 }));
  const c = await card(page);
  await expect(c.locator('.vc-chip')).toHaveText('Check with them');
  await expect(c.locator('[data-vaction="booking"]')).toContainText('Locked in');   // the confirmed pill's words
});

test('F5: opening Mail does not count as telling them; "Mark it sent" does', async ({ page }) => {
  await seed(page, TOLD({ date: dateIn(33) }));
  const c = await card(page);
  await c.evaluate((n) => n.click());
  await c.getByRole('button', { name: 'Draft a note instead', exact: true }).click();
  const sheet = page.locator('.sheet').last();
  await expect(sheet.getByLabel('Edit the draft')).toHaveValue(/Date: it was /);
  await sheet.locator('[data-draft-mail]').click();   // opening Mail is not sending
  expect(await stillHeld(page)).toBe(true);
  await sheet.getByRole('button', { name: 'Mark it sent — I sent it myself' }).click();
  await expect.poll(() => stillHeld(page)).toBe(false);
});

test('a link to a paid, settled vendor opens the fold and shows their card', async ({ page }) => {
  await seed(page, { ...EV, id: 'cust-fold', totalBudget: 2000, vendors: [{ id: 'v-cat', name: 'Harvest Table Catering', category: 'Balloons', isInformal: true, status: 'Confirmed', cost: 900,
    depositAmt: 900, depositPaid: true, amountPaid: 900, balancePaid: true, phone: '(410) 555-0142', email: 'x@example.com' }] });
  await page.goto('?elegant=1'); await settled(page);
  // First the fold as it rests: their card is behind it.
  await openVendorCards(page); await settled(page);
  await expect(page.locator('.fold-btn', { hasText: /1 settled/ })).toBeVisible();
  await expect(page.locator('.vcard', { hasText: 'Harvest Table Catering' })).toHaveCount(0);
  await page.goto('?elegant=1'); await settled(page);
  // Her money's own row for that vendor ("Balloons $900", under Where you stand) is the link.
  await goToStage(page, 'Your plan'); await settled(page);
  await page.locator('[data-bop-part="Balloons"]:visible').first().click();
  const card = page.locator('.vcard', { hasText: 'Harvest Table Catering' }).first();
  await expect(card).toBeVisible();
  await expect(page.locator('.fold-btn', { hasText: /settled/ })).toContainText('▾');
});

test('Undo puts a vendor with a change still waiting back exactly as they were', async ({ page }) => {
  const plan = TOLD({ date: dateIn(33), end: '20:00' });
  plan.endTime = '20:00';
  plan.vendors[0].changedAt = '2026-12-01T00:00:00.000Z';
  await seed(page, plan);
  await page.goto('?elegant=1&parts=new'); await settled(page);
  const vendor = () => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].vendors[0]);
  const before = await vendor();
  const chip = page.locator('button.chip', { hasText: /^Date & time$/ }).first();
  if (await chip.isVisible().catch(() => false)) await chip.click();
  else { await openSectionByName(page, 'Space, seats & helpers', { settle: 700 }); await page.locator('[data-parts-kit="space"] [data-row="dates"]').click(); }
  await page.getByLabel('When it ends').first().fill('21:00');
  await expect.poll(async () => (await vendor()).changedAt).not.toBe(before.changedAt);
  await page.getByRole('button', { name: 'Undo', exact: true }).first().click();
  await expect.poll(vendor).toEqual(before);
});

test('confirming them again clears "Check with them", and Undo brings it back', async ({ page }) => {
  await seed(page, TOLD({ guests: 60 }));
  const c = await card(page);
  await expect(c.locator('.vc-chip')).toHaveText('Check with them');
  await c.locator('[data-vaction="booking"]').click();   // the ladder is folded behind the status key
  await c.locator('.vc-statuspick').getByRole('button', { name: /^Locked in/ }).click();
  await expect(page.locator('.vcard', { hasText: 'Harvest Table Catering' }).locator('.vc-chip', { hasText: 'Check with them' })).toHaveCount(0);
  await expect.poll(() => stillHeld(page)).toBe(false);
  await page.getByRole('button', { name: 'Undo', exact: true }).first().click();
  await expect.poll(() => stillHeld(page)).toBe(true);
});
