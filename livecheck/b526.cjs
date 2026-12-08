// #526 (a signed-in host is never told to sign in; reply-link "not ready" message; v2026.12.08.1) SIGNED-OUT live check,
// read-only on hostv2 (every non-GET aborted; sms: taps caught). Only the signed-out side is visible without an account:
//  S1 a SAMPLE plan (the app's own "test-roster-final-count", edited as the PR's spec does): Guests → the pane's primary
//     action "Nudge …" sheet says it is a sample plan, nothing can be sent from it, and has NO "Sign in" and NO "Try again" button
//  S2 the same sheet for a made-up OWN plan that is signed out and not saved online (public lookup answered 404 inside this
//     test browser): still says to sign in, with a Sign in button (unchanged behavior)
//  S3 (sample) the Updates step says the same thing
// The signed-in side ("We couldn't confirm this plan is saved online yet… Try again") needs a session: not run here.
// At 390x844 and 1194x834 (dark). Usage: node livecheck/b526.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b526';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const API = 'ngw-events-api.onrender.com';
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const CODE = 'e2etestreplylink01';
const OWN = { id: 'e2e-test-reply-link', name: 'E2E_TEST_ Supper', type: 'Dinner Party', date: dateIn(12), createdAt: '2026-11-01T10:00:00.000Z', startTime: '19:00', startTimeSource: 'host', venue: 'The Test Room', venueCity: 'Annapolis, MD',
  rsvpCode: CODE, rsvpDeadline: dateIn(2), guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only',
  invitesSentAt: new Date(Date.now() - 5 * 864e5).toISOString(), invitesSentVia: 'link', budget: [], vendors: [], timeline: [],
  guests: [{ id: 'g1', name: 'Sam Example', rsvp: 'Yes', email: 'sam@example.com' }, { id: 'g3', name: 'Cy Example', phone: '(410) 555-0100' }] };
const SAMPLE_PATCH = { guestMode: 'list', guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(2), startTime: '19:00', startTimeSource: 'host',
  invitesSentAt: new Date(Date.now() - 5 * 864e5).toISOString(), invitesSentVia: 'link', guests: [{ id: 'trfc-g1', name: 'Sam Example', rsvp: 'Yes', email: 'sam@example.com' }, { id: 'trfc-g5', name: 'Cy Example', phone: '(410) 555-0100' }] };
const rows = []; let bad = 0; const allErrs = []; let sends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
const flat = (s) => String(s || '').replace(/\s+/g, ' ').trim();

async function boot(b, vp, own) {
  const ctx = await b.newContext({ viewport: { width: vp[0], height: vp[1] }, colorScheme: 'dark', timezoneId: 'America/New_York', hasTouch: vp[0] < 600 }); const p = await ctx.newPage();
  p.on('pageerror', (e) => allErrs.push(`${vp[0]} ` + String(e.stack || e.message).slice(0, 300)));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url()); if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (u.host === API && !['POST', 'PUT', 'PATCH', 'DELETE'].includes(q.method())) { if (u.pathname.startsWith('/api/public/invite/')) return r.fulfill({ status: 404, json: { ok: false } }); return r.continue(); }
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host) && !(u.host === API && /\/opened$/.test(u.pathname))) sends++; return r.abort(); } return r.continue(); });
  await p.addInitScript(([e, own_, sp]) => { window.open = () => null; try { navigator.share = async () => {}; navigator.clipboard.writeText = async () => {}; } catch {}
    window.addEventListener('click', (x) => { const a = x.target && x.target.closest && x.target.closest('a[href^="sms:"], a[href^="mailto:"]'); if (a) x.preventDefault(); }, true);
    try { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    if (own_) { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); }
    else { localStorage.setItem('ngw-hostv2-last-event', 'test-roster-final-count'); localStorage.setItem('ngw-hostv2-patch-test-roster-final-count', JSON.stringify(sp)); }
    localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark'); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, [OWN, own, SAMPLE_PATCH]);
  await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await p.waitForTimeout(3000);
  return { ctx, p };
}
async function toGuests(p, w) {
  if (w >= 1024) await p.locator('[data-side-section="guests"]').first().click({ timeout: 8000 });
  else { await p.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click({ timeout: 8000 }); await p.waitForTimeout(400); await p.locator('[data-your-plan] [data-yp-section="guests"]').first().click({ timeout: 8000 }); }
  await p.waitForTimeout(1500);
}
const dialogRead = (p) => p.evaluate(() => { const d = [...document.querySelectorAll('[role="dialog"]')].filter((x) => x.offsetParent).pop(); if (!d) return null;
  return { text: d.innerText.replace(/\s+/g, ' ').trim().slice(0, 700), buttons: [...d.querySelectorAll('button, a[href]')].filter((e) => e.offsetParent).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean) }; });

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[390, 844], [1194, 834]]) {
    const w = vp[0]; const at = '@' + w;
    for (const [key, own] of [['sample', false], ['own', true]]) {
      let err = null, d = null, upd = null; const { ctx, p } = await boot(b, vp, own);
      try { await toGuests(p, w);
        await p.screenshot({ path: `${OUT}/${key}-guests-${w}.png` });
        const prim = p.locator('[data-guests-kit] .action .primary').first(); await prim.waitFor({ timeout: 8000 }); const label = flat(await prim.innerText());
        await prim.click({ timeout: 5000 }); await p.waitForTimeout(1500); d = await dialogRead(p); if (d) d.opened = label; await p.screenshot({ path: `${OUT}/${key}-nudge-${w}.png` });
        await p.keyboard.press('Escape'); await p.waitForTimeout(600);
        const up = p.locator('[data-guests-kit] [data-step="updates"]').first(); if (await up.count()) { await up.click({ timeout: 4000 }).catch(() => {}); await p.waitForTimeout(1000);
          upd = flat(await p.locator('[data-view="updates"]').first().innerText({ timeout: 3000 }).catch(() => null)); await p.screenshot({ path: `${OUT}/${key}-updates-${w}.png` }); }
      } catch (e) { err = String(e.message).split('\n')[0].slice(0, 160); await p.screenshot({ path: `${OUT}/${key}-ERR-${w}.png` }).catch(() => {}); }
      const text = (d && d.text) || ''; const btns = (d && d.buttons) || [];
      if (key === 'sample') {
        rec(`S1b sample sheet says "This is a sample plan" once ${at} (#528; was twice on 9f61d625)`, !err && (text.match(/This is a sample plan/g) || []).length === 1, { times: (text.match(/This is a sample plan/g) || []).length });
        rec(`S1 sample plan: says so, no Sign in / Try again ${at}`, !err && /sample/i.test(text) && /nothing can be sent/i.test(text) && !btns.some((t) => /^sign in/i.test(t) || /try again/i.test(t)), { err, opened: d && d.opened, text: text.slice(0, 260), buttons: btns });
        rec(`S3 sample: Updates page says it is a sample ${at}`, !err && upd !== null && /sample/i.test(upd), { updates: (upd || '').slice(0, 240) });
      } else rec(`S2 own plan, signed out, not saved: Sign in as before ${at}`, !err && btns.some((t) => /sign in/i.test(t)) && !/sample/i.test(text), { err, opened: d && d.opened, text: text.slice(0, 260), buttons: btns });
      await ctx.close();
    }
  }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 4), sends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
