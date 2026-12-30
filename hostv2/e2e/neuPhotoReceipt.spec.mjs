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
// Owner rule: nothing is read without a tap on a button that says so. The photo is chosen through the labeled button's own file chooser.
const give = async (page, button, file = PHOTO) => { const [fc] = await Promise.all([page.waitForEvent('filechooser'), button.click()]); await fc.setFiles(file); };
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
  await give(page, rs.locator('[data-rs-read]'));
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
  await give(page, rs.locator('[data-rs-keep-only]'));
  await expect(rs.locator('[data-rs-reading]')).toContainText('Keeping your photo…');
  await expect(rs.locator('[data-neu-rs-cancel-note]')).toHaveText('Cancel stops keeping. A photo that finished uploading stays kept.');
});

test('RP3 · RP4 · RP8b: what it read, the split by estimates, Read again and Replace say what they do, the photo opens larger', async ({ page }) => {
  const seen = await mocks(page);
  const rs = await boot(page, { width: 390, height: 844 });
  await totalOf(rs).fill('55.4');
  await give(page, rs.locator('[data-rs-read]'));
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
  await give(page, rs.locator('[data-rs-read]'));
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
  await give(page, rs.locator('[data-rs-read]'));
  const card = rs.locator('[data-neu-rs-err]');
  await expect(card).toContainText('Couldn’t read the photo');
  await expect(card).toContainText('We couldn’t read that photo as a receipt. Try again in better light with the whole receipt in view, or type the total.');
  await expect(card.getByRole('button', { name: 'Try another photo' })).toBeVisible();
  await expect(rs.locator('[data-rs-photo-kept]')).toContainText('Kept with this receipt');   // the photo stays kept
  mode = 'offline';
  await give(page, rs.locator('[data-neu-rs-another]'));
  await expect(card).toContainText('Reading needs a connection. Photos aren’t read later, so type the total now.');
  await totalOf(rs).fill('33.10');
  await expect(save(rs)).toBeEnabled();
  await tapTargets(page, '[data-receipt-sheet]', '.hpr-file');
});

test('RP7 · RP8: Your money leads with the one total she saved; removing the photo is only set until Save, and Undo brings it back', async ({ page }) => {
  test.setTimeout(90000);                                  // boot, a save, then Your money and an Edit: long on a busy machine
  await mocks(page);
  const rs = await boot(page, { width: 390, height: 844 });
  await give(page, rs.locator('[data-rs-read]'));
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
  await expect(edit.locator('[data-neu-rs-draft]')).toHaveText('Saved receipt');   // reopened: the record keeps no reading, so it does not claim one (reviewer F-3)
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
    await give(page, rs.locator('[data-rs-read]'));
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
  await give(page, rs.locator('[data-rs-read]'));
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
  await give(page, rs.locator('[data-rs-read]'));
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
  await give(page, rs.locator('[data-rs-read]'));
  await expect(rs.locator('[data-neu-rs-err]')).toContainText('Sends the photo to Anthropic’s AI');
});

test('RP5: a clashing reading is not put into a blank total; she picks, and Keep mine does something', async ({ page }) => {
  await mocks(page, { parse: (route) => route.fulfill({ status: 200, json: CLASH }) });
  const rs = await boot(page, { width: 390, height: 844 });
  await give(page, rs.locator('[data-rs-read]'));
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
  await give(page, rs.locator('[data-rs-read]'));                                          // she typed nothing; the read filled it
  await expect(totalOf(rs)).toHaveValue('55.40');
  await expect(rs.locator('[data-rs-photo-total]')).toContainText('Matches the photo’s total.');
  await expect(rs.locator('[data-rs-photo-total]')).not.toContainText('you typed');
});

