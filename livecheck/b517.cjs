// #517 (Venue finished on the Space sheet moves on when that sheet closes) RECORDER + check, read-only on hostv2, signed
// out (every non-GET aborted; Sentry / Turnstile listed, not counted). Mirrors the PR's own spec: the Thanksgiving fixture
// (every food call settled), Make it yours answered, Venue confirmed, rain plan "Indoors". Venue's last step is the
// space & access, answered on the Space, seats & helpers sheet ("Check the space" → "Add note for Parking & access" → Save).
// At 390x844 and 1194x834 (dark). Records, after the sheet is closed with Escape:
//  V1 where the app lands (the Venue page, or the next open section)
//  V2 the "✓ Venue is done." line and its Undo
//  V3 the Venue row's state
//  After #517: lands on the next open section with "✓ Venue is done. Undo"; Undo returns to Venue.
// Usage: node livecheck/b517.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b517';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const d = (n) => { const x = new Date(); x.setDate(x.getDate() + n); return x.toISOString().slice(0, 10); };
const ALL_SET = { hosting_model: 'Host cooks the turkey and core dishes, guests bring sides and desserts', turkey_method: 'Roasted in the oven', dietary_table: 'Nobody — the traditional menu works for everyone', service_style: 'Sit-down — everyone at the table', serve_time: 'Late afternoon, around 4 or 5', overnight_guests: 'No — everyone is local' };
const EV = { id: 'e2e-test-venue-done', name: 'E2E_TEST_ Venue', type: 'Thanksgiving Hosting', date: d(20), startTime: '16:00', startTimeSource: 'host', venue: 'Home', venueKind: 'home', venueAddress: '12 Oak St, Austin, TX 78701', venueCity: 'Austin, TX',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', totalBudget: 60000, budget: [], vendors: [], timeline: [], createdAt: new Date().toISOString(), foodChoices: ALL_SET,
  honoree: 'Grandma Test', meaning_why: 'Her first year hosting', hashtag: 'TestTable', must_have_moment: 'The toast', venueConfirmed: true, rainPlan: 'Indoors',
  guests: Array.from({ length: 12 }, (_, i) => ({ id: 'g' + i, name: 'Guest Test ' + (i + 1), rsvp: 'Yes', email: 'guest' + (i + 1) + '@example.com' })) };
const rows = []; let bad = 0; const allErrs = []; let sends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const wide = (w) => w >= 1024;
const onPart = (p) => p.evaluate(() => { const k = document.querySelector('[data-parts-kit]:not([data-under]), [data-guests-kit]'); const dlg = [...document.querySelectorAll('[role="dialog"]')].filter((x) => x.offsetParent).pop();
  return { kit: k ? (k.getAttribute('data-parts-kit') || k.getAttribute('data-guests-kit')) : null, dialog: dlg ? (dlg.getAttribute('aria-label') || dlg.innerText.split('\n')[0]).slice(0, 40) : null }; });

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[390, 844], [1194, 834]]) {
    const w = vp[0]; const at = '@' + w;
    const ctx = await b.newContext({ viewport: { width: w, height: vp[1] }, colorScheme: 'dark', timezoneId: 'America/New_York', hasTouch: w < 600 }); const p = await ctx.newPage();
    p.on('pageerror', (e) => allErrs.push(`${w} ` + String(e.stack || e.message).slice(0, 300)));
    await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url()); if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
      if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) sends++; return r.abort(); } return r.continue(); });
    await p.addInitScript((e) => { window.open = () => null; try { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
      localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
      localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
    await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await p.waitForTimeout(2500);
    let err = null, r = {};
    try {
      if (wide(w)) await p.locator('[data-side-section="venue"]').first().click({ timeout: 8000 });
      else { await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click({ timeout: 8000 }); await p.waitForTimeout(400); await p.locator('[data-your-plan] [data-yp-section="venue"]').first().click({ timeout: 8000 }); }
      await p.waitForTimeout(1200); r.start = await onPart(p);
      await p.locator('[data-parts-kit="venue"]:not([data-under]) [data-part-action]').first().click({ timeout: 6000 }); await p.waitForTimeout(1200);
      const sheet = p.locator('.sheet[role="dialog"]').last(); r.sheet = await onPart(p);
      await sheet.getByRole('button', { name: 'Add note for Parking & access' }).click({ timeout: 6000 });
      await sheet.getByRole('textbox', { name: 'Parking & access' }).fill('Street parking on Oak St; the driveway is for loading.');
      await sheet.getByRole('button', { name: 'Save', exact: true }).click({ timeout: 6000 }); await p.waitForTimeout(900);
      r.sheetStillOpen = await sheet.isVisible().catch(() => false);
      await p.screenshot({ path: `${OUT}/1-sheet-saved-${w}.png` });
      await p.evaluate(() => { window.__t = []; });
      await p.keyboard.press('Escape'); await p.waitForTimeout(1800);
      r.landed = await onPart(p);
      const dn = p.locator('[data-done]', { hasText: /is done\./ }).first(); const dn0 = (await dn.count()) ? dn : p.locator('[data-done]').first();
      r.line = flat(await dn0.innerText({ timeout: 1000 }).catch(() => null)) || null;
      r.undo = await dn0.getByRole('button', { name: 'Undo' }).count();
      r.venueRow = wide(w) ? await p.locator('[data-side-section="venue"] [data-yp-state]').first().getAttribute('data-yp-state').catch(() => null) : null;
      await p.screenshot({ path: `${OUT}/2-after-close-${w}.png` });
      if (r.undo) { await dn0.getByRole('button', { name: 'Undo' }).first().click(); await p.waitForTimeout(1200); r.afterUndo = await onPart(p); await p.screenshot({ path: `${OUT}/3-after-undo-${w}.png` }); }
    } catch (e) { err = String(e.message).split('\n')[0].slice(0, 160); await p.screenshot({ path: `${OUT}/ERR-${w}.png` }).catch(() => {}); }
    rec(`V1 closing the sheet leaves Venue ${at}`, !err && !!r.landed && r.landed.kit !== 'venue' && !r.landed.dialog, { err, start: r.start, sheetOpen: r.sheet, sheetKeptOnSave: r.sheetStillOpen, landed: r.landed });
    rec(`V2 "✓ Venue is done." with Undo ${at}`, !err && /Venue is done\./.test(r.line || '') && r.undo > 0, { line: r.line, undo: r.undo });
    rec(`V3 Undo returns to Venue ${at} (vacuous before the fix: only undoes the save)`, !err && !!r.afterUndo && r.afterUndo.kit === 'venue', { afterUndo: r.afterUndo, venueRowBeforeUndo: r.venueRow });
    await ctx.close();
  }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 4), sends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
