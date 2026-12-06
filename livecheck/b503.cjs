// #503 (a pasted email or phone saves apart from the name, with or without a comma; v2026.12.05.18) live check, read-only
// on hostv2, signed out (every non-GET aborted; Sentry / Turnstile listed, not counted). Local E2E_TEST_ plan with one
// existing guest (so the Guests kit's "Add names" sheet exists, as the spec seeds it); made-up people (@example.com,
// 555-01XX). The paste preview is read BEFORE saving; the lines are then added (saved to the local plan only) and the saved
// rows read. At 390 and 1194 (dark):
//  P1 "Ada Pine ada@example.com"            → name "Ada Pine", email ada@example.com
//  P2 "Bo Reed 555-0123", "Bo Reed (555) 555-0123" → name "Bo Reed", phone split from the name (kept as typed / formatted)
//  P3 "Cy Lane cy@example.com 555-0145"     → name "Cy Lane", email and phone both
//  P4 "Ada Pine, ada@example.com"           → the comma form still splits
//  P5 "Mary Ann Lee"                        → stays whole, no contact
//  E  0 page errors, 0 app sends
// Usage: node livecheck/b503.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b503';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const EV = { id: 'e2e-test-paste-split', name: 'E2E_TEST_ Supper at ours', type: 'Dinner Party', date: '2099-12-31', startTime: '19:00', createdAt: '2026-11-20',
  venue: 'The Willow Room', guestEstimate: 12, guestCountSource: 'host', guestMode: 'list', guestModeSource: 'host',
  plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', rsvpDeadline: '2099-12-20', vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Dana Wu', rsvp: '', email: 'dana.wu@example.com' }] };
const CASES = [
  ['P1 space-separated email', ['Ada Pine ada@example.com'], (s) => s[0] && s[0].name === 'Ada Pine' && s[0].email === 'ada@example.com' && !s[0].phone],
  ['P2 space-separated phone (two forms)', ['Bo Reed 555-0123', 'Bo Reed (555) 555-0123'], (s) => s.length === 2 && s.every((g) => g.name === 'Bo Reed' && /555/.test(g.phone || '') && !/\d/.test(g.name))],
  ['P3 email and phone', ['Cy Lane cy@example.com 555-0145'], (s) => s[0] && s[0].name === 'Cy Lane' && s[0].email === 'cy@example.com' && /555-?0145/.test(s[0].phone || '')],
  ['P4 comma form still works', ['Ada Pine, ada@example.com'], (s) => s[0] && s[0].name === 'Ada Pine' && s[0].email === 'ada@example.com'],
  ['P5 a name alone stays whole', ['Mary Ann Lee'], (s) => s[0] && s[0].name === 'Mary Ann Lee' && !s[0].email && !s[0].phone],
];
const rows = []; let bad = 0; const allErrs = []; let sends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };

async function boot(b, [w, h]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York' }); const p = await ctx.newPage();
  p.on('pageerror', (e) => allErrs.push(`${w} pageerror: ` + String(e.message).slice(0, 160)));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) sends++; return r.abort(); }
    return r.continue(); });
  await p.addInitScript((e) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EV);
  await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(1200);
  const tab = p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true });
  if (await tab.isVisible().catch(() => false)) { await tab.click(); await p.waitForTimeout(500); await p.locator('[data-your-plan] [data-yp-section="guests"]').first().click({ timeout: 10000 }).catch(() => {}); }
  else await p.locator('[data-shell-side] [data-side-section="guests"]').first().click({ timeout: 10000 }).catch(() => {});
  await p.waitForTimeout(1000);
  return { ctx, p, kit: p.locator('[data-guests-kit="guests"]') };
}

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[390, 844], [1194, 834]]) for (const [name, lines, ok] of CASES) {
    const at = '@' + vp[0];
    const { ctx, p, kit } = await boot(b, vp);
    let err = null, preview = [], saved = null;
    try { await kit.getByRole('button', { name: 'Add names' }).first().click({ timeout: 6000 }); await p.waitForTimeout(600);
      const sheet = p.locator('.gk-sheet').last(); await sheet.locator('#addname').fill(lines.join('\n'), { timeout: 8000 }); await p.waitForTimeout(600);
      preview = (await sheet.locator('[data-paste-preview] .row').allInnerTexts().catch(() => [])).map((t) => t.replace(/\s+/g, ' ').trim());
      await p.screenshot({ path: `${OUT}/${name.split(' ')[0]}-preview-${vp[0]}.png` });
      const add = sheet.getByRole('button', { name: /^Add( \d+ guests)?$/ }).first();   /* the sheet's own Add / Add N guests (class link) */ await add.click({ timeout: 5000 }); await p.waitForTimeout(900);
      saved = (await p.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].guests || [])).slice(1).map((g) => ({ name: g.name, email: g.email || '', phone: g.phone || '' }));
    } catch (e) { err = String(e.message).split('\n')[0].slice(0, 160); }
    rec(`${name} ${at}`, !err && !!saved && ok(saved), { lines, preview, saved, err });
    await ctx.close();
  }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 8), sends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
