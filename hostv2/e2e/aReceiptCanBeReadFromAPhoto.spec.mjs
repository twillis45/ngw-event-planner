// ─── A RECEIPT CAN BE READ FROM A PHOTO (owner approved a real parse, 12/8/2026) ─
// On "Add the receipt total", "Read from a photo" sends a shrunk copy of the photo
// to the server, where a model reads it. What comes back is a DRAFT: it fills the
// total where she has not typed, says in one line that a model read it and she
// checks it, and lists what the photo showed, read-only. Save still reads the
// Total field, so a total she edits is the total saved. When the photo can't be
// read, or the app is offline, one plain sentence says why and the typed flow is
// untouched. The parse route is mocked (page.route, a made-up receipt); no real
// network, no real model. The photo is KEPT with the receipt unless she turns that off:
// a thumbnail with "Kept with this receipt" and Remove photo; the receipt holds only the
// photo's path; a photo that can't be kept says why and the receipt saves without it.
// Own viewports: 390x844 (the sheet) and 1194x834 (the
// iPad's pane). Demo data; nothing sent.
import { test, expect, settled, openSectionByName, quietDateIn, contrastOf, layoutSettled } from './fixtures.mjs';

const PLAN = { id: 'receipt-photo', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707',
  sourcing: 'butcher' };

// A made-up receipt, as the server returns it after its own checks.
const READ = { ok: true, disclaimer: 'Read from your photo by a model. Check every figure against the receipt before you save.',
  receipt: { store: 'Made-up Market', date: '2026-12-05', subtotal: 52.1, tax: 3.3, total: 55.4, lines_truncated: false, checks_out: true,
    lines: [{ name: 'Chicken wings', qty: 2, amount: 24 }, { name: 'Tortilla chips', qty: null, amount: 4.5 }] } };