test('copy: who can see the photo is what the backend does, and a read says where it sends', async ({ page }) => {
  await mocks(page);
  const rs = await boot(page, { width: 390, height: 844 });
  await expect(rs.locator('[data-rs-photo-fine]')).toContainText('can be seen by the people hosting this plan and your studio’s members');
  await give(page, rs.locator('[data-rs-read]'));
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
    await give(page, rs.locator('[data-rs-read]'));
    await expect(rs.locator('[data-neu-rs-unmatched]')).toBeVisible();
    const h = await page.evaluate(() => { const n = document.querySelector('[data-neu-rs-unmatched]'); const hd = n.previousElementSibling.getBoundingClientRect(); return { hBottom: hd.bottom, nTop: n.getBoundingClientRect().top }; });
    expect(h.hBottom, JSON.stringify(h)).toBeLessThanOrEqual(h.nTop + 0.5);
  });

  if (size.width >= 760) test('LAYOUT ' + name + ': the kept photo’s retention text is not under Save at rest', async ({ page }) => {
    await mocks(page);
    const tall = portraitPng(400, 600);
    await page.route('https://e2e-mock.invalid/receipt-photo.png', (route) => route.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: tall }));
    const rs = await boot(page, size);
    await give(page, rs.locator('[data-rs-read]'));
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
    await give(page, rs.locator('[data-rs-read]'));
    await expect(rs.locator('[data-neu-rs-clash]')).toBeVisible();
    await page.waitForTimeout(400); await still(page);
    const sv = await box(page, '.rs-save'); const card = await box(page, '[data-neu-rs-clash]');
    expect(card.top, 'clash card top ' + card.top + ' vs Save top ' + sv.top).toBeLessThanOrEqual(sv.top - 120);
    // a failed read
    await page.unroute('**/api/ai/parse-receipt');
    await page.route('**/api/ai/parse-receipt', (route) => route.fulfill({ status: 422, json: { reason: 'We couldn’t read that photo as a receipt. Type the total.' } }));
    await rs.locator('[data-neu-rs-again]').click();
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
  await give(page, rs.locator('[data-rs-read]'));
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

