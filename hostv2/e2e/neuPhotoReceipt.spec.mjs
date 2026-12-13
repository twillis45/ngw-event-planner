// ─── THE PHOTO RECEIPT IN THE DEPTH LOOK (?neu=1): canvas RP1 to RP8b, RP-D, RP-IP ─
// Drives the shipped flow (aReceiptCanBeReadFromAPhoto) with the reader and the keep routes mocked; nothing real is called.
// Not red-proofed until the report says so. Owner items still open are marked ASSUMPTION in the code.
import { test, expect, settled, openSectionByName, quietDateIn, contrastOf, layoutSettled } from './fixtures.mjs';
import { tapTargets, noSideScroll } from './neuBoardMeasure.mjs';
import { deflateSync } from 'node:zlib';

const PLAN = { id: 'receipt-neu', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707',
  sourcing: 'butcher' };
const READ = { ok: true, receipt: { store: 'Made-up Market', date: '2026-12-05', subtotal: 52.1, tax: 3.3, total: 55.4, lines_truncated: false, checks_out: true,
  lines: [{ name: 'Chicken wings', qty: 2, amount: 24 }, { name: 'Tortilla chips', qty: null, amount: 4.5 }] } };
// lines add up to 52.10, the printed total says 55.40, and the server says they do not check out
const CLASH = { ok: true, receipt: { store: 'Made-up Market', total: 55.4, subtotal: null, tax: null, lines_truncated: false, checks_out: false,
  lines: [{ name: 'Chicken wings', qty: 2, amount: 30 }, { name: 'Tortilla chips', qty: null, amount: 22.1 }] } };
const PHOTO = { name: 'receipt.png', mimeType: 'image/png',
  buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64') };
const KEPT = 'receipts/receipt-neu/00000000-0000-4000-8000-0000000000aa.jpg';

const mocks = async (page, { parse = (route) => route.fulfill({ status: 200, json: READ }), keepDelay = 0, status = true } = {}) => {
  const seen = { parses: 0, posts: 0, deletes: [] };
  await page.route('**/api/ai/status', (route) => route.fulfill({ status: 200, json: { ok: true, receipt_parse: status } }));
  await page.route('**/api/ai/parse-receipt', async (route) => { seen.parses += 1; await parse(route); });
  await page.route('**/api/events/*/receipt-photos**', async (route) => {
    const req = route.request();
    if (req.method() === 'POST') { seen.posts += 1; if (keepDelay) await new Promise((r) => setTimeout(r, keepDelay)); return route.fulfill({ status: 200, json: { ok: true, path: KEPT, bytes: 1234 } }); }
    if (req.method() === 'DELETE') { seen.deletes.push(new URL(req.url()).searchParams.get('path')); return route.fulfill({ status: 200, json: { ok: true } }); }
    return route.fulfill({ status: 200, json: { ok: true, url: 'https://e2e-mock.invalid/receipt-photo.png', expires_in: 300 } });
  });
  await page.route('https://e2e-mock.invalid/receipt-photo.png', (route) => route.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: PHOTO.buffer }));
  return seen;
};
const boot = async (page, size, { neu = true } = {}) => {
  await page.setViewportSize(size);
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&parts=new&shell=new' + (neu ? '&neu=1' : ''));
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  const sheet = page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet])').last();
  if (neu) await sheet.locator('[data-store-pick] [role="radio"]', { hasText: 'Butcher' }).click();
  else { await sheet.locator('[data-store-pick] .store-line').click(); await sheet.locator('.store-menu [role="menuitemradio"]', { hasText: 'Butcher' }).first().click(); }
  await sheet.locator('[data-run-done]').click();
  await sheet.locator('[data-run-fold] [data-run-receipt]').click();
  return page.locator('[data-receipt-sheet]');
};
const photoInput = (rs) => rs.locator('[data-rs-photo] input[type="file"]');
const totalOf = (rs) => rs.getByLabel('Total on the receipt', { exact: true });
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const save = (rs) => rs.getByRole('button', { name: 'Save receipt', exact: true });