// A 1x1 PNG: the page shrinks it to a JPEG before sending.
const PHOTO = { name: 'receipt.png', mimeType: 'image/png',
  buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64') };

const boot = async (page, size = { width: 390, height: 844 }) => {
  await page.setViewportSize(size);
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&parts=new&shell=new');
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  const sheet = page.locator('.sheet[role="dialog"]').last();
  await sheet.locator('[data-store-pick] .store-line').click();
  await sheet.locator('.store-menu [role="menuitemradio"]', { hasText: 'Butcher' }).first().click();
  await sheet.locator('[data-run-done]').click();
  await sheet.locator('[data-run-fold] [data-run-receipt]').click();
  return page.locator('[data-receipt-sheet]');
};
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const tap44 = async (loc) => { await layoutSettled(loc.page()); const b = await loc.boundingBox(); expect(b.height).toBeGreaterThanOrEqual(44); expect(b.width).toBeGreaterThanOrEqual(44); };
const reads = async (loc) => { const c = await contrastOf(loc); expect(c.ratio, JSON.stringify(c)).toBeGreaterThanOrEqual(c.need); };
// Answers the parse route; collects what was sent.
// The status route says whether the server can read a photo; the button shows only on a yes.
const mockStatus = (page, receiptParse = true) => page.route('**/api/ai/status', (route) => route.fulfill({ status: 200, json: { ok: true, receipt_parse: receiptParse } }));
const mockParse = async (page, answer) => {
  await mockStatus(page);
  await mockKeep(page);                                   // the keep routes answer too, unless a test replaces them
  const sent = [];
  await page.route('**/api/ai/parse-receipt', async (route) => {
    sent.push(JSON.parse(route.request().postData() || '{}'));
    await answer(route);
  });
  return sent;
};
// The keep routes: what the server would answer for a saved plan.
const KEPT = 'receipts/receipt-photo/00000000-0000-4000-8000-0000000000aa.jpg';
const mockKeep = async (page, { post = (route) => route.fulfill({ status: 200, json: { ok: true, path: KEPT, bytes: 1234 } }) } = {}) => {
  const seen = { posts: [], deletes: [], urls: 0 };
  await page.route('**/api/events/*/receipt-photos**', async (route) => {
    const req = route.request();
    if (req.method() === 'POST') { seen.posts.push({ type: req.headers()['content-type'], body: req.postDataBuffer() }); return post(route); }
    if (req.method() === 'DELETE') { seen.deletes.push(new URL(req.url()).searchParams.get('path')); return route.fulfill({ status: 200, json: { ok: true } }); }
    seen.urls += 1;
    return route.fulfill({ status: 200, json: { ok: true, url: 'https://e2e-mock.invalid/receipt-photo.png', expires_in: 300 } });
  });
  await page.route('https://e2e-mock.invalid/receipt-photo.png', (route) => route.fulfill({ status: 200, contentType: 'image/png', body: PHOTO.buffer }));
  return seen;
};
// Owner rule: nothing is read without a tap on a button that says so. The photo is chosen through the labeled button's own file chooser.
const give = async (page, button, file = PHOTO) => { const [fc] = await Promise.all([page.waitForEvent('filechooser'), button.click()]); await fc.setFiles(file); };
const photoInput = (rs) => rs.locator('[data-rs-photo] input[type="file"]');
const totalOf = (rs) => rs.getByLabel('Total on the receipt', { exact: true });

test('a photo fills the total, says a model read it, lists what it showed; her edit is what saves', async ({ page }) => {
  const sent = await mockParse(page, (route) => route.fulfill({ status: 200, json: READ }));
  const kept = await mockKeep(page);
  const rs = await boot(page);
  const act = rs.locator('[data-rs-read]');
  await expect(act).toHaveText('Read from a photo');
  await expect(act).not.toHaveClass(/\bcta\b/);          // only Save receipt is lit
  await expect(rs.locator('.cta')).toHaveCount(1);
  await tap44(act); await reads(act);
  // Said before the first photo goes anywhere (B1): where it goes, and that we keep it only if she does.
  const fine = rs.locator('[data-rs-photo-fine]');
  await expect(fine).toContainText('Reading sends the photo to Anthropic, the company behind the reader.');
  await expect(fine).toContainText('We don’t keep it unless you keep it with this receipt.');
  await expect(fine).toContainText('nothing saves until you tap Save receipt.');
  await reads(fine);
  await expect(totalOf(rs)).toHaveValue('');

  await give(page, rs.locator('[data-rs-read]'));
  const note = rs.locator('[data-rs-read-note]');
  await expect(note).toHaveText('Read from your photo by a model. Check it against the receipt.');
  await reads(note);
  await expect(totalOf(rs)).toHaveValue('55.40');
  // What went out: one JPEG, in the JSON, nothing else about her plan.
  expect(sent).toHaveLength(1);
  expect(Object.keys(sent[0]).sort()).toEqual(['image_base64', 'media_type']);
  expect(sent[0].media_type).toBe('image/jpeg');
  expect(Buffer.from(sent[0].image_base64, 'base64').subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))).toBe(true);
  // Her store run was chosen by her; the photo's store does not replace it.
  await expect(rs).toHaveAttribute('aria-label', 'Butcher receipt');
  await expect(rs.getByLabel('Store on the receipt', { exact: true })).toHaveValue('Butcher');
  // What the photo showed: read-only, to check against; not assigned to her lines.
  const seen = rs.locator('[data-rs-seen]');
  await expect(seen.locator('[data-rs-seen-line]')).toHaveCount(2);
  await expect(seen).toContainText('Chicken wings');
  await expect(seen).toContainText('$24');
  await expect(seen.locator('[data-rs-seen-total]')).toContainText('$55.40');
  await expect(seen.locator('input, button')).toHaveCount(0);
  expect((await stored(page)).foodReceipts || []).toEqual([]);      // reading saved nothing
  // The photo is kept with the receipt, by default: a thumbnail, said plainly, with Remove photo.
  const keptRow = rs.locator('[data-rs-photo-kept]');
  await expect(keptRow).toContainText('Kept with this receipt');
  await expect(keptRow).toContainText('Only the people hosting this plan can see it.');
  await expect(keptRow.locator('[data-rs-thumb] img')).toBeVisible();
  await tap44(keptRow.locator('[data-rs-thumb]')); await tap44(keptRow.locator('[data-rs-photo-remove]'));
  await reads(keptRow.locator('b'));
  expect(kept.posts).toHaveLength(1);
  expect(kept.posts[0].type).toBe('image/jpeg');
  expect(kept.posts[0].body.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))).toBe(true);   // the shrunk JPEG, not the original
  expect(kept.posts[0].body.length).toBeLessThan(200_000);
  await keptRow.locator('[data-rs-thumb]').click();                 // tap to view larger
  await expect(page.locator('.pv-img').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.pv-img')).toHaveCount(0);

  // She edits the total: the edit is what saves, not the reading.
  await totalOf(rs).fill('52.5');
  await rs.getByRole('button', { name: 'Save receipt', exact: true }).click();
  await expect(page.locator('.toast')).toContainText('Receipt $52.50 saved');
  const ev = await stored(page);
  expect(ev.foodReceipts).toHaveLength(1);
  expect(ev.foodReceipts[0]).toMatchObject({ store: 'Butcher', total: 52.5, notForParty: 0, photo: KEPT });   // a path, not bytes
  expect(JSON.stringify(ev)).not.toContain('55.4');                  // the raw reading is nowhere in the plan
  expect(JSON.stringify(ev)).not.toContain('Made-up Market');
  expect(JSON.stringify(ev)).not.toContain('image_base64');
});

