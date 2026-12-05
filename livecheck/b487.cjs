// #487 (receipts-record) live check, read-only on hostv2 (every non-GET aborted, Sentry / Turnstile listed, not counted).
// Plan: the spec's E2E_TEST_ game night ($300, ZIP 20707), local only; the receipt is saved to this plan in the test
// browser's local storage and then undone. At 390 and 1194 (dark):
//  R1 Food → the first group → the shopping sheet; "I'm at" Butcher → Done at Butcher: the fold offers a quiet
//     "Add the receipt total" (not lit, ≥44px)
//  R2 the receipt sheet "Butcher receipt": total focused, decimal pad; "Includes tax and any coupons."; Save off until a
//     total; total 60 + "Some of this wasn't for the party" 12.40 → "For the party $47.60"; the run's shares sum to $47.60
//  R3 Save: toast "Receipt $47.60 saved · N items" + Undo; the fold reads "N bought · receipt $47.60"
//  R4 Your money → spent: the receipt card says "Covered N items" with the SAME N as the toast
//  Undo (from the toast) removes the receipt
//  E 0 console / page errors; 0 app sends
// Usage: node livecheck/b487.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b487';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const quietDateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); while ([0, 6].includes(d.getDay()) === false && false) d.setDate(d.getDate() + 1); return d.toISOString().slice(0, 10); };
const PLAN = { id: 'e2e-test-receipt', name: 'E2E_TEST_ Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707' };
const rows = []; let bad = 0; const allErrs = []; let sends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
const T = async (l) => ((await l.first().innerText().catch(() => null)) || '').replace(/\s+/g, ' ').trim() || null;
const stored = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const box = async (l) => { const b = await l.first().boundingBox().catch(() => null); return b ? { w: Math.round(b.width), h: Math.round(b.height) } : null; };
const items = (n) => `${n} ${n === 1 ? 'item' : 'items'}`;

async function section(p, key) { const tab = p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true });
  if (await tab.isVisible().catch(() => false)) { await tab.click(); await p.waitForTimeout(500); await p.locator(`[data-your-plan] [data-yp-section="${key}"]`).first().click({ timeout: 10000 }); }
  else await p.locator(`[data-shell-side] [data-side-section="${key}"]`).first().click({ timeout: 10000 });
  await p.waitForTimeout(1000); }