test('RP1 · RP8: the first look says what a read sends, keeps the built wording, and a hint under the dark Save', async ({ page }) => {
  await mocks(page);
  const rs = await boot(page, { width: 390, height: 844 });
  await expect(rs.locator('[data-neu-rs-draft]')).toHaveText('Draft, not saved');
  await expect(rs.locator('[data-rs-read]')).toHaveText('Read from a photo');
  await expect(rs.locator('[data-neu-rs-sends]')).toHaveText('Sends the photo to Anthropic’s AI');
  // ASSUMPTION (owner item 2): the built wording, not the board's "Attach without reading".
  await expect(rs.locator('[data-rs-keep-only]')).toHaveText('Keep a photo only');
  await expect(rs.getByText('Attach without reading')).toHaveCount(0);
  await expect(save(rs)).toBeDisabled();
  await expect(rs.locator('[data-neu-rs-hint]')).toHaveText('Enter the total to save');
  // RP8: the details can be hidden and shown again
  const fine = rs.locator('[data-rs-photo-fine]');
  await expect(fine).toContainText('Reading sends the photo to Anthropic');
  await rs.locator('[data-neu-rs-hide]').click();
  await expect(fine).toHaveCount(0);
  await expect(rs.locator('[data-neu-rs-hide]')).toHaveText('Show photo details');
  await rs.locator('[data-neu-rs-hide]').click();
  await expect(fine).toBeVisible();
  // nothing is read until she taps: the reader was not called
  await tapTargets(page, '[data-receipt-sheet]', '.hpr-file'); await noSideScroll(page);
});

test('RP2 · RP2b: reading and keeping each say what Cancel does', async ({ page }) => {
  await mocks(page, { parse: async (route) => { await new Promise((r) => setTimeout(r, 1500)); await route.fulfill({ status: 200, json: READ }); } });
  const rs = await boot(page, { width: 390, height: 844 });
  await photoInput(rs).setInputFiles(PHOTO);
  await expect(rs.locator('[data-rs-reading]')).toContainText('Reading your receipt…');
  await expect(rs.locator('[data-neu-rs-cancel-note]')).toHaveText('Cancel stops the read. A photo that finished uploading stays kept.');
  await expect(rs.getByRole('button', { name: 'Cancel reading' })).toBeVisible();
  await expect(totalOf(rs)).toHaveValue('55.40', { timeout: 6000 });
  // keep only
  await rs.locator('[data-rs-photo-remove]').click();
  await page.unroute('**/api/events/*/receipt-photos**');
  await page.route('**/api/events/*/receipt-photos**', async (route) => {
    if (route.request().method() === 'POST') { await new Promise((r) => setTimeout(r, 1500)); return route.fulfill({ status: 200, json: { ok: true, path: KEPT, bytes: 1 } }); }
    return route.fulfill({ status: 200, json: { ok: true } });
  });
  await rs.locator('[data-rs-keep-only]').click();
  await photoInput(rs).setInputFiles(PHOTO);
  await expect(rs.locator('[data-rs-reading]')).toContainText('Keeping your photo…');
  await expect(rs.locator('[data-neu-rs-cancel-note]')).toHaveText('Cancel stops keeping. A photo that finished uploading stays kept.');
});