test('the choice before upload: turned off, the photo is read and not kept', async ({ page }) => {
  await mockParse(page, (route) => route.fulfill({ status: 200, json: READ }));
  const kept = await mockKeep(page);
  const rs = await boot(page);
  const sw = rs.locator('[data-rs-keep-switch]');
  await expect(sw).toHaveAttribute('aria-checked', 'true');           // on by default
  await expect(sw).toContainText('Keep the photo with this receipt');
  await expect(rs.getByText(/private to the people hosting this plan/)).toBeVisible();
  await tap44(sw);
  await sw.click();
  await expect(sw).toHaveAttribute('aria-checked', 'false');
  await expect(rs.locator('[data-rs-keep-only]')).toHaveCount(0);     // nothing to keep
  await give(page, rs.locator('[data-rs-read]'));
  await expect(totalOf(rs)).toHaveValue('55.40');
  await expect(rs.locator('[data-rs-photo-kept]')).toHaveCount(0);
  expect(kept.posts).toHaveLength(0);                                 // nothing went up to be kept
  await rs.getByRole('button', { name: 'Save receipt', exact: true }).click();
  expect('photo' in (await stored(page)).foodReceipts[0]).toBe(false);
});

test('Keep a photo only: no read, the photo is kept, the typed total saves', async ({ page }) => {
  const sent = await mockParse(page, (route) => route.fulfill({ status: 200, json: READ }));
  const kept = await mockKeep(page);
  const rs = await boot(page);
  await give(page, rs.locator('[data-rs-keep-only]'));
  await expect(rs.locator('[data-rs-photo-kept]')).toContainText('Kept with this receipt');
  expect(sent).toHaveLength(0);                                       // a model never saw it
  expect(kept.posts).toHaveLength(1);
  await expect(totalOf(rs)).toHaveValue('');
  await expect(rs.locator('[data-rs-read-note]')).toHaveCount(0);
  await totalOf(rs).fill('41');
  await rs.getByRole('button', { name: 'Save receipt', exact: true }).click();
  expect((await stored(page)).foodReceipts[0]).toMatchObject({ total: 41, photo: KEPT });
});