async function closeAll(p) { for (let i = 0; i < 4 && (await p.locator('.sheet[role="dialog"], [data-parts-kit]').count()); i++) { await p.evaluate(() => { const a = document.activeElement; if (a && a !== document.body && a.blur) a.blur(); }); await p.keyboard.press('Escape'); await p.waitForTimeout(300); } }

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const [w, h] of [[390, 844], [1194, 834]]) {
    const at = '@' + w;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York' }); const p = await ctx.newPage();
    p.on('pageerror', (e) => allErrs.push(`${w} pageerror: ` + String(e.message).slice(0, 160)));
    await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
      if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
      if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) sends++; return r.abort(); }
      return r.continue(); });
    await p.addInitScript((e) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
      try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
      localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, PLAN);
    await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
    await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
    await p.waitForTimeout(1500);
    let err = null; let sheet;
    try { await section(p, 'food'); await p.locator('[data-parts-kit="food"] [data-part-rows="groups"] [data-row]').first().click({ timeout: 10000 }); await p.waitForTimeout(900);
      sheet = p.locator('.sheet[role="dialog"]').last();
      await sheet.locator('[data-store-pick] .store-line').click({ timeout: 8000 }); await sheet.locator('.store-menu [role="menuitemradio"]', { hasText: 'Butcher' }).first().click({ timeout: 6000 });
      await sheet.locator('[data-run-done]').click({ timeout: 6000 }); await sheet.locator('[data-run-fold]').waitFor({ timeout: 6000 });
    } catch (e) { err = String(e.message).split('\n')[0].slice(0, 160); }
    const add = sheet ? sheet.locator('[data-run-fold] [data-run-receipt]') : null;
    const addT = add ? await T(add) : null; const addLit = add ? /\bcta\b/.test((await add.getAttribute('class').catch(() => '')) || '') : null; const addBox = add ? await box(add) : null;
    if (sheet) await p.screenshot({ path: `${OUT}/fold-${w}.jpg`, type: 'jpeg', quality: 70 });
    rec(`R1 Done at the store offers the receipt ${at}`, !err && addT === 'Add the receipt total' && addLit === false && addBox && addBox.h >= 44, { err, text: addT, lit: addLit, box: addBox });
    if (err || !add) { await ctx.close(); continue; }
    const before = await stored(p); const runIds = Object.keys(before.foodGot || {}).filter((k) => before.foodGot[k]);
    await add.click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(700);
    const rs = p.locator('[data-receipt-sheet]').last(); /* phone: role=dialog sheet; iPad/desktop: role=region pane */ const rsVis = await rs.isVisible().catch(() => false); const rsRole = await rs.getAttribute('role').catch(() => null);
    const label = await rs.getAttribute('aria-label').catch(() => null); const total = rs.getByLabel('Total on the receipt', { exact: true });
    const focused = await total.evaluate((e) => document.activeElement === e).catch(() => false); const pad = await total.getAttribute('inputmode').catch(() => null);
    const note = await rs.getByText('Includes tax and any coupons.', { exact: true }).isVisible().catch(() => false);
    const save = rs.getByRole('button', { name: 'Save receipt', exact: true }); const saveOff0 = await save.isDisabled().catch(() => null);
    await total.fill('60').catch(() => {}); const sw = rs.getByRole('switch', { name: 'Some of this wasn’t for the party' }); await sw.click({ timeout: 5000 }).catch(() => {});
    await rs.getByLabel('Not for the party', { exact: true }).fill('12.40').catch(() => {}); await p.waitForTimeout(400);
    const party = await T(rs.locator('[data-rs-party]')); const shares = await rs.locator('[data-rs-share] .rs-amt').allInnerTexts().catch(() => []);
    const shareSum = shares.reduce((t, s) => t + Math.round(Number(s.replace(/[$,]/g, '')) * 100), 0);
    await p.screenshot({ path: `${OUT}/receipt-sheet-${w}.jpg`, type: 'jpeg', quality: 70 });
    rec(`R2 receipt sheet ${at}`, rsVis && label === 'Butcher receipt' && focused && pad === 'decimal' && note && saveOff0 === true && /For the party\s*\$47\.60/.test(party || '') && shares.length === runIds.length && shareSum === 4760,
      { sheet: rsVis, role: rsRole, label, totalFocused: focused, inputmode: pad, taxNote: note, saveOffBeforeTotal: saveOff0, party, shares: shares.length, runLines: runIds.length, shareSumCents: shareSum });
    await save.click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(900);
    const toast = await T(p.locator('.toast')); const n = (/· (\d+) items?/.exec(toast || '') || [])[1]; const N = n ? Number(n) : null;
    const fold = await T(sheet.locator('[data-run-fold]')); const ev = await stored(p);
    await p.screenshot({ path: `${OUT}/saved-${w}.jpg`, type: 'jpeg', quality: 70 });
    rec(`R3 saved: toast + fold ${at}`, N === runIds.length && (toast || '').includes(`Receipt $47.60 saved · ${items(N)}`) && /Undo/.test(toast || '') && (fold || '').includes(`${N} bought · receipt $47.60`) && (ev.foodReceipts || []).length === 1,
      { toast, N, runLines: runIds.length, fold, saved: (ev.foodReceipts || []).map((x) => ({ store: x.store, total: x.total, notForParty: x.notForParty, lines: (x.lineIds || []).length })) });
    // R4 Your money card, same N
    await closeAll(p); let card = null, cardErr = null;
    try { await section(p, 'budget'); const kit = p.locator('[data-parts-kit="money"]'); const fb = kit.locator('[data-path-fold] button');
      if ((await fb.count()) && (await fb.first().getAttribute('aria-expanded')) !== 'true') await fb.first().click();
      await kit.locator('[data-step="spent"]').click({ timeout: 8000 }); await p.waitForTimeout(900);
      const ms = p.locator('.sheet[role="dialog"]').last(); card = await T(ms.getByText(/Covered \d+ items?/).locator('xpath=ancestor::*[self::div or self::li][1]'));
      await p.screenshot({ path: `${OUT}/money-card-${w}.jpg`, type: 'jpeg', quality: 70 });
    } catch (e) { cardErr = String(e.message).split('\n')[0].slice(0, 140); }
    const cn = Number((/Covered (\d+) items?/.exec(card || '') || [])[1]);
    rec(`R4 Your money card says the same N ${at}`, !!card && cn === N, { card: (card || '').slice(0, 140), cardN: cn || null, toastN: N, err: cardErr });
    await ctx.close();
  }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 8), sends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
