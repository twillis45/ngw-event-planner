// #511 (the guest's yes says it once) live check, hostv2 guest RSVP page, signed out. Mirrors hostv2/e2e/theGuestsYesSaysItOnce.
// The invite is FAKE: the API host's /api/public/invite/<code> is answered in this browser with a made-up event, and the
// reply POST to /api/public/rsvp/<code> is answered in this browser too (it never leaves the test browser, counted as
// "mockedSubmit", not a send). Every other non-GET is aborted. Made-up guest "Casey Example". At 390x844 and 1032x1376:
//  Y1 after "Yes, I'm in" + Send my reply → "You're in"; the event name shows once on the card (section.inv2)
//  Y2 "have said yes" does not appear; "You + 1 other going" does
//  Y3 the countdown (.inv2-count) keeps its font size from before the reply, and that size is > 24px
//  E  0 page errors, 0 real sends (the invite "…/opened" ping is aborted and listed, not counted, like Sentry)
// Usage: node livecheck/b511.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b511';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const API = 'ngw-events-api.onrender.com';
const CODE = 'e2e-test-says-once-01';
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const EVENT = { id: 'e2e-test-says-once', name: 'E2E_TEST_ Supper', type: 'Dinner Party', date: dateIn(9), startTime: '19:00', venue: 'The Test Room', rsvpCode: CODE, goingCount: 1 };
const rows = []; let bad = 0; const allErrs = []; let sends = 0; let mockedSubmit = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [{ width: 390, height: 844 }, { width: 1032, height: 1376 }]) {
    const at = '@' + vp.width; let err = null, text = '', before = null, after = null;
    const ctx = await b.newContext({ viewport: vp, colorScheme: 'light', timezoneId: 'America/New_York' }); const p = await ctx.newPage();
    p.on('pageerror', (e) => allErrs.push(`${vp.width} pageerror: ` + String(e.message).slice(0, 160)));
    await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url()); const write = !['GET', 'HEAD', 'OPTIONS'].includes(q.method());
      if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
      if (u.host === API) {
        if (u.pathname === `/api/public/invite/${CODE}` && !write) return r.fulfill({ status: 200, json: { ok: true, event: EVENT } });
        if (u.pathname === `/api/public/rsvp/${CODE}` && q.method() === 'POST') { mockedSubmit++; return r.fulfill({ status: 200, json: { ok: true, submitted_at: new Date().toISOString() } }); }
        if (!write) return r.fulfill({ status: 404, json: { detail: 'not found' } });
      }
      if (write) { const k = q.method() + ' ' + u.host + (u.host === API ? u.pathname : ''); writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host) && !(u.host === API && /\/opened$/.test(u.pathname))) sends++; return r.abort(); }
      return r.continue(); });
    await p.addInitScript(() => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null; });
    try {
      await p.goto(BASE + '?noanalytics=1&rsvp=' + CODE, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
      const yes = p.getByRole('radio', { name: /Yes, I.m in/i }).first(); await yes.waitFor({ timeout: 15000 });
      await p.waitForTimeout(2600);
      const size = () => p.locator('.inv2-count').first().evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
      before = await size().catch(() => null);
      await p.screenshot({ path: `${OUT}/before-${vp.width}.png` });
      await yes.click();
      await p.getByRole('textbox', { name: 'Your name' }).fill('Casey Example');
      await p.getByRole('button', { name: /^Send my reply$/ }).click();
      await p.getByText(/You’re in/).first().waitFor({ timeout: 10000 });
      await p.waitForTimeout(800);
      text = await p.locator('section.inv2').first().innerText();
      after = await size().catch(() => null);
      await p.screenshot({ path: `${OUT}/after-yes-${vp.width}.png` });
    } catch (e) { err = String(e.message).split('\n')[0].slice(0, 160); }
    const cnt = (re) => (text.match(re) || []).length;
    rec(`Y1 event name once after yes ${at}`, !err && cnt(/E2E_TEST_ Supper/g) === 1, { err, nameCount: cnt(/E2E_TEST_ Supper/g) });
    rec(`Y2 one head-count line ${at}`, !err && cnt(/have said yes/g) === 0 && /You \+ 1 other going/.test(text),
      { saidYes: cnt(/have said yes/g), youPlus: (text.match(/You \+ \d+ others? going/) || [null])[0] });
    rec(`Y3 countdown keeps its size ${at}`, !err && before !== null && after === before && before > 24, { before, after });
    fs.writeFileSync(`${OUT}/card-${vp.width}.txt`, text);
    await ctx.close();
  }
  rec('E errors + real sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 8), sends, mockedSubmit, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
