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
  return sheet.locator('[data-run-fold] [data-run-receipt]');
};

// owner 12/13/2026: "add receipt message not very noticeable on desktop". R1 says it is never LIT (the screen keeps one lit key),
// so it becomes a raised key: an edge you can see, a real target, readable ink, and still not the accent.
for (const [name, size] of [['desktop 1440x900', { width: 1440, height: 900 }], ['phone 390x844', { width: 390, height: 844 }]]) {
  test('Add the receipt total is a visible raised key, not a quiet line, and not lit — ' + name, async ({ page }) => {
    const key = await boot(page, size);
    await expect(key).toBeVisible();
    await layoutSettled(page);
    const m = await key.evaluate((el) => {
      const cs = getComputedStyle(el); const b = el.getBoundingClientRect();
      const lit = document.querySelector('.sheet [data-run-done], .sheet .is-lit');
      return { h: b.height, w: b.width, shadow: cs.boxShadow, radius: parseFloat(cs.borderTopLeftRadius), bg: cs.backgroundColor,
               litBg: lit ? getComputedStyle(lit).backgroundColor : null, text: el.textContent.trim() };
    });
    expect(m.text).toBe('Add the receipt total');
    expect(m.h).toBeGreaterThanOrEqual(48);
    expect(m.w).toBeGreaterThanOrEqual(220);                 // a key, not the width of its words
    expect(m.shadow).not.toBe('none');                      // it has an edge
    expect(m.radius).toBeGreaterThanOrEqual(12);
    const c = await contrastOf(key); expect(c.ratio, JSON.stringify(c)).toBeGreaterThanOrEqual(4.5);
    if (m.litBg) expect(m.bg).not.toBe(m.litBg);            // never the lit key's fill
    expect(await page.locator('.sheet .is-lit, .sheet [data-lit]').count()).toBeLessThanOrEqual(1);   // still at most one lit key
  });
}