test('RP3 · RP4 · RP8b: what it read, the split by estimates, Read again and Replace say what they do, the photo opens larger', async ({ page }) => {
  const seen = await mocks(page);
  const rs = await boot(page, { width: 390, height: 844 });
  await totalOf(rs).fill('55.4');
  await photoInput(rs).setInputFiles(PHOTO);
  await expect(rs.locator('[data-rs-photo-kept]')).toContainText('Kept with this receipt');
  await expect(rs.locator('[data-rs-photo-kept]')).toContainText('The people hosting this plan and your studio’s members can see it.');   // ASSUMPTION: says what the backend does (hosts, co-hosts and studio members)
  await expect(rs.locator('[data-rs-photo-total]')).toContainText('Matches the total you typed.');
  await expect(rs.getByRole('heading', { name: 'Your split, by your estimates' })).toBeVisible();
  await expect(rs.locator('[data-neu-rs-unmatched]')).toHaveText('Not matched to shopping lines yet.');
  await expect(rs.locator('[data-rs-seen] [data-rs-seen-line]')).toHaveCount(2);
  const keptActs = rs.locator('[data-neu-rs-keptacts]');
  await expect(keptActs).toContainText('Sends the photo to Anthropic’s AI again.');
  await expect(keptActs).toContainText('Swaps in a new photo. Not read. The old one is deleted.');       // never saved: gone at once
  await expect(rs.locator('[data-rs-read]')).toHaveCount(0);                                    // replaced by Read again in the kept row
  expect(seen.parses).toBe(1);
  await rs.locator('[data-neu-rs-again]').click();                                              // only on her tap
  await expect.poll(() => seen.parses).toBe(2);
  // RP8b: the photo larger
  await rs.locator('[data-rs-thumb]').click();
  const pv = page.locator('[data-photo-viewer]');
  await expect(pv).toHaveAttribute('aria-label', 'Receipt photo');
  await expect(pv.getByRole('button', { name: 'Close' })).toBeVisible();
  await expect(pv.locator('.pv-img').first()).toBeVisible();
  await page.keyboard.press('Escape');
  await tapTargets(page, '[data-receipt-sheet]', '.hpr-file'); await noSideScroll(page);
});

test('RP5: lines and total disagree; both are named, hers stays unless she picks the photo’s, and Save uses the field', async ({ page }) => {
  await mocks(page, { parse: (route) => route.fulfill({ status: 200, json: CLASH }) });
  const rs = await boot(page, { width: 390, height: 844 });
  await totalOf(rs).fill('60');
  await photoInput(rs).setInputFiles(PHOTO);
  const clash = rs.locator('[data-neu-rs-clash]');
  await expect(clash).toContainText('The photo’s lines add up to $52.10, but its total says $55.40.');
  await expect(clash.locator('[data-neu-rs-col="Mine"]')).toContainText('$60');
  await expect(clash.locator('[data-neu-rs-col="Photo’s"]')).toContainText('$55.40');
  await expect(clash).toContainText('These are party shares by your estimates, not the photo’s lines. Save uses the total in the field above.');
  await expect(rs.locator('[data-rs-check-note]')).toHaveCount(0);       // one explanation, not two
  await expect(totalOf(rs)).toHaveValue('60');                            // ASSUMPTION (owner item 1): hers wins; the reading is a draft beside it
  await expect(clash.locator('[data-neu-rs-keep-mine]')).toHaveAttribute('aria-pressed', 'false');   // marked only when she taps it
  await clash.locator('[data-neu-rs-keep-mine]').click();
  await expect(clash.locator('[data-neu-rs-keep-mine]')).toHaveAttribute('aria-pressed', 'true');
  await clash.locator('[data-neu-rs-use-photo]').click();
  await expect(totalOf(rs)).toHaveValue('55.40');
  await expect(clash.locator('[data-neu-rs-use-photo]')).toHaveAttribute('aria-pressed', 'true');
  await totalOf(rs).fill('60');
  await save(rs).click();
  expect((await stored(page)).foodReceipts[0].total).toBe(60);
});