test('Remove photo deletes the file and keeps the receipt', async ({ page }) => {
  await mockParse(page, (route) => route.fulfill({ status: 200, json: READ }));
  const kept = await mockKeep(page);
  const rs = await boot(page);
  await give(page, rs.locator('[data-rs-read]'));
  await expect(rs.locator('[data-rs-photo-kept]')).toBeVisible();
  await rs.locator('[data-rs-photo-remove]').click();
  await expect(rs.locator('[data-rs-photo-kept]')).toHaveCount(0);
  expect(kept.deletes).toEqual([KEPT]);                               // a photo never saved goes at once
  await expect(totalOf(rs)).toHaveValue('55.40');                     // the reading she checked stays
  await rs.getByRole('button', { name: 'Save receipt', exact: true }).click();
  const rec = (await stored(page)).foodReceipts[0];
  expect(rec.total).toBe(55.4);
  expect('photo' in rec).toBe(false);
});

test('a photo that can’t be kept says why; the read still works and the receipt saves without it', async ({ page }) => {
  await mockParse(page, (route) => route.fulfill({ status: 200, json: READ }));
  await mockKeep(page, { post: (route) => route.fulfill({ status: 409, json: { detail: 'Save this plan first. A receipt photo can only be kept with a saved plan.' } }) });
  const rs = await boot(page);
  await give(page, rs.locator('[data-rs-read]'));
  await expect(totalOf(rs)).toHaveValue('55.40');
  const err = rs.locator('[data-rs-keep-err]');
  await expect(err).toHaveText('Save this plan first. A receipt photo can only be kept with a saved plan. The receipt will save without the photo.');
  await reads(err);
  await expect(rs.locator('[data-rs-photo-kept]')).toHaveCount(0);
  await rs.getByRole('button', { name: 'Save receipt', exact: true }).click();
  const rec = (await stored(page)).foodReceipts[0];
  expect(rec.total).toBe(55.4);
  expect('photo' in rec).toBe(false);
});

test('Cancel on a draft throws away a photo that was never saved', async ({ page }) => {
  await mockParse(page, (route) => route.fulfill({ status: 200, json: READ }));
  const kept = await mockKeep(page);
  const rs = await boot(page, { width: 1194, height: 834 });          // the pane's own Cancel
  await give(page, rs.locator('[data-rs-read]'));
  await expect(rs.locator('[data-rs-photo-kept]')).toBeVisible();
  await rs.locator('[data-rs-bar]').getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect.poll(() => kept.deletes).toEqual([KEPT]);
  expect((await stored(page)).foodReceipts || []).toEqual([]);
});

test('a total she already typed is left alone', async ({ page }) => {
  await mockParse(page, (route) => route.fulfill({ status: 200, json: READ }));
  const rs = await boot(page);
  await totalOf(rs).fill('60');
  await give(page, rs.locator('[data-rs-read]'));
  await expect(rs.locator('[data-rs-read-note]')).toContainText('What you typed was left as it is');
  await expect(totalOf(rs)).toHaveValue('60');
  await expect(rs.locator('[data-rs-seen-total]')).toContainText('$55.40'); // the photo's, to compare
  await rs.getByRole('button', { name: 'Save receipt', exact: true }).click();
  expect((await stored(page)).foodReceipts[0].total).toBe(60);
});

test('a total typed while the photo is being read is kept', async ({ page }) => {
  let release;
  const gate = new Promise((r) => { release = r; });
  await mockParse(page, async (route) => { await gate; await route.fulfill({ status: 200, json: READ }); });
  const rs = await boot(page);
  await give(page, rs.locator('[data-rs-read]'));
  await expect(rs.locator('[data-rs-reading]')).toContainText('Reading your receipt…');
  await totalOf(rs).fill('48');
  release();
  await expect(rs.locator('[data-rs-read-note]')).toBeVisible();
  await expect(totalOf(rs)).toHaveValue('48');
});

