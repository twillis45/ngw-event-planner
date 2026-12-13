// THROWAWAY design-score harness (not part of the app). Copied to e2e/ to run; screenshots + measure.json go to review-artifacts/receipts-score/.
// Reader and photo routes are mocked; nothing real is called.
import { test, expect, settled, openSectionByName, quietDateIn, contrastOf } from './fixtures.mjs';
import { neuAudit } from './neumorphismStandards.mjs';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('review-artifacts/receipts-score');
const PLAN = { id: 'receipt-neu', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707', sourcing: 'butcher' };
const READ = { ok: true, receipt: { store: 'Made-up Market', date: '2026-12-05', subtotal: 52.1, tax: 3.3, total: 55.4, lines_truncated: false, checks_out: true,
  lines: [{ name: 'Chicken wings', qty: 2, amount: 24 }, { name: 'Tortilla chips', qty: null, amount: 4.5 }] } };
const CLASH = { ok: true, receipt: { store: 'Made-up Market', total: 55.4, subtotal: null, tax: null, lines_truncated: false, checks_out: false,
  lines: [{ name: 'Chicken wings', qty: 2, amount: 30 }, { name: 'Tortilla chips', qty: null, amount: 22.1 }] } };
// a receipt-like image so the kept photo reads as a receipt, not a 1px dot
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="720"><rect width="480" height="720" fill="#f6f4ee"/><g font-family="monospace" font-size="22" fill="#222"><text x="140" y="60" font-size="28">MADE-UP MARKET</text><text x="40" y="130">CHICKEN WINGS 2x   24.00</text><text x="40" y="170">TORTILLA CHIPS      4.50</text><text x="40" y="210">TAX                 3.30</text><text x="40" y="270" font-size="28">TOTAL              55.40</text></g></svg>`;
const PHOTO_SVG = Buffer.from(svg);
const PHOTO = { name: 'receipt.png', mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64') };
const KEPT = 'receipts/receipt-neu/00000000-0000-4000-8000-0000000000aa.jpg';
const mocks = async (page, { parse = (route) => route.fulfill({ status: 200, json: READ }) } = {}) => {
  await page.route('**/api/ai/status', (route) => route.fulfill({ status: 200, json: { ok: true, receipt_parse: true } }));
  await page.route('**/api/ai/parse-receipt', async (route) => { await parse(route); });
  await page.route('**/api/events/*/receipt-photos**', async (route) => {
    const m = route.request().method();
    if (m === 'POST') return route.fulfill({ status: 200, json: { ok: true, path: KEPT, bytes: 1234 } });
    if (m === 'DELETE') return route.fulfill({ status: 200, json: { ok: true } });
    return route.fulfill({ status: 200, json: { ok: true, url: 'https://e2e-mock.invalid/receipt-photo.svg', expires_in: 300 } });
  });
  await page.route('https://e2e-mock.invalid/receipt-photo.svg', (route) => route.fulfill({ status: 200, contentType: 'image/svg+xml', headers: { 'access-control-allow-origin': '*' }, body: PHOTO_SVG }));
};
const boot = async (page, size) => {
  await page.setViewportSize(size);
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&parts=new&shell=new&neu=1');
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
  await page.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click();
  const sheet = page.locator('.sheet[role="dialog"]:not([data-shop-item-sheet])').last();
  await sheet.locator('[data-store-pick] [role="radio"]', { hasText: 'Butcher' }).click();
  await sheet.locator('[data-run-done]').click();
  await sheet.locator('[data-run-fold] [data-run-receipt]').click();
  return page.locator('[data-receipt-sheet]');
};
const photoInput = (rs) => rs.locator('[data-rs-photo] input[type="file"]');
const totalOf = (rs) => rs.getByLabel('Total on the receipt', { exact: true });
const save = (rs) => rs.getByRole('button', { name: 'Save receipt', exact: true });

const CONTRAST = { draftTag: '[data-neu-rs-draft]', sends: '[data-neu-rs-sends]', hint: '[data-neu-rs-hint]', retention: '[data-neu-rs-retention]',
  fine: '[data-rs-photo-fine]', cancelNote: '[data-neu-rs-cancel-note]', errCard: '[data-neu-rs-err] .rs-note', errTitle: '[data-neu-rs-err]', pending: '[data-neu-rs-pending]',
  clash: '[data-neu-rs-clash]', keptActs: '[data-neu-rs-keptacts]', unmatched: '[data-neu-rs-unmatched]', readNote: '[data-rs-read-note]', photoTotal: '[data-rs-photo-total]', keptRow: '[data-rs-photo-kept]' };

async function measure(page, label, w) {
  const scope = page.locator('[data-receipt-sheet]').first();
  const res = { state: label, width: w };
  if (!(await scope.count())) { res.missing = true; return res; }
  res.overflowX = await page.evaluate(() => ({ scrollW: document.documentElement.scrollWidth, innerW: window.innerWidth, over: document.documentElement.scrollWidth > window.innerWidth + 1 }));
  res.smallTargets = await scope.evaluate((root) => [...root.querySelectorAll('button, a[href], input, select, textarea, [role="switch"], [role="tab"]')]
    .filter((el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden')
    .map((el) => { const r = el.getBoundingClientRect(); const lab = (el.getAttribute('aria-label') || el.textContent || el.name || el.tagName).trim().slice(0, 30); return { who: lab, tag: el.tagName, w: Math.round(r.width), h: Math.round(r.height) }; })
    .filter((x) => x.h < 44 || x.w < 44));
  res.contrast = {};
  for (const [k, sel] of Object.entries(CONTRAST)) {
    const loc = scope.locator(sel).first();
    if (await loc.count() && await loc.isVisible().catch(() => false)) res.contrast[k] = await contrastOf(loc).catch((e) => ({ err: String(e).slice(0, 60) }));
  }
  res.audit = (await neuAudit(page, '[data-receipt-sheet]').catch((e) => ['audit error ' + String(e).slice(0, 80)])).filter((l) => /^R[567]\b/.test(l));
  // attention: tiers of visible text color + the biggest text + the filled/lit controls
  res.attention = await scope.evaluate((root) => {
    const vis = (el) => el.getClientRects().length && getComputedStyle(el).visibility !== 'hidden';
    const texts = [...root.querySelectorAll('*')].filter((el) => vis(el) && [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim()));
    const colors = {}; let big = { size: 0, text: '' };
    for (const el of texts) { const cs = getComputedStyle(el); colors[cs.color] = (colors[cs.color] || 0) + 1; const s = parseFloat(cs.fontSize); if (s > big.size) big = { size: s, text: el.textContent.trim().slice(0, 30) }; }
    const lit = [...root.querySelectorAll('.neu-af-cta, [class*="lit"], .rs-save, button.save, [data-rs-save]')].filter(vis).map((e) => (e.textContent || '').trim().slice(0, 24));
    const buttons = [...root.querySelectorAll('button')].filter(vis).map((b) => ({ t: (b.textContent || b.getAttribute('aria-label') || '').trim().slice(0, 28), bg: getComputedStyle(b).backgroundImage !== 'none' ? 'grad' : getComputedStyle(b).backgroundColor }));
    return { distinctTextColors: Object.keys(colors).length, colors, biggest: big, lit, buttons };
  });
  return res;
}
const results = [];
async function snap(page, label, w) {
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/${label}-${w}.png` });
  await page.evaluate(() => { for (const el of document.querySelectorAll('[data-receipt-sheet], [data-receipt-sheet] *, .sheet, .sheet *')) if (el.scrollHeight > el.clientHeight + 8 && /auto|scroll/.test(getComputedStyle(el).overflowY)) el.scrollTop = el.scrollHeight; });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/${label}-${w}-end.png` });
  await page.evaluate(() => { for (const el of document.querySelectorAll('[data-receipt-sheet], [data-receipt-sheet] *, .sheet, .sheet *')) el.scrollTop = 0; });
  const m = await measure(page, label, w); results.push(m);
  const f = `${OUT}/measure-${label}-${w}.json`; fs.writeFileSync(f, JSON.stringify(m, null, 1));
}
const SIZES = [[390, 844], [820, 1180], [1440, 900]];
for (const [W, H] of SIZES) {
  const sz = { width: W, height: H };
  test(`empty ${W}`, async ({ page }) => { await mocks(page); const rs = await boot(page, sz); await snap(page, 'S1-empty', W); });
  test(`reading ${W}`, async ({ page }) => {
    await mocks(page, { parse: async (route) => { await new Promise((r) => setTimeout(r, 8000)); await route.fulfill({ status: 200, json: READ }); } });
    const rs = await boot(page, sz); await photoInput(rs).setInputFiles(PHOTO); await expect(rs.locator('[data-rs-reading]')).toBeVisible(); await snap(page, 'S2-reading', W); });
  test(`draft-read ${W}`, async ({ page }) => { await mocks(page); const rs = await boot(page, sz); await photoInput(rs).setInputFiles(PHOTO); await expect(totalOf(rs)).toHaveValue('55.40'); await snap(page, 'S3-draft-read', W); });
  test(`kept-photo ${W}`, async ({ page }) => { await mocks(page); const rs = await boot(page, sz); await totalOf(rs).fill('55.4'); await photoInput(rs).setInputFiles(PHOTO); await expect(rs.locator('[data-rs-photo-kept]')).toBeVisible(); await snap(page, 'S4-kept-photo', W); });
  test(`clash ${W}`, async ({ page }) => { await mocks(page, { parse: (route) => route.fulfill({ status: 200, json: CLASH }) }); const rs = await boot(page, sz); await totalOf(rs).fill('60'); await photoInput(rs).setInputFiles(PHOTO); await expect(rs.locator('[data-neu-rs-clash]')).toBeVisible(); await snap(page, 'S5-clash', W); });
  test(`failed ${W}`, async ({ page }) => {
    await mocks(page, { parse: (route) => route.fulfill({ status: 422, json: { reason: 'We couldn’t read that photo as a receipt. Try again in better light with the whole receipt in view, or type the total.' } }) });
    const rs = await boot(page, sz); await photoInput(rs).setInputFiles(PHOTO); await expect(rs.locator('[data-neu-rs-err]')).toBeVisible(); await snap(page, 'S6-failed', W); });
  test(`viewer ${W}`, async ({ page }) => {
    await mocks(page); const rs = await boot(page, sz); await totalOf(rs).fill('55.4'); await photoInput(rs).setInputFiles(PHOTO);
    await rs.locator('[data-rs-thumb]:visible, [data-neu-rs-big]:visible').first().click(); await expect(page.locator('[data-photo-viewer]')).toBeVisible(); await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/S9-viewer-${W}.png` });
    const m = { state: 'S9-viewer', width: W, closeBtn: await page.locator('[data-photo-viewer]').getByRole('button', { name: 'Close' }).boundingBox(), imgBox: await page.locator('[data-photo-viewer] .pv-img').first().boundingBox() };
    fs.writeFileSync(`${OUT}/measure-S9-viewer-${W}.json`, JSON.stringify(m, null, 1)); });
  test(`money-and-pending ${W}`, async ({ page }) => {
    test.setTimeout(120000);
    await mocks(page); const rs = await boot(page, sz); await photoInput(rs).setInputFiles(PHOTO); await expect(totalOf(rs)).toHaveValue('55.40');
    await rs.getByRole('switch', { name: /wasn’t for the party/ }).click(); await rs.getByLabel('Not for the party', { exact: true }).fill('10');
    await save(rs).click(); await page.waitForTimeout(600); await page.screenshot({ path: `${OUT}/S7a-toast-${W}.png` });
    for (let i = 0; i < 3 && await page.locator('.sheet[role="dialog"], [data-parts-kit]').count(); i++) { await page.keyboard.press('Escape'); await page.waitForTimeout(300); }
    await openSectionByName(page, 'Your money', { settle: 700 });
    const kit = page.locator('[data-parts-kit="money"]'); const fold = kit.locator('[data-path-fold] button');
    if (await fold.count() && (await fold.getAttribute('aria-expanded')) !== 'true') await fold.click();
    await kit.locator('[data-step="spent"]').click();
    const money = page.locator('.sheet[role="dialog"]').last();
    const cancelPay = money.locator('.neu-pay-cancel'); if (await cancelPay.count()) await cancelPay.click();
    await expect(money.locator('[data-receipt-card]')).toBeVisible(); await page.waitForTimeout(600);
    await page.screenshot({ path: `${OUT}/S8-your-money-${W}.png` });
    const card = money.locator('[data-receipt-card]');
    const mm = { state: 'S8-your-money', width: W, overflow: await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1),
      small: await card.evaluate((root) => [...root.querySelectorAll('button')].map((el) => { const r = el.getBoundingClientRect(); return { who: (el.getAttribute('aria-label') || el.textContent).trim().slice(0, 30), w: Math.round(r.width), h: Math.round(r.height) }; }).filter((x) => x.h < 44 || x.w < 44)),
      text: (await card.innerText()).slice(0, 300) };
    fs.writeFileSync(`${OUT}/measure-S8-your-money-${W}.json`, JSON.stringify(mm, null, 1));
    await card.getByRole('button', { name: /Edit the .* receipt/ }).click();
    const edit = page.locator('[data-receipt-sheet]'); await edit.locator('[data-rs-photo-remove]').click(); await expect(edit.locator('[data-neu-rs-pending]')).toBeVisible();
    await snap(page, 'S7-saved-pending-removal', W); });
}