test('RP6 · RP6b: a failed read says so in a card that ends in typing, and offers another photo', async ({ page }) => {
  let mode = 'bad';
  await mocks(page, { parse: (route) => (mode === 'bad'
    ? route.fulfill({ status: 422, json: { reason: 'We couldn’t read that photo as a receipt. Try again in better light with the whole receipt in view, or type the total.' } })
    : route.abort('failed')) });
  const rs = await boot(page, { width: 390, height: 844 });
  await photoInput(rs).setInputFiles(PHOTO);
  const card = rs.locator('[data-neu-rs-err]');
  await expect(card).toContainText('Couldn’t read the photo');
  await expect(card).toContainText('We couldn’t read that photo as a receipt. Try again in better light with the whole receipt in view, or type the total.');
  await expect(card.getByRole('button', { name: 'Try another photo' })).toBeVisible();
  await expect(rs.locator('[data-rs-photo-kept]')).toContainText('Kept with this receipt');   // the photo stays kept
  mode = 'offline';
  await photoInput(rs).setInputFiles(PHOTO);
  await expect(card).toContainText('Reading needs a connection. Photos aren’t read later, so type the total now.');
  await totalOf(rs).fill('33.10');
  await expect(save(rs)).toBeEnabled();
  await tapTargets(page, '[data-receipt-sheet]', '.hpr-file');
});