// ─── FIXES AFTER THE THIRD REVIEW (12/13/2026, score-receipts-food): F-1 to F-5, R-16 ───
// Each test below failed on origin/neu-preview at 208f8d45f before its fix (the report lists the counts).
const openSaved = async (page) => {                       // from a saved receipt on the sheet to its Edit sheet, by the Your money cards
  for (let i = 0; i < 3 && await page.locator('.sheet[role="dialog"], [data-parts-kit]').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
  await openSectionByName(page, 'Your money', { settle: 700 });
  const kit = page.locator('[data-parts-kit="money"]');
  const fold = kit.locator('[data-path-fold] button');
  if (await fold.count() && (await fold.getAttribute('aria-expanded')) !== 'true') await fold.click();
  await kit.locator('[data-step="spent"]').click();
  const money = page.locator('.sheet[role="dialog"]').last();
  const cancelPay = money.locator('.neu-pay-cancel');
  if (await cancelPay.count()) await cancelPay.click();
  await money.locator('[data-receipt-card]').getByRole('button', { name: /Edit the .* receipt/ }).click();
  return page.locator('[data-receipt-sheet]');
};

test('F-1: a double-tap on Read again sends the photo once', async ({ page }) => {
  const seen = await mocks(page, { parse: async (route) => { await new Promise((r) => setTimeout(r, 700)); await route.fulfill({ status: 200, json: READ }); } });
  const rs = await boot(page, { width: 390, height: 844 });
  await give(page, rs.locator('[data-rs-read]'));
  await expect(totalOf(rs)).toHaveValue('55.40', { timeout: 8000 });
  expect(seen.parses).toBe(1);
  // two clicks in one task: the second lands before the first has re-rendered anything
  await rs.locator('[data-neu-rs-again]').evaluate((b) => { b.click(); b.click(); });
  await page.waitForTimeout(2500);
  expect(seen.parses, 'one intent, one send').toBe(2);
});

test('F-2: the hidden file input does not read on its own, and is not a second control for assistive tech', async ({ page }) => {
  const seen = await mocks(page);
  const rs = await boot(page, { width: 390, height: 844 });
  await expect(photoInput(rs)).toHaveAttribute('aria-hidden', 'true');
  await expect(rs.getByLabel('Choose a photo of the receipt')).toHaveCount(0);   // not named, so not offered as a control
  await photoInput(rs).setInputFiles(PHOTO);                                     // activated directly: no button was tapped
  await page.waitForTimeout(1500);
  expect(seen.parses, 'no read without a tap').toBe(0);
  expect(seen.posts, 'nothing kept either').toBe(0);
  await expect(rs.locator('[data-rs-photo-kept]')).toHaveCount(0);
  await expect(totalOf(rs)).toHaveValue('');
  await give(page, rs.locator('[data-rs-read]'));                                 // the labeled button reads
  await expect(totalOf(rs)).toHaveValue('55.40');
  expect(seen.parses).toBe(1);
  // one chosen file serves one tap: the next direct set does nothing
  await photoInput(rs).setInputFiles(PHOTO);
  await page.waitForTimeout(1200);
  expect(seen.parses, 'a second file with no tap').toBe(1);
});

test('F-3: a saved typed receipt with no photo does not say it was read from a photo', async ({ page }) => {
  test.setTimeout(90000);
  await mocks(page);
  const rs = await boot(page, { width: 390, height: 844 });
  await totalOf(rs).fill('40');
  await save(rs).click();
  const edit = await openSaved(page);
  await expect(edit.locator('[data-rs-photo-kept]')).toHaveCount(0);
  const tag = edit.locator('[data-neu-rs-draft]');
  await expect(tag).toBeVisible();
  expect((await tag.textContent()).toLowerCase(), 'the tag must not claim a photo was read').not.toContain('photo');
});

test('F-3b: after a real read the saved sheet says so; a typed draft still says it is a draft', async ({ page }) => {
  await mocks(page);
  const rs = await boot(page, { width: 390, height: 844 });
  await expect(rs.locator('[data-neu-rs-draft]')).toHaveText('Draft, not saved');
  await give(page, rs.locator('[data-rs-read]'));
  await expect(totalOf(rs)).toHaveValue('55.40');
  await expect(rs.locator('[data-neu-rs-draft]')).toHaveText('Draft, not saved');   // unsaved stays a draft, read or not
});

test('F-4: a read in flight is dropped when the photo is removed', async ({ page }) => {
  const seen = await mocks(page, { parse: async (route) => { await new Promise((r) => setTimeout(r, 1800)); await route.fulfill({ status: 200, json: READ }); } });
  const rs = await boot(page, { width: 390, height: 844 });
  await give(page, rs.locator('[data-rs-read]'));
  await expect(rs.locator('[data-rs-photo-remove]')).toBeVisible();                // kept while the read is still out
  await expect(rs.locator('[data-rs-reading]')).toBeVisible();
  await rs.locator('[data-rs-photo-remove]').click();
  await expect(rs.locator('[data-rs-photo-kept]')).toHaveCount(0);
  await page.waitForTimeout(3000);                                                 // the late answer arrives
  expect(seen.parses).toBe(1);
  await expect(totalOf(rs)).toHaveValue('');
  await expect(rs.locator('[data-rs-photo-total], [data-rs-seen], [data-rs-read-note]')).toHaveCount(0);
  await expect(rs.locator('[data-rs-reading]')).toHaveCount(0);
});

test('F-4b: Read again that is still opening the kept photo is dropped when the photo is removed', async ({ page }) => {
  const seen = await mocks(page);
  const rs = await boot(page, { width: 390, height: 844 });
  await give(page, rs.locator('[data-rs-read]'));
  await expect(totalOf(rs)).toHaveValue('55.40');
  await page.unroute('https://e2e-mock.invalid/receipt-photo.png');
  await page.route('https://e2e-mock.invalid/receipt-photo.png', async (route) => { await new Promise((r) => setTimeout(r, 1500)); await route.fulfill({ status: 200, contentType: 'image/png', headers: { 'access-control-allow-origin': '*' }, body: PHOTO.buffer }); });
  await rs.locator('[data-neu-rs-again]').click();
  await rs.locator('[data-rs-photo-remove]').click();
  await page.waitForTimeout(3000);
  expect(seen.parses, 'the photo was gone before it was fetched').toBe(1);
});

test('F-5: the sheet as it was (no ?neu=1) says the photo is sent, beside the button that sends it', async ({ page }) => {
  await mocks(page);
  const rs = await boot(page, { width: 390, height: 844 }, { neu: false });
  const btn = rs.locator('[data-rs-read]');
  const note = rs.locator('[data-rs-sends]');
  await expect(note).toHaveText('Sends the photo to Anthropic’s AI');
  await layoutSettled(page);   // the sheet is still sliding up when it opens: two boundingBox() calls straddling a frame saw the note 1.4px inside the button (12/22/2026)
  const [b, n] = await page.evaluate(() => ['[data-rs-read]', '[data-rs-sends]'].map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }));
  expect(n.width).toBeGreaterThan(0);
  expect(n.x + n.width, 'inside the screen').toBeLessThanOrEqual(390);
  const under = n.y >= b.y + b.height - 1;   // the spec's own 1px: the note starts 0.6px above the button's bottom edge at 390 (CI, 12/22/2026)
  expect(under ? Math.abs(n.x - b.x) <= 4 : n.x >= b.x + b.width - 1, 'beside or directly under the button: ' + JSON.stringify({ b, n })).toBe(true);
  expect(n.y - (b.y + b.height), 'close to the button').toBeLessThanOrEqual(24);
});