// ── GEOMETRY PROBES (collisions, fold position, clipping) ───────────────────────────────────────
const box = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom), l: Math.round(r.left), r: Math.round(r.right) }; };
for (const [W, H] of SIZES) {
  const sz = { width: W, height: H };
  test(`geom ${W}`, async ({ page }) => {
    const out = { width: W };
    await mocks(page); let rs = await boot(page, sz);
    out.emptyHintVsSave = await page.evaluate(() => { const b = (el) => { const r = el.getBoundingClientRect(); return { t: Math.round(r.top), b: Math.round(r.bottom) }; };
      const h = document.querySelector('[data-neu-rs-hint]'); const s = [...document.querySelectorAll('[data-receipt-sheet] button')].find((x) => /Save receipt/.test(x.textContent)); const bar = document.querySelector('.rs-foot, [data-rs-bar]');
      return { hint: h && b(h), save: s && b(s), vh: innerHeight, overlap: h && s ? Math.max(0, Math.min(b(h).b, b(s).b) - Math.max(b(h).t, b(s).t)) : null }; });
    out.emptyFirstViewport = await page.evaluate(() => { const vis = (sel) => { const e = document.querySelector(sel); if (!e) return 'absent'; const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight ? 'in view' : 'below fold (top ' + Math.round(r.top) + ')'; };
      return { read: vis('[data-rs-read]'), sends: vis('[data-neu-rs-sends]'), total: vis('label.rs-field'), hint: vis('[data-neu-rs-hint]') }; });
    await page.unroute('**/api/ai/parse-receipt'); await page.route('**/api/ai/parse-receipt', (route) => route.fulfill({ status: 200, json: CLASH }));
    await totalOf(rs).fill('60'); await photoInput(rs).setInputFiles(PHOTO); await expect(rs.locator('[data-neu-rs-clash]')).toBeVisible();
    out.clash = await page.evaluate(() => { const r = (sel) => { const e = document.querySelector(sel); return e ? e.getBoundingClientRect() : null; };
      const tot = r('label.rs-field'), c = r('[data-neu-rs-clash]'), sv = [...document.querySelectorAll('[data-receipt-sheet] button')].find((x) => /Save receipt/.test(x.textContent)).getBoundingClientRect();
      const diff = r('[data-rs-photo-total]');
      return { vh: innerHeight, totalTop: tot && Math.round(tot.top), clashTop: c && Math.round(c.top), clashBottom: c && Math.round(c.bottom), clashHeight: c && Math.round(c.height), saveTop: Math.round(sv.top), clashVisibleAtRest: c ? c.top < sv.top : null, distanceFromTotalToClash: tot && c ? Math.round(c.top - tot.bottom) : null,
        differsNoteTop: diff && Math.round(diff.top) }; });
    out.clashCopy = await rs.locator('[data-neu-rs-clash]').innerText();
    out.headingVsUnmatched = await page.evaluate(() => { const u = document.querySelector('[data-neu-rs-unmatched]'); if (!u) return null; const prev = u.previousElementSibling; const a = u.getBoundingClientRect(), b = prev && prev.getBoundingClientRect(); return { unmatched: [Math.round(a.top), Math.round(a.bottom)], prev: b && [Math.round(b.top), Math.round(b.bottom)], prevText: prev && prev.textContent.slice(0, 40), overlapPx: b ? Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)) : null }; });
    out.retentionClip = await page.evaluate(() => { const e = document.querySelector('[data-neu-rs-retention]'); if (!e) return null; const sv = [...document.querySelectorAll('[data-receipt-sheet] button')].find((x) => /Save receipt/.test(x.textContent)).getBoundingClientRect(); const r = e.getBoundingClientRect();
      let sc = e.parentElement; while (sc && !(sc.scrollHeight > sc.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement;
      return { top: Math.round(r.top), bottom: Math.round(r.bottom), saveTop: Math.round(sv.top), hiddenUnderSave: r.bottom > sv.top, scroller: sc ? sc.className.slice(0, 30) : 'none (retention not in a scroller)', scrollerCanScroll: !!sc }; });
    out.thumb = await page.evaluate(() => { const t = document.querySelector('[data-rs-thumb], [data-neu-rs-big]'); const r = t && t.getBoundingClientRect(); return r && { w: Math.round(r.width), h: Math.round(r.height) }; });
    out.dom = { viewerHasStoreOrDate: false };
    fs.writeFileSync(`${OUT}/geom-${W}.json`, JSON.stringify(out, null, 1));
  });
}