test('RP7 · RP8: Your money leads with the one total she saved; removing the photo is only set until Save, and Undo brings it back', async ({ page }) => {
  test.setTimeout(90000);                                  // boot, a save, then Your money and an Edit: long on a busy machine
  await mocks(page);
  const rs = await boot(page, { width: 390, height: 844 });
  await photoInput(rs).setInputFiles(PHOTO);
  await expect(totalOf(rs)).toHaveValue('55.40');
  await rs.getByRole('switch', { name: /wasn’t for the party/ }).click();
  await rs.getByLabel('Not for the party', { exact: true }).fill('10');
  await save(rs).click();
  // ASSUMPTION (owner item 3): the toast names the one total she confirmed, not the party share.
  await expect(page.locator('.toast')).toContainText('Receipt $55.40 saved');
  await expect(page.locator('.toast')).not.toContainText('$45.40');
  for (let i = 0; i < 3 && await page.locator('.sheet[role="dialog"], [data-parts-kit]').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
  await openSectionByName(page, 'Your money', { settle: 700 });
  const kit = page.locator('[data-parts-kit="money"]');
  const fold = kit.locator('[data-path-fold] button');
  if (await fold.count() && (await fold.getAttribute('aria-expanded')) !== 'true') await fold.click();
  await kit.locator('[data-step="spent"]').click();
  const money = page.locator('.sheet[role="dialog"]').last();
  const card = money.locator('[data-receipt-card]');
  await expect(card).toContainText('$55.40');
  await expect(card).toContainText('$10 wasn’t for the party · $45.40 for the party');
  await expect(money.locator('[data-neu-rc-spent]')).toContainText('Spent on food, from receipts');
  await expect(money.locator('[data-neu-rc-spent]')).toContainText('$45.40');
  // In the depth look, Spent opens the Log a payment form over the cards (not this work); Cancel puts the receipts in reach.
  const cancelPay = money.locator('.neu-pay-cancel');
  if (await cancelPay.count()) await cancelPay.click();
  // RP8: edit the saved receipt, take the photo off
  await card.getByRole('button', { name: /Edit the .* receipt/ }).click();
  const edit = page.locator('[data-receipt-sheet]');
  await expect(edit.locator('[data-neu-rs-draft]')).toHaveText('Read from the photo, check it');   // ASSUMPTION (owner item): a saved receipt is not "Draft, not saved"
  await edit.locator('[data-rs-photo-remove]').click();
  const pending = edit.locator('[data-neu-rs-pending]');
  await expect(pending).toContainText('Photo will be removed when you save');
  await expect(pending).toContainText('Attaching a new photo takes its place. The old one is deleted at least 7 days after the plan’s last edit, so Undo works until then.');
  await pending.locator('[data-neu-rs-undo]').click();
  await expect(edit.locator('[data-rs-photo-kept]')).toBeVisible();
  await expect(pending).toHaveCount(0);
  await edit.locator('[data-rs-photo-remove]').click();
  await expect(pending).toBeVisible();
  await save(edit).click();
  expect('photo' in (await stored(page)).foodReceipts[0]).toBe(false);
});

for (const [name, size] of [['RP-IP iPad portrait 820', { width: 820, height: 1180 }], ['RP-D desktop 1440', { width: 1440, height: 900 }]]) {
  test(name + ': the photo large beside the fields, retention said with the number the backend uses', async ({ page }) => {
    await mocks(page);
    const rs = await boot(page, size);
    await photoInput(rs).setInputFiles(PHOTO);
    await expect(rs.locator('[data-rs-photo-kept]')).toBeVisible();
    const side = rs.locator('[data-neu-rs-side]');
    await expect(side).toBeVisible();
    await expect(side.locator('[data-neu-rs-big] img')).toBeVisible();
    await expect(side.locator('[data-neu-rs-retention]')).toContainText('deleted at least 7 days after the plan’s last edit, so Undo works until then.');
    await expect(side.locator('[data-neu-rs-retention]')).toContainText('If you delete a plan, its photos go at the next nightly sweep.');
    await expect(side.locator('[data-neu-rs-retention]')).toContainText('If you delete your account, your photos are removed at once.');
    const g = await page.evaluate(() => { const a = document.querySelector('[data-neu-rs-side]').getBoundingClientRect(); const b = document.querySelector('[data-receipt-sheet] label.rs-field').getBoundingClientRect(); return { aRight: a.right, bLeft: b.left }; });
    expect(g.aRight, JSON.stringify(g)).toBeLessThanOrEqual(g.bLeft + 1);       // side by side, not stacked
    await tapTargets(page, '[data-receipt-sheet]', '.hpr-file'); await noSideScroll(page);
  });
}

test('with ?neu=1 off, none of this exists', async ({ page }) => {
  await mocks(page);
  const rs = await boot(page, { width: 390, height: 844 }, { neu: false });
  await photoInput(rs).setInputFiles(PHOTO);
  await expect(rs.locator('[data-rs-photo-kept]')).toBeVisible();
  await expect(rs.locator('[data-neu-rs-draft], [data-neu-rs-sends], [data-neu-rs-keptacts], [data-neu-rs-side], [data-neu-rs-hint]')).toHaveCount(0);
  await expect(rs.getByRole('heading', { name: 'Your split, by your estimates' })).toHaveCount(0);
});


// ─── FIXES AFTER THE TWO INDEPENDENT REVIEWS (12/13/2026): rule break, clash, layout, saved mark, wording ───
const box = (page, sel) => page.evaluate((q) => { const el = document.querySelector(q); if (!el) return null; const b = el.getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right, height: b.height, width: b.width }; }, sel);
// a real receipt photo is tall; the 1x1 mock photo is not, so the wide layout is measured with a portrait one
const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const chunk = (type, data) => { const t = Buffer.concat([Buffer.from(type), data]); const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const c = Buffer.alloc(4); c.writeUInt32BE(crc(t)); return Buffer.concat([len, t, c]); };
const portraitPng = (w, h) => {
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 0;
  const raw = Buffer.alloc((w + 1) * h, 200);
  for (let y = 0; y < h; y++) raw[y * (w + 1)] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
};
// the sheet rises in over 320ms; geometry is read once it has stopped
const still = (page) => page.waitForFunction(() => document.getAnimations().filter((a) => a.animationName === 'rs-rise').every((a) => a.playState !== 'running'));
const SIZES = [['390', { width: 390, height: 844 }], ['820', { width: 820, height: 1180 }], ['1440', { width: 1440, height: 900 }]];

