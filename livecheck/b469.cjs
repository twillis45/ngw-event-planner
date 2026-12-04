// #469 (invite opens on the guest page + ZIP one-source, v2026.12.04.7) live check, read-only on hostv2:
// every non-GET aborted, analytics answered here, share / clipboard / window.open stubbed. Plans: E2E_TEST_ seeds
// built from the guestsAuditSeed fixture (b459-guestsAuditSeed.json), local only. Checks:
//  1 Your invite starts on the guest-page preview (frame first, at the top), then three rows Message / Rules / Design
//  2 each row opens its own page (title Message / Rules / Design this page) and Back returns to Your invite
//  3 a suggested (unconfirmed) start time: Send is off, the lit button reads "That's right"; one tap confirms it locally
//  4 typing "Austin TX 78701" into the in-row place fix saves venueZip 78701 and venueState TX (local storage only)
//  5 0 console / page errors across all of it
// Usage: node livecheck/b469.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b469';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const SEED = JSON.parse(fs.readFileSync(__dirname + '/b459-guestsAuditSeed.json', 'utf8'));
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const BASEPLAN = { ...SEED.plan, name: 'E2E_TEST_ ' + (SEED.plan.name || 'Invite check'), date: dateIn(16), rsvpDeadline: dateIn(8), inviteStyle: 'auto' };
const NO_PLACE = { ...BASEPLAN, venueKind: '', venueAddress: '', venueCity: '', venueState: '', venueZip: '', venueStreet: '', venue: '' };
const rows = []; let bad = 0;
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
const TITLE = '.sheet #sheet-title, [data-parts-kit]:not([data-under]) h1.lt, [data-guests-kit] h1.lt';

