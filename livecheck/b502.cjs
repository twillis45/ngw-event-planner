// #502 (a finished section moves you on; "done" has one source) live check, read-only on hostv2, signed out (every
// non-GET aborted; Sentry / Turnstile listed, not counted). Local E2E_TEST_ Thanksgiving plans as the spec seeds them
// (@example.com guests). Mirrors e2e/aFinishedSectionGoesToTheNext. At 390 and 1194 (dark):
//  A1 Calls to make: tap its action (settles the last call) → the shell moves to What could go wrong ([data-parts-kit="risks"]),
//     one quiet line "Calls to make is done." with Undo; Your plan / sidebar marks decisions done
//  A2 Undo → back on Calls to make with its action showing
//  A3 Make it yours: last answer saved → wraps to Venue, line "Make it yours is done."
//  A4 guard: opening a section already Done (Date & time) leaves her there
//  A5 The Day: last day-of check stays on The Day; toast "Before guests arrive is done. The rest of the day opens on the day."
//  E  0 page errors, 0 app sends
// Usage: node livecheck/b502.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b502';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const ALL_SET = { hosting_model: 'Host cooks the turkey and core dishes, guests bring sides and desserts', turkey_method: 'Roasted in the oven',
  dietary_table: 'Nobody — the traditional menu works for everyone', service_style: 'Sit-down — everyone at the table', serve_time: 'Late afternoon, around 4 or 5', overnight_guests: 'No — everyone is local' };
const seed = (id, extra) => ({ id, name: 'E2E_TEST_ Our Thanksgiving', type: 'Thanksgiving Hosting', date: dateIn(20), startTime: '16:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueAddress: '12 Oak St, Austin, TX 78701', venueCity: 'Austin, TX', guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', totalBudget: 60000,
  guests: Array.from({ length: 12 }, (_, i) => ({ id: 'g' + i, name: 'Guest Test ' + (i + 1), rsvp: 'Yes', email: 'guest' + (i + 1) + '@example.com' })),
  budget: [], vendors: [], timeline: [], createdAt: new Date().toISOString(), foodChoices: ALL_SET, ...extra });
const HEART = { honoree: 'Grandma Test', meaning_why: 'Her first Thanksgiving in the new house', hashtag: 'TestTable' };
const rows = []; let bad = 0; const allErrs = []; let sends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();