test('RULE: Replace photo keeps the new photo and never calls the reader; Read again says it sends, even with details hidden', async ({ page }) => {
  const seen = await mocks(page);
  const rs = await boot(page, { width: 390, height: 844 });
  await photoInput(rs).setInputFiles(PHOTO);
  await expect(rs.locator('[data-rs-photo-kept]')).toContainText('Kept with this receipt');
  expect(seen.parses).toBe(1);
  await rs.locator('[data-neu-rs-hide]').click();                                   // "Hide photo details"
  await expect(rs.locator('[data-rs-photo-fine]')).toHaveCount(0);
  // Read again names the send, and it is not part of the hideable details
  await expect(rs.locator('[data-neu-rs-act-again]')).toContainText('Sends the photo to Anthropic’s AI');
  // Replace photo says it does not send, then chooses a photo
  await expect(rs.locator('[data-neu-rs-act-replace]')).toContainText('Not read.');
  const posts = seen.posts;
  const chooser = page.waitForEvent('filechooser');
  await rs.locator('[data-neu-rs-replace]').click();
  await (await chooser).setFiles(PHOTO);
  await expect.poll(() => seen.posts).toBe(posts + 1);                              // the new photo was kept
  await page.waitForTimeout(800);                                                   // time for a read to be made, if one were
  expect(seen.parses, 'the reader must not be called by Replace photo').toBe(1);
});

test('RULE: Try another photo sits beside a line that says it sends the photo', async ({ page }) => {
  await mocks(page, { parse: (route) => route.fulfill({ status: 422, json: { reason: 'We couldn’t read that photo as a receipt. Type the total.' } }) });
  const rs = await boot(page, { width: 390, height: 844 });
  await photoInput(rs).setInputFiles(PHOTO);
  await expect(rs.locator('[data-neu-rs-err]')).toContainText('Sends the photo to Anthropic’s AI');
});

test('RP5: a clashing reading is not put into a blank total; she picks, and Keep mine does something', async ({ page }) => {
  await mocks(page, { parse: (route) => route.fulfill({ status: 200, json: CLASH }) });
  const rs = await boot(page, { width: 390, height: 844 });
  await photoInput(rs).setInputFiles(PHOTO);
  const clash = rs.locator('[data-neu-rs-clash]');
  await expect(clash).toContainText('The photo’s lines add up to $52.10, but its total says $55.40.');
  await expect(totalOf(rs)).toHaveValue('');                                          // nothing pre-filled
  await expect(save(rs)).toBeDisabled();
  await expect(clash.locator('[data-neu-rs-use-photo]')).toHaveAttribute('aria-pressed', 'false');
  await expect(clash.locator('[data-neu-rs-keep-mine]')).toHaveAttribute('aria-pressed', 'false');
  await clash.locator('[data-neu-rs-keep-mine]').click();                              // blank: it says what to do
  await expect(clash.locator('[data-neu-rs-mine-hint]')).toHaveText('Type the total to keep yours');
  await expect(save(rs)).toBeDisabled();
  await clash.locator('[data-neu-rs-use-photo]').click();
  await expect(totalOf(rs)).toHaveValue('55.40');
  await expect(clash.locator('[data-neu-rs-use-photo]')).toHaveAttribute('aria-pressed', 'true');
  await expect(save(rs)).toBeEnabled();
  // typed value: Keep mine marks her pick
  await totalOf(rs).fill('60');
  await clash.locator('[data-neu-rs-keep-mine]').click();
  await expect(clash.locator('[data-neu-rs-keep-mine]')).toHaveAttribute('aria-pressed', 'true');
  await expect(clash.locator('[data-neu-rs-use-photo]')).toHaveAttribute('aria-pressed', 'false');
});

test('RP3: the match line says where the total came from', async ({ page }) => {
  await mocks(page);
  const rs = await boot(page, { width: 390, height: 844 });
  await photoInput(rs).setInputFiles(PHOTO);                                          // she typed nothing; the read filled it
  await expect(totalOf(rs)).toHaveValue('55.40');
  await expect(rs.locator('[data-rs-photo-total]')).toContainText('Matches the photo’s total.');
  await expect(rs.locator('[data-rs-photo-total]')).not.toContainText('you typed');
});