async function open(b, ev, w = 390, h = 844) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York' }); const p = await ctx.newPage();
  const errs = []; const aborted = [];
  p.on('pageerror', (e) => errs.push('pageerror: ' + String(e.message).slice(0, 160)));
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|net::|Failed to load resource/.test(m.text())) errs.push('console: ' + m.text().slice(0, 160)); });
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (/nominatim\.openstreetmap\.org/.test(u.host)) return r.fulfill({ status: 200, json: [] });
    if (u.host === 'ngw-events-api.onrender.com' && u.pathname.startsWith('/api/public/invite/')) return r.fulfill({ status: 200, json: { ok: true, event: { id: ev.id, name: ev.name, type: ev.type, date: ev.date, rsvpCode: ev.rsvpCode, goingCount: 0 } } });
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { aborted.push(q.method() + ' ' + u.host + u.pathname); return r.abort(); }
    return r.continue(); });
  await p.addInitScript((e) => {
    navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    // Only the top document is seeded: the guest-page preview is a sandboxed frame where storage throws (our error, not the app's).
    try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await p.goto(BASE + '?noanalytics=1&elegant=1&open=invite', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.locator('[data-guests-kit="invite"]').waitFor({ timeout: 15000 }).catch(() => {}); await p.waitForTimeout(800);
  return { ctx, p, errs, aborted };
}
const title = (p) => p.locator(TITLE).last().innerText().then((t) => t.trim()).catch(() => null);
const saved = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true }); const allErrs = [];
  // 1 + 2: preview first, three rows, each its own page (390 and 1440)
  for (const [w, h] of [[390, 844], [1440, 900]]) {
    const { ctx, p, errs } = await open(b, BASEPLAN, w, h); const kit = p.locator('[data-guests-kit="invite"]');
    const t0 = await title(p);
    const frame = await kit.locator('[data-preview-frame]').first().boundingBox().catch(() => null);
    const rowKeys = await kit.locator('[data-invite-row]').evaluateAll((els) => els.map((e) => e.getAttribute('data-invite-row'))).catch(() => []);
    const rowText = await kit.locator('[data-invite-row] .nm').allInnerTexts().catch(() => []);
    const firstRow = await kit.locator('[data-invite-row]').first().boundingBox().catch(() => null);
    const kitTop = await kit.boundingBox().catch(() => null);
    await p.screenshot({ path: `${OUT}/invite-${w}.jpg`, type: 'jpeg', quality: 70 });
    const previewFirst = !!frame && !!firstRow && firstRow.y > frame.y + frame.height - 1;
    rec(`1 preview-first @${w}`, t0 === 'Your invite' && previewFirst && JSON.stringify(rowKeys) === '["message","rules","design"]',
      { title: t0, frame: frame && { y: Math.round(frame.y - (kitTop ? kitTop.y : 0)), absY: Math.round(frame.y), h: Math.round(frame.height) }, rowKeys, rowText: rowText.map((s) => s.replace(/\s+/g, ' ')) });
    for (const [key, want] of [['message', 'Message'], ['rules', 'Rules'], ['design', 'Design this page']]) {
      await kit.locator(`[data-invite-row="${key}"]`).click({ timeout: 8000 }).catch(() => {}); await p.waitForTimeout(900);
      const t = await title(p); const gk = await p.locator('[data-guests-kit]').last().getAttribute('data-guests-kit').catch(() => null);
      const sheet = await p.locator('.sheet').count();
      await p.screenshot({ path: `${OUT}/row-${key}-${w}.jpg`, type: 'jpeg', quality: 60 });
      await p.locator('[data-guests-kit]:not([data-guests-kit="invite"]) .backbtn').last().click({ timeout: 5000 }).catch(() => p.goBack()); await p.waitForTimeout(900);
      const back = await title(p);
      rec(`2 row ${key} @${w}`, t === want && gk === `invite-${key}` && sheet === 0 && back === 'Your invite', { title: t, kit: gk, sheets: sheet, backTo: back });
    }
    allErrs.push(...errs); await ctx.close();
  }
  // 3: unconfirmed start time → "That's right"
  { const { ctx, p, errs } = await open(b, { ...BASEPLAN, startTimeSource: 'derived' }); const kit = p.locator('[data-guests-kit="invite"]');
    const gap = await kit.locator('[data-gap="time"]').innerText().catch(() => null);
    const sugg = await kit.locator('[data-time-suggested]').innerText().catch(() => null);
    const sendOff = await kit.locator('[data-open-send]').isDisabled().catch(() => null);
    const why = await kit.locator('[data-send-why]').innerText().catch(() => null);
    const lit = await kit.locator('.primary:visible:not([disabled])').allInnerTexts().catch(() => []);
    await p.screenshot({ path: `${OUT}/time-unconfirmed-390.jpg`, type: 'jpeg', quality: 70 });
    await kit.locator('.primary:visible:not([disabled])').first().click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(900);
    const after = await saved(p); const done = await kit.locator('[data-done]').innerText().catch(() => null);
    rec('3 missing time → That’s right', /Not confirmed/.test(gap || '') && sendOff === true && lit.length === 1 && lit[0].trim() === 'That’s right' && after.startTimeSource === 'host',
      { gap: gap && gap.replace(/\s+/g, ' ').slice(0, 140), suggested: sugg, sendOff, why, lit, afterTap: { startTimeSource: after.startTimeSource, startTime: after.startTime }, done: done && done.replace(/\s+/g, ' ') });
    allErrs.push(...errs); await ctx.close(); }
  // 4: "Austin TX 78701" in the in-row place fix
  { const { ctx, p, errs } = await open(b, NO_PLACE); const row = p.locator('[data-guests-kit="invite"] [data-gap="place"]');
    let how = 'label';
    const inp = row.getByLabel('Where it is'); if (!(await inp.count())) how = 'first input';
    await (how === 'label' ? inp : row.locator('input').first()).fill('Austin TX 78701', { timeout: 8000 }).catch((e) => { how += ' FAIL ' + e.message.split('\n')[0]; });
    await row.locator('[data-place-save]').click({ timeout: 5000 }).catch(() => row.getByRole('button', { name: 'Save', exact: true }).click({ timeout: 3000 }).catch(() => {}));
    await p.waitForTimeout(1200);
    const e = await saved(p); const venue = Object.fromEntries(Object.entries(e).filter(([k]) => /^venue/.test(k)));
    await p.screenshot({ path: `${OUT}/place-austin-390.jpg`, type: 'jpeg', quality: 70 });
    rec('4 Austin TX 78701 → ZIP+state', venue.venueZip === '78701' && venue.venueState === 'TX', { how, venue });
    allErrs.push(...errs); await ctx.close(); }
  rec('5 console/page errors', allErrs.length === 0, { errs: allErrs.slice(0, 8) });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