async function boot(b, [w, h], ev) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York' }); const p = await ctx.newPage();
  p.on('pageerror', (e) => allErrs.push(`${w} pageerror: ` + String(e.message).slice(0, 160)));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) sends++; return r.abort(); }
    return r.continue(); });
  await p.addInitScript((e) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ev);
  await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(1500);
  return { ctx, p };
}
const wide = (w) => w >= 1024;
async function openSection(p, w, k) {
  if (wide(w)) await p.locator(`[data-side-section="${k}"]`).first().click({ timeout: 8000 });
  else { await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click({ timeout: 8000 }); await p.waitForTimeout(400); await p.locator(`[data-your-plan] [data-yp-section="${k}"]`).first().click({ timeout: 8000 }); }
  await p.waitForTimeout(900);
}
const onPart = (p) => p.evaluate(() => { const k = document.querySelector('[data-parts-kit]:not([data-under])'); return k ? k.getAttribute('data-parts-kit') : null; });
const doneLine = async (p) => flat(await p.locator('[data-parts-kit]:not([data-under]) [data-done]').first().innerText().catch(() => null)) || null;
const rowState = async (p, w, k) => { if (!wide(w)) { await p.keyboard.press('Escape').catch(() => {}); await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click().catch(() => {}); await p.waitForTimeout(400);
    return p.locator(`[data-your-plan] [data-yp-section="${k}"] [data-yp-state]`).first().getAttribute('data-yp-state').catch(() => null); }
  return p.locator(`[data-side-section="${k}"] [data-yp-state]`).first().getAttribute('data-yp-state').catch(() => null); };

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[390, 844], [1194, 834]]) {
    const w = vp[0]; const at = '@' + w;
    { const { ctx, p } = await boot(b, vp, seed('e2e-test-adv-calls')); let err = null, r = {};
      try { await openSection(p, w, 'decisions'); r.before = await onPart(p); r.action = flat(await p.locator('[data-part-action]').first().innerText().catch(() => null));
        await p.locator('[data-part-action]').first().click({ timeout: 6000 }); await p.waitForTimeout(1500);
        r.after = await onPart(p); r.line = await doneLine(p); r.undo = await p.locator('[data-parts-kit]:not([data-under]) [data-done]').getByRole('button', { name: 'Undo' }).count();
        await p.screenshot({ path: `${OUT}/A1-${w}.png` });
        if (r.undo) { await p.locator('[data-parts-kit]:not([data-under]) [data-done]').getByRole('button', { name: 'Undo' }).first().click(); await p.waitForTimeout(1000);
          r.afterUndo = await onPart(p); r.actionBack = await p.locator('[data-part-action]').count(); await p.screenshot({ path: `${OUT}/A2-${w}.png` }); }
        r.decisionsState = await rowState(p, w, 'decisions');
      } catch (e) { err = String(e.message).split('\n')[0].slice(0, 160); }
      rec(`A1 Calls to make finished → What could go wrong + "is done." line ${at}`, !err && r.before === 'calls' && r.after === 'risks' && /Calls to make is done\./.test(r.line || '') && r.undo > 0, { err, ...r });
      rec(`A2 Undo returns to Calls to make ${at}`, !err && r.afterUndo === 'calls' && r.actionBack > 0, { afterUndo: r.afterUndo, actionBack: r.actionBack });
      await ctx.close(); }
    { const { ctx, p } = await boot(b, vp, seed('e2e-test-adv-meaning', HEART)); let err = null, r = {};
      try { await openSection(p, w, 'meaning'); r.before = await onPart(p);
        await p.locator('[data-parts-kit="meaning"]:not([data-under])').locator('textarea, input[type="text"]').first().fill('The toast before the turkey is carved', { timeout: 6000 });
        await p.locator('[data-part-action]').first().click({ timeout: 6000 }); await p.waitForTimeout(1500);
        r.after = await onPart(p); r.line = await doneLine(p); await p.screenshot({ path: `${OUT}/A3-${w}.png` });
      } catch (e) { err = String(e.message).split('\n')[0].slice(0, 160); }
      rec(`A3 Make it yours finished → wraps to Venue ${at}`, !err && r.before === 'meaning' && r.after === 'venue' && /Make it yours is done\./.test(r.line || ''), { err, ...r });
      await ctx.close(); }
    { const { ctx, p } = await boot(b, vp, seed('e2e-test-adv-done')); let err = null, r = {};
      try { const dt = wide(w) ? p.locator('[data-shell-side] [data-yp-part]', { hasText: 'Date & time' }).first() : null;
        if (!wide(w)) { await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click(); await p.waitForTimeout(400); await p.locator('[data-your-plan] [data-yp-part]', { hasText: 'Date & time' }).first().click({ timeout: 8000 }); }
        else await dt.click({ timeout: 8000 });
        await p.waitForTimeout(1500); r.on = await onPart(p); r.kits = await p.locator('[data-parts-kit]:not([data-under])').count(); await p.screenshot({ path: `${OUT}/A4-${w}.png` });
      } catch (e) { err = String(e.message).split('\n')[0].slice(0, 160); }
      rec(`A4 guard: an already-Done section stays put ${at}`, !err && r.on === 'date' && r.kits === 1, { err, ...r });
      await ctx.close(); }
    { const { ctx, p } = await boot(b, vp, seed('e2e-test-adv-day')); let err = null, r = {};
      try { if (wide(w)) await p.locator('[data-shell-place="day"]').first().click({ timeout: 8000 }); else await p.locator('[data-shell-tabs]').getByRole('button', { name: 'The Day', exact: true }).click({ timeout: 8000 });
        await p.waitForTimeout(800); await p.evaluate(() => { window.__toasts = []; setInterval(() => { const n = document.querySelector('.toast[role="status"]'); const t = n ? n.innerText.replace(/\s+/g, ' ').trim() : ''; if (t && !window.__toasts.includes(t)) window.__toasts.push(t); }, 80); });
        for (let i = 0; i < 20; i++) { const it = p.locator('[data-dayof-item]:not(.got)').first(); if (!(await it.count())) break; await it.click(); await p.waitForTimeout(200); }
        await p.waitForTimeout(800); r.collapsed = await p.locator('[data-dayof-collapsed]').count(); r.kits = await p.locator('[data-parts-kit]').count(); r.toasts = await p.evaluate(() => window.__toasts);
        r.onDay = wide(w) ? await p.locator('[data-shell-place="day"]').first().getAttribute('aria-current') : flat(await p.locator('.shell-tab.on').first().innerText().catch(() => null));
        await p.screenshot({ path: `${OUT}/A5-${w}.png` });
      } catch (e) { err = String(e.message).split('\n')[0].slice(0, 160); }
      rec(`A5 The Day: stays on The Day, says the rest opens on the day ${at}`, !err && r.collapsed > 0 && r.kits === 0 && (r.toasts || []).some((t) => /Before guests arrive is done\. The rest of the day opens on the day\./.test(t)), { err, ...r });
      await ctx.close(); }
  }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 8), sends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
