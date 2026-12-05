// CONTROL for b498 G2: the same paste with comma separators (the spec's form), dark 390 only.
// #498 (contact comes with the name, v2026.12.05.15) live check, read-only on hostv2, signed out (every non-GET aborted;
// Sentry / Turnstile listed, not counted). Fresh E2E_TEST_ plan, local only; made-up people (@example.com, 555-01XX).
// At 390 and 1194, light and dark, in the Guests kit:
//  G1 the add box has "Email or phone (optional)" (#addcontact) directly under the name (gap 0–24px)
//  G2 pasting "Ana Diaz ana@example.com" + "Ben Lee 555-0142" previews 2 guests with the contact split from the name;
//     adding saves {Ana Diaz, email} and {Ben Lee, phone} (local only)
//  G3 a row with no contact says "Add email or phone"; a row with one doesn't; tapping it opens the guest with Phone
//     focused, Phone ≤120px under Name (the contact fields sit right under Name)
//  E 0 page errors, 0 app sends
// Not covered live: the send sheet's "Can't reach yet" field (needs a signed-in send sheet; e2e test 6 covers it).
// Usage: node livecheck/b498.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b498';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const EV = { id: 'e2e-test-contact-name', name: 'E2E_TEST_ Supper at ours', type: 'Dinner Party', date: '2099-12-31', startTime: '19:00', createdAt: '2026-11-20',
  venue: 'The Willow Room', guestEstimate: 12, guestCountSource: 'host', guestMode: 'list', guestModeSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', rsvpDeadline: '2099-12-20', vendors: [], budget: [], timeline: [], guests: [] };
const EV_PASTE = { ...EV, id: 'e2e-test-contact-paste', guests: [{ id: 'g0', name: 'Dana Wu', rsvp: '', email: 'dana.wu@example.com' }] };   /* the spec seeds one guest so the Add names sheet exists */
const EV_ROWS = { ...EV, id: 'e2e-test-contact-rows', guests: [{ id: 'g1', name: 'Jo Park', rsvp: '' }, { id: 'g2', name: 'Pat Kim', rsvp: '', email: 'pat.kim@example.com' }] };
const rows = []; let bad = 0; const allErrs = []; let sends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
const T = async (l) => ((await l.first().innerText().catch(() => null)) || '').replace(/\s+/g, ' ').trim() || null;

async function boot(b, [w, h], theme, ev) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: theme, timezoneId: 'America/New_York' }); const p = await ctx.newPage();
  p.on('pageerror', (e) => allErrs.push(`${theme} ${w} pageerror: ` + String(e.message).slice(0, 160)));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) sends++; return r.abort(); }
    return r.continue(); });
  await p.addInitScript(([e, th]) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', th);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [ev, theme]);
  await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(1200);
  const tab = p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true });
  if (await tab.isVisible().catch(() => false)) { await tab.click(); await p.waitForTimeout(500); await p.locator('[data-your-plan] [data-yp-section="guests"]').first().click({ timeout: 10000 }).catch(() => {}); }
  else await p.locator('[data-shell-side] [data-side-section="guests"]').first().click({ timeout: 10000 }).catch(() => {});
  await p.waitForTimeout(1000);
  return { ctx, p, kit: p.locator('[data-guests-kit="guests"]') };
}
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guests || []);

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const theme of ['dark']) for (const vp of [[390, 844]]) {
    const at = `${theme} @${vp[0]}`;
    { const { ctx, p, kit } = await boot(b, vp, theme, EV);
      const name = kit.locator('#addname'); const contact = kit.locator('#addcontact');
      const vis = await contact.isVisible().catch(() => false); const label = vis ? await contact.getAttribute('aria-label') : null;
      const a = await name.boundingBox().catch(() => null); const c = await contact.boundingBox().catch(() => null); const gap = a && c ? Math.round(c.y - (a.y + a.height)) : null;
      await p.screenshot({ path: `${OUT}/add-box-${theme}-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      rec(`G1 add box has "Email or phone" under the name ${at}`, vis && label === 'Email or phone (optional)' && gap !== null && gap >= 0 && gap <= 24, { contactShown: vis, label, gapPx: gap });
      await ctx.close(); }
    { const { ctx, p, kit } = await boot(b, vp, theme, EV_PASTE);
      // G2 paste preview
      let err = null; let prev = []; let after = null;
      try { await kit.getByRole('button', { name: 'Add names' }).first().click({ timeout: 6000 }); await p.waitForTimeout(600);
        const sheet = p.locator('.gk-sheet').last(); await sheet.locator('#addname').fill('Ana Diaz, ana@example.com\nBen Lee, 555-0142', { timeout: 8000 }); await p.waitForTimeout(600);
        prev = (await sheet.locator('[data-paste-preview] .row').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
        await p.screenshot({ path: `${OUT}/paste-preview-${theme}-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
        await sheet.getByRole('button', { name: 'Add 2 guests' }).click({ timeout: 5000 }); await p.waitForTimeout(900);
        after = (await saved(p)).slice(1).map((g) => [g.name, g.email || '', g.phone || '']);
      } catch (e) { err = String(e.message).split('\n')[0].slice(0, 160); }
      const ana = prev[0] || '', ben = prev[1] || '';
      const split = prev.length === 2 && /Ana Diaz/.test(ana) && /ana@example\.com/.test(ana) && /Ben Lee/.test(ben) && /555-0142/.test(ben);
      const savedOk = !!after && after.length === 2 && after[0][0] === 'Ana Diaz' && after[0][1] === 'ana@example.com' && after[1][0] === 'Ben Lee' && /555-?0142/.test(after[1][2]);
      rec(`G2 pasted lines preview with contact split from the name ${at}`, !err && split && savedOk, { err, preview: prev, saved: after });
      await ctx.close(); }
    { const { ctx, p, kit } = await boot(b, vp, theme, EV_ROWS);
      const group = kit.locator('[data-group="pending"]'); if ((await group.getAttribute('aria-expanded').catch(() => 'true')) !== 'true') await group.click().catch(() => {}); await p.waitForTimeout(400);
      const jo = kit.locator('[data-guest="g1"]'); const reach = await T(jo.locator('[data-reach]')); const patReach = await kit.locator('[data-guest="g2"] [data-reach]').count();
      await jo.click({ timeout: 6000 }).catch(() => {}); await p.waitForTimeout(800);
      const phone = p.locator('input[aria-label="Phone"]:visible').first(); const focused = await phone.evaluate((e) => document.activeElement === e).catch(() => false);
      const n = await p.locator('input[aria-label="Name"]:visible').first().boundingBox().catch(() => null); const ph = await phone.boundingBox().catch(() => null);
      const dy = n && ph ? Math.round(ph.y - n.y) : null;
      await p.screenshot({ path: `${OUT}/guest-sheet-${theme}-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      rec(`G3 "Add email or phone" opens on Phone, right under Name ${at}`, reach === 'Add email or phone' && patReach === 0 && focused && dy !== null && dy <= 120, { joReach: reach, patReachCount: patReach, phoneFocused: focused, phoneBelowNamePx: dy });
      await ctx.close(); }
  }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 8), sends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