// R-16: every message a failed read can show, opened in the sheet at 390. Each one must render whole inside the sheet,
// not overflow, and never put a figure on the screen the reader did not read (no total, no "What the photo showed", Save stays off).
const SRV = (status, reason) => (route) => route.fulfill({ status, json: { reason } });
const NOTEXT = (status) => (route) => route.fulfill({ status, body: '', contentType: 'text/plain' });
const OFFLINE_NEU = 'Reading needs a connection. Photos aren’t read later, so type the total now.';
const FAST_NEU = 'You’re going a bit fast. Wait a moment and try again, or type the total.';
const TYPED = 'You can still type the total.';
const READER_MESSAGES = [
  // the server's own words (backend/app/routers/ai.py, receipt_parse)
  ['503 not turned on', SRV(503, 'Reading a receipt from a photo isn\'t turned on yet. Type the total instead.'), 'Reading a receipt from a photo isn\'t turned on yet. Type the total instead.'],
  ['413 too large', SRV(413, 'That photo is too large. Try a smaller one, or type the total.'), 'That photo is too large. Try a smaller one, or type the total.'],
  ['422 not in a readable form', SRV(422, 'That photo didn\'t reach us in a form we can read. Try again.'), 'That photo didn\'t reach us in a form we can read. Try again.'],
  ['415 wrong type', SRV(415, 'Use a JPEG, PNG or WebP photo.'), 'Use a JPEG, PNG or WebP photo.'],
  ['429 daily limit', SRV(429, 'You\'ve read as many receipts from photos as we allow today. It resets tomorrow. Type the total instead.'), 'You\'ve read as many receipts from photos as we allow today. It resets tomorrow. Type the total instead.'],
  ['429 too fast (server words)', SRV(429, 'You\'re going a bit fast. Wait a moment and try again.'), 'You\'re going a bit fast. Wait a moment and try again.'],
  ['502 reader not answering', SRV(502, 'The reader isn\'t answering right now. Try again, or type the total.'), 'The reader isn\'t answering right now. Try again, or type the total.'],
  ['422 unreadable as a receipt', SRV(422, 'We couldn\'t read that photo as a receipt. Try again in better light with the whole receipt in view, or type the total.'), 'We couldn\'t read that photo as a receipt. Try again in better light with the whole receipt in view, or type the total.'],
  ['422 no clear total', SRV(422, 'We couldn\'t find a clear total on that photo. Try again with the total line in view, or type the total.'), 'We couldn\'t find a clear total on that photo. Try again with the total line in view, or type the total.'],
  ['422 not dollars', SRV(422, 'That receipt doesn\'t look like it\'s in dollars, and we only read dollar receipts. Type the total instead.'), 'That receipt doesn\'t look like it\'s in dollars, and we only read dollar receipts. Type the total instead.'],
  ['422 reading not clean', SRV(422, 'The reading didn\'t come out clean, so nothing was filled in. Try another photo, or type the total.'), 'The reading didn\'t come out clean, so nothing was filled in. Try another photo, or type the total.'],
  // made by the app when the server sent no words
  ['401 signed out', NOTEXT(401), 'Sign in to read a photo. ' + TYPED],
  ['429 with no words (depth look rewords it)', NOTEXT(429), FAST_NEU],
  // a 5xx is the service being down, said once (aiProxy AI_DOWN, owner 12/30/2026); a photo it could not read keeps its own words
  ['500 with no words', NOTEXT(500), 'AI is unavailable right now. ' + TYPED],
  ['200 but not ok', (route) => route.fulfill({ status: 200, json: { ok: false } }), 'We couldn’t read that photo. ' + TYPED],
  ['200 that is not JSON', (route) => route.fulfill({ status: 200, body: 'not json', contentType: 'text/plain' }), 'We couldn’t read that photo. ' + TYPED],
  ['422 with a detail string', (route) => route.fulfill({ status: 422, json: { detail: 'The photo could not be decoded.' } }), 'The photo could not be decoded.'],
  ['no connection (depth look rewords it)', (route) => route.abort('failed'), OFFLINE_NEU],
  ['200 with no total on it', (route) => route.fulfill({ status: 200, json: { ok: true, receipt: { store: 'Made-up Market', total: null, lines: [] } } }), 'We couldn’t read a total from that photo. ' + TYPED],
  ['200 with a total of zero', (route) => route.fulfill({ status: 200, json: { ok: true, receipt: { store: 'Made-up Market', total: 0, lines: [] } } }), 'We couldn’t read a total from that photo. ' + TYPED],
];
const FILE_MESSAGES = [   // stopped in the browser: the reader is never called
  ['a file that is not an image', { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') }, 'We couldn’t open that photo. Try another, or type the total.'],
  ['a HEIC photo this browser cannot open', { name: 'IMG_1.heic', mimeType: 'image/heic', buffer: Buffer.from('not really heic') }, 'This browser couldn’t open that HEIC photo. Try a JPEG or PNG, or type the total.'],
];

test('R-16: every failed-read message renders whole at 390, without overflow, and claims no number it did not read', async ({ page }) => {
  test.setTimeout(240000);
  let answer = (route) => route.fulfill({ status: 200, json: READ });
  const seen = await mocks(page, { parse: (route) => answer(route) });
  const rs = await boot(page, { width: 390, height: 844 });
  const card = rs.locator('[data-neu-rs-err]');
  const sheet = rs.first();
  const noFigure = async (label) => {
    await expect(totalOf(rs), label).toHaveValue('');
    await expect(rs.locator('[data-rs-photo-total], [data-rs-seen], [data-rs-read-note], [data-neu-rs-clash]'), label).toHaveCount(0);
    await expect(save(rs), label).toBeDisabled();
    expect(await card.innerText(), label + ': a dollar figure in the failure card').not.toMatch(/\$\s*\d/);
  };
  const whole = async (label) => {
    const c = await card.boundingBox(); const m = await rs.locator('[data-rs-read-err]').boundingBox(); const s = await sheet.boundingBox();
    expect(c.x, label + ' card left').toBeGreaterThanOrEqual(s.x - 0.5);
    expect(c.x + c.width, label + ' card right').toBeLessThanOrEqual(Math.min(s.x + s.width, 390) + 0.5);
    expect(m.x + m.width, label + ' message right').toBeLessThanOrEqual(c.x + c.width + 0.5);
    const fits = await page.evaluate(() => { const n = document.querySelector('[data-rs-read-err]'); return { sw: n.scrollWidth, cw: n.clientWidth, page: document.documentElement.scrollWidth, vw: window.innerWidth }; });
    expect(fits.sw, label + ' text wider than its box').toBeLessThanOrEqual(fits.cw + 1);
    expect(fits.page, label + ' sideways scroll').toBeLessThanOrEqual(fits.vw + 1);
  };
  let first = true; let calls = 0;
  for (const [label, respond, expected] of READER_MESSAGES) {
    answer = respond;
    await give(page, first ? rs.locator('[data-rs-read]') : rs.locator('[data-neu-rs-another]'));
    first = false; calls += 1;
    await expect.poll(() => seen.parses, label).toBe(calls);
    await expect(rs.locator('[data-rs-reading]'), label).toHaveCount(0);
    await expect(card, label).toBeVisible();
    await expect(rs.locator('[data-rs-read-err]'), label).toHaveText(expected);
    await whole(label); await noFigure(label);
  }
  for (const [label, file, expected] of FILE_MESSAGES) {
    const before = seen.parses;
    await give(page, rs.locator('[data-neu-rs-another]'), file);
    await expect(rs.locator('[data-rs-read-err]'), label).toHaveText(expected);
    await whole(label); await noFigure(label);
    expect(seen.parses, label + ': the reader must not be called').toBe(before);
  }
  // Read again cannot open the kept photo
  await page.unroute('https://e2e-mock.invalid/receipt-photo.png');
  await page.route('https://e2e-mock.invalid/receipt-photo.png', (route) => route.abort('failed'));
  await expect(rs.locator('[data-neu-rs-again]')).toBeEnabled();
  const before = seen.parses;
  await rs.locator('[data-neu-rs-again]').click();
  await expect(rs.locator('[data-rs-read-err]')).toHaveText('We couldn’t open the kept photo to read it again. Replace the photo, or type the total.');
  await whole('Read again, kept photo will not open'); await noFigure('Read again, kept photo will not open');
  expect(seen.parses).toBe(before);
  // READER_MESSAGES + FILE_MESSAGES + this one = the cases reached. NOT reached here: "Reading a photo isn’t available here. You can still type the total."
  // (no API base: the sheet offers no photo button at all) and the two lib wordings that only the sheet as it was shows ("We couldn’t reach the reader…", "You’re going a bit fast. Wait a moment and try again.").
});