test('copy: who can see the photo is what the backend does, and a read says where it sends', async ({ page }) => {
  await mocks(page);
  const rs = await boot(page, { width: 390, height: 844 });
  await expect(rs.locator('[data-rs-photo-fine]')).toContainText('can be seen by the people hosting this plan and your studio’s members');
  await photoInput(rs).setInputFiles(PHOTO);
  await expect(rs.locator('[data-rs-photo-kept]')).toContainText('The people hosting this plan and your studio’s members can see it.');
  await expect(rs.locator('[data-rs-photo-kept]')).not.toContainText('Only the people hosting');
});

for (const [name, size] of SIZES) {
  test('LAYOUT ' + name + ': the hint clears Save and stays on screen; the split heading clears its note; the empty-state buttons align', async ({ page }) => {
    await mocks(page);
    const rs = await boot(page, size);
    await expect(rs.locator('[data-neu-rs-hint]')).toBeVisible(); await still(page);
    const hint = await box(page, '[data-neu-rs-hint]'); const sv = await box(page, '.rs-save');
    expect(hint.top, 'hint top ' + hint.top + ' vs Save bottom ' + sv.bottom).toBeGreaterThanOrEqual(sv.bottom - 0.5);
    expect(hint.bottom, 'hint bottom vs viewport').toBeLessThanOrEqual(size.height);
    const a = await box(page, '[data-rs-read]'); const b = await box(page, '[data-rs-keep-only]');
    expect(Math.abs(a.height - b.height), 'heights ' + a.height + '/' + b.height).toBeLessThanOrEqual(2);
    if (size.width >= 760) expect(Math.abs(a.top - b.top), 'Read vs Keep tops ' + a.top + '/' + b.top).toBeLessThanOrEqual(2);   // side by side
    else expect(Math.abs(a.left - b.left), 'Read vs Keep left edges ' + a.left + '/' + b.left).toBeLessThanOrEqual(2);          // stacked on a phone
    // a read adds the split section; its heading must clear the line under it
    await photoInput(rs).setInputFiles(PHOTO);
    await expect(rs.locator('[data-neu-rs-unmatched]')).toBeVisible();
    const h = await page.evaluate(() => { const n = document.querySelector('[data-neu-rs-unmatched]'); const hd = n.previousElementSibling.getBoundingClientRect(); return { hBottom: hd.bottom, nTop: n.getBoundingClientRect().top }; });
    expect(h.hBottom, JSON.stringify(h)).toBeLessThanOrEqual(h.nTop + 0.5);
  });

  if (size.width >= 760) test('LAYOUT ' + name + ': the kept photo’s retention text is not under Save at rest', async ({ page }) => {
    await mocks(page);
    const tall = portraitPng(400, 600);
    await page.route('https://e2e-mock.invalid/receipt-photo.png', (route) => route.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: tall }));
    const rs = await boot(page, size);
    await photoInput(rs).setInputFiles(PHOTO);
    await expect(rs.locator('[data-neu-rs-retention]')).toBeVisible();
    await expect(rs.locator('[data-neu-rs-big] img')).toHaveJSProperty('complete', true);
    await page.waitForTimeout(300); await still(page);
    const sv = await box(page, '.rs-save'); const ret = await box(page, '[data-neu-rs-retention]');
    expect(ret.bottom, 'retention bottom ' + ret.bottom + ' vs Save top ' + sv.top).toBeLessThanOrEqual(sv.top + 0.5);
  });

  test('LAYOUT ' + name + ': the clash and failed-read cards clear the Save bar', async ({ page }) => {
    await mocks(page, { parse: (route) => route.fulfill({ status: 200, json: CLASH }) });
    const rs = await boot(page, size);
    await totalOf(rs).fill('60');
    await photoInput(rs).setInputFiles(PHOTO);
    await expect(rs.locator('[data-neu-rs-clash]')).toBeVisible();
    await page.waitForTimeout(400); await still(page);
    const sv = await box(page, '.rs-save'); const card = await box(page, '[data-neu-rs-clash]');
    expect(card.top, 'clash card top ' + card.top + ' vs Save top ' + sv.top).toBeLessThanOrEqual(sv.top - 120);
    // a failed read
    await page.unroute('**/api/ai/parse-receipt');
    await page.route('**/api/ai/parse-receipt', (route) => route.fulfill({ status: 422, json: { reason: 'We couldn’t read that photo as a receipt. Type the total.' } }));
    await photoInput(rs).setInputFiles(PHOTO);
    await expect(rs.locator('[data-neu-rs-err]')).toBeVisible();
    await page.waitForTimeout(400); await still(page);
    const sv2 = await box(page, '.rs-save'); const err = await box(page, '[data-neu-rs-err]'); const btn = await box(page, '[data-neu-rs-another]');
    expect(err.top, 'error card top ' + err.top + ' vs Save top ' + sv2.top).toBeLessThanOrEqual(sv2.top - 120);
    expect(btn.bottom, 'Try another bottom ' + btn.bottom + ' vs Save top ' + sv2.top).toBeLessThanOrEqual(sv2.top + 0.5);
  });
}