test('reading can be cancelled, and the typed flow carries on', async ({ page }) => {
  let release;
  const gate = new Promise((r) => { release = r; });
  await mockParse(page, async (route) => { await gate; await route.fulfill({ status: 200, json: READ }).catch(() => {}); });
  const rs = await boot(page);
  await give(page, rs.locator('[data-rs-read]'));
  const reading = rs.locator('[data-rs-reading]');
  await expect(reading).toContainText('Reading your receipt…');
  const stop = reading.getByRole('button', { name: 'Cancel reading', exact: true });
  await tap44(stop);
  await stop.click();
  await expect(reading).toHaveCount(0);
  await expect(rs.locator('[data-rs-read]')).toBeVisible();
  release();
  await page.waitForTimeout(300);
  await expect(totalOf(rs)).toHaveValue('');                         // a late answer fills nothing
  await expect(rs.locator('[data-rs-read-note]')).toHaveCount(0);
  await totalOf(rs).fill('40');
  await rs.getByRole('button', { name: 'Save receipt', exact: true }).click();
  expect((await stored(page)).foodReceipts[0].total).toBe(40);
});

test('a photo it cannot read says why in one sentence and leaves the typed flow alone', async ({ page }) => {
  const reason = 'We couldn\'t find a clear total on that photo. Try again with the total line in view, or type the total.';
  await mockParse(page, (route) => route.fulfill({ status: 422, json: { reason } }));
  const rs = await boot(page);
  await give(page, rs.locator('[data-rs-read]'));
  const err = rs.locator('[data-rs-read-err]');
  await expect(err).toHaveText(reason);
  await reads(err);
  await expect(rs.locator('[data-rs-read-note]')).toHaveCount(0);
  await expect(rs.locator('[data-rs-seen]')).toHaveCount(0);
  await expect(totalOf(rs)).toHaveValue('');
  await expect(rs.locator('[data-rs-read]')).toBeVisible();          // she can try another
  await totalOf(rs).fill('40');
  await rs.getByRole('button', { name: 'Save receipt', exact: true }).click();
  const ev = await stored(page);
  expect(ev.foodReceipts[0].total).toBe(40);
});

test('no key on the server, and offline, each say so plainly', async ({ page }) => {
  let mode = 'nokey';
  await mockParse(page, (route) => (mode === 'nokey'
    ? route.fulfill({ status: 503, json: { reason: 'Reading a receipt from a photo isn\'t turned on yet. Type the total instead.' } })
    : route.abort('failed')));
  const rs = await boot(page);
  await give(page, rs.locator('[data-rs-read]'));
  await expect(rs.locator('[data-rs-read-err]')).toHaveText('Reading a receipt from a photo isn\'t turned on yet. Type the total instead.');
  mode = 'offline';
  await give(page, rs.locator('[data-rs-read]'));
  await expect(rs.locator('[data-rs-read-err]')).toHaveText('We couldn’t reach the reader. Check your connection, or type the total.');
  await totalOf(rs).fill('33.10');
  await expect(rs.getByRole('button', { name: 'Save receipt', exact: true })).toBeEnabled();
});

test('a reply that is not a clean reading fills nothing', async ({ page }) => {
  await mockParse(page, (route) => route.fulfill({ status: 200, json: { ok: true, receipt: { total: -4, lines: [] } } }));
  const rs = await boot(page);
  await give(page, rs.locator('[data-rs-read]'));
  await expect(rs.locator('[data-rs-read-err]')).toContainText('couldn’t read a total');
  await expect(totalOf(rs)).toHaveValue('');
});

test('the total on the photo sits beside her total, and a difference is said in words', async ({ page }) => {
  await mockParse(page, (route) => route.fulfill({ status: 200, json: READ }));
  const rs = await boot(page);
  await totalOf(rs).fill('60');
  await give(page, rs.locator('[data-rs-read]'));
  const line = rs.locator('[data-rs-photo-total]');
  await expect(line).toContainText('Total on the photo $55.40');
  await expect(line).toHaveAttribute('data-state', 'differs');
  await expect(line).toContainText('This doesn’t match the total you typed.');   // words, not only a style
  await reads(line);
  await totalOf(rs).fill('55.4');
  await expect(line).toHaveAttribute('data-state', 'same');
  await expect(line).toContainText('Matches the total you typed.');
  await totalOf(rs).fill('');
  await expect(line).toHaveAttribute('data-state', 'blank');
  await expect(line).toContainText('Total on the photo $55.40');
  await expect(rs.locator('[data-rs-check-note]')).toHaveCount(0);   // the server said the figures add up
});

test('figures that do not add up are flagged in words', async ({ page }) => {
  await mockParse(page, (route) => route.fulfill({ status: 200, json: { ...READ, receipt: { ...READ.receipt, checks_out: false } } }));
  const rs = await boot(page);
  await give(page, rs.locator('[data-rs-read]'));
  const note = rs.locator('[data-rs-check-note]');
  await expect(note).toContainText('The lines and totals on this photo don’t add up');
  await reads(note);
});

test('when the server cannot read photos, the button is gone and a photo can still be kept', async ({ page }) => {
  const sent = await mockParse(page, (route) => route.fulfill({ status: 200, json: READ }));
  await mockStatus(page, false);                          // registered last, so it answers
  const kept = await mockKeep(page);
  const rs = await boot(page);
  await expect(rs.locator('[data-rs-photo]')).toBeVisible();
  await expect(rs.locator('[data-rs-read]')).toHaveCount(0);
  await expect(rs.locator('[data-rs-keep-switch]')).toHaveCount(0);
  await expect(rs.getByText(/Anthropic/)).toHaveCount(0);           // nothing is sent anywhere, so nothing to disclose
  const keep = rs.locator('[data-rs-keep-only]');
  await expect(keep).toHaveText('Keep a photo');
  await give(page, keep);
  await expect(rs.locator('[data-rs-photo-kept]')).toContainText('Kept with this receipt');
  expect(sent).toHaveLength(0);
  expect(kept.posts).toHaveLength(1);
});

test('the keep upload attaches the photo even when the read fails', async ({ page }) => {
  await mockParse(page, (route) => route.fulfill({ status: 422, json: { reason: 'We couldn\'t find a clear total on that photo. Try again with the total line in view, or type the total.' } }));
  const rs = await boot(page);
  await give(page, rs.locator('[data-rs-read]'));
  await expect(rs.locator('[data-rs-read-err]')).toBeVisible();
  await expect(rs.locator('[data-rs-photo-kept]')).toContainText('Kept with this receipt');
});

test('1194 iPad: the action sits in the pane, opens a file picker (no camera), 44px', async ({ page }) => {
  await mockParse(page, (route) => route.fulfill({ status: 200, json: READ }));
  const rs = await boot(page, { width: 1194, height: 834 });
  await expect(rs).toHaveAttribute('data-rs-pane', 'true');
  const input = photoInput(rs);
  await expect(input).not.toHaveAttribute('capture', /.*/);
  const act = rs.locator('[data-rs-read]');
  await tap44(act); await reads(act);
  await give(page, act);
  await expect(totalOf(rs)).toHaveValue('55.40');
  await expect(rs.locator('[data-rs-read-note]')).toBeVisible();
});

test('390 phone: the photo input accepts any image and does not force the camera', async ({ page }) => {
  await mockParse(page, (route) => route.fulfill({ status: 200, json: READ }));
  const rs = await boot(page);
  await expect(photoInput(rs)).not.toHaveAttribute('capture', /.*/);   // she can pick a photo she already took
  await expect(photoInput(rs)).toHaveAttribute('accept', 'image/*');
});