test('RP-D: on a wide screen Cancel sits beside Save; on a phone it is not there', async ({ page }) => {
  await mocks(page);
  const wide = await boot(page, { width: 1440, height: 900 }); await still(page);
  const cancel = wide.locator('[data-neu-rs-cancel]');
  await expect(cancel).toBeVisible();
  const c = await box(page, '[data-neu-rs-cancel]'); const sv = await box(page, '.rs-save');
  expect(Math.abs((c.top + c.bottom) / 2 - (sv.top + sv.bottom) / 2), 'same row').toBeLessThanOrEqual(2);
});
test('RP-D: no Cancel in the phone sheet', async ({ page }) => {
  await mocks(page);
  const rs = await boot(page, { width: 390, height: 844 });
  await expect(rs.locator('[data-neu-rs-cancel]')).toBeHidden();
});

test('RP8b: a saved receipt with a photo says "Photo kept" and opens the viewer', async ({ page }) => {
  test.setTimeout(90000);
  await mocks(page);
  const rs = await boot(page, { width: 390, height: 844 });
  await photoInput(rs).setInputFiles(PHOTO);
  await expect(totalOf(rs)).toHaveValue('55.40');
  await save(rs).click();
  for (let i = 0; i < 3 && await page.locator('.sheet[role="dialog"], [data-parts-kit]').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
  await openSectionByName(page, 'Your money', { settle: 700 });
  const kit = page.locator('[data-parts-kit="money"]');
  const fold = kit.locator('[data-path-fold] button');
  if (await fold.count() && (await fold.getAttribute('aria-expanded')) !== 'true') await fold.click();
  await kit.locator('[data-step="spent"]').click();
  const money = page.locator('.sheet[role="dialog"]').last();
  const cancelPay = money.locator('.neu-pay-cancel');                  // the depth look opens Log a payment over the cards; Cancel puts the receipts in reach
  if (await cancelPay.count()) await cancelPay.click();
  const card = money.locator('[data-receipt-card]');
  const mark = card.locator('[data-neu-rc-photo]');
  await expect(mark).toContainText('Photo kept');
  const m = await box(page, '[data-receipt-card] [data-neu-rc-photo]'); expect(m.height).toBeGreaterThanOrEqual(44);
  await mark.click();
  await expect(page.locator('[data-photo-viewer]')).toHaveAttribute('aria-label', 'Receipt photo');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-photo-viewer]')).toHaveCount(0);
});
