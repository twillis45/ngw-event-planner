// Guests end to end, SIGNED IN, real delivery to the guest test aliases only (owner, 11/29: "Make sure signed in workflow
// is covered too" + "Yes real delivery"). Plan made first with signedin-kit.cjs create (TESTID). 390 only.
//   PHASE=walk|nudge|lock|post TESTID=<id> GUEST_ALIASES=<a,b> [GUEST_NAMES="Ada Pine (test),Bo Reed (test)"] node livecheck/guests-e2e-signedin.cjs <state> <out>
// walk: answer the questions, add the names, give each guest an alias email in the guest sheet, review the invite, Send by email.
// Guard (as deliver.cjs): writes only for TESTID; a person-reaching request only if every email in it is an alias or the
// host's own, no phone, not an SMS path. Studio settings never. Addresses masked in everything saved; no screenshots.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const [STATE, OUTD] = process.argv.slice(2); const PHASE = process.env.PHASE || 'walk'; const ID = process.env.TESTID;
const GA = (process.env.GUEST_ALIASES || '').toLowerCase().split(',').filter(Boolean); const NAMES = (process.env.GUEST_NAMES || 'Ada Pine (test),Bo Reed (test)').split(',');
if (!ID || GA.length < NAMES.length) throw new Error('TESTID and one alias per guest required');
const U = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/?noanalytics=1';
const PEOPLE = /communication|\/invite|nudge|\/sms|\/email|\/send|broadcast|\/text|announcement|\/updates?\b|\/post\b|notify|message/i;
let HOST = ''; const mask = (t) => String(t).replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, (e) => (GA.includes(e.toLowerCase()) ? '<guest-alias-' + (GA.indexOf(e.toLowerCase()) + 1) + '>' : e.toLowerCase() === HOST ? '<host>' : '<OTHER-EMAIL>')).replace(/rsvp=[A-Za-z0-9_-]+/g, 'rsvp=<code>');
fs.mkdirSync(OUTD, { recursive: true });
(async () => { const st = JSON.parse(fs.readFileSync(STATE, 'utf8')); try { HOST = JSON.parse(st.origins[0].localStorage[0].value).user.email.toLowerCase(); } catch {}
  const r = { phase: PHASE, stages: [], net: [], people: [], errs: [] };
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, timezoneId: 'America/New_York', storageState: STATE });
  await ctx.route('**/*', (rt) => { const q = rt.request(); const m = q.method(); const u = new URL(q.url()); if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue();
    const body = q.postData() || ''; const tag = m + ' ' + u.host + u.pathname; const mine = body.includes(ID) || u.pathname.includes(ID) || decodeURIComponent(u.search).includes(ID); let ok = false, why = '';
    if (/sentry\.io/.test(u.host)) why = 'telemetry'; else if (/studio_settings/.test(u.pathname)) why = 'studio settings never';
    else if (PEOPLE.test(u.pathname) || /@/.test(body)) { const ems = (body.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || []).map((e) => e.toLowerCase()); const phones = body.match(/\(?\d{3}\)?[ .-]?\d{3}[ .-]\d{4}/g) || [];
      ok = mine && !/\/sms|\/text/i.test(u.pathname) && !phones.length && ems.every((e) => GA.includes(e) || e === HOST); why = ok ? (PEOPLE.test(u.pathname) ? 'REAL to test aliases' : 'test plan') : 'failed alias guard';
      if (PEOPLE.test(u.pathname)) r.people.push({ tag, ok, emails: ems.map(mask), phones: phones.length }); }
    else if (/supabase\.co$/.test(u.host) && /^\/auth\/v1\//.test(u.pathname)) ok = true; else if (mine && (/supabase\.co$/.test(u.host) || /onrender\.com$/.test(u.host))) ok = true; else why = 'not the test plan';
    r.net.push((ok ? 'ALLOW ' : 'BLOCK ') + tag + (why ? ' [' + why + ']' : '')); return ok ? rt.continue() : rt.abort(); });
  await ctx.addInitScript(() => { try { Object.defineProperty(navigator, 'share', { value: async () => {}, configurable: true }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => {} }, configurable: true }); } catch {} window.open = () => null; });
  if (PHASE === 'lock') await ctx.addInitScript((at) => { const T = new Date(at).getTime(); const D = Date; class F extends D { constructor(...a) { super(...(a.length ? a : [T])); } static now() { return T; } } window.Date = F; }, process.env.LOCK_AT || '2026-12-14T15:00:00-05:00');
  const p = await ctx.newPage(); p.setDefaultTimeout(10000); p.on('pageerror', (e) => r.errs.push(String(e.message).slice(0, 140)));
  const snap = async (stage, extra = {}) => { const s = await p.evaluate(() => { const root = document.querySelector('.gk'); if (!root) return { gk: false }; const vis = (e) => e.getBoundingClientRect().width > 0;
      const steps = [...root.querySelectorAll('[data-step]')].filter(vis).map((e) => e.getAttribute('data-step') + ':' + e.getAttribute('data-state') + ':' + e.innerText.replace(/\s+/g, ' ').trim().slice(0, 30)); const q = (root.querySelector('.gk-q') || {}).innerText || null;
      return { gk: true, q, steps, now: (steps.find((x) => x.split(':')[1] === 'now') || '').split(':')[0] || null, head: (root.innerText.match(/\d+ coming[^\n]{0,50}|Planning for \d+[^\n]{0,30}/) || [null])[0], controls: [...root.querySelectorAll('button,a[href],input,select,textarea')].filter(vis).length }; });
    const x = { stage, ...s, ...extra }; r.stages.push(x); console.log('stage', stage.padEnd(16), mask(JSON.stringify({ now: x.now, q: x.q, head: x.head, steps: (x.steps || []).join(' | '), ctl: x.controls, ...extra })).slice(0, 420)); };
  const click = async (re, scope = '.gk button:visible, .gk-sheet button:visible') => { const bt = p.locator(scope).filter({ hasText: re }); if (!(await bt.count())) return null; const t = (await bt.first().innerText()).trim(); await bt.first().click(); await p.waitForTimeout(1200); return t; };
  // Open the test plan's Guests kit (wait for the account's plans, pick the test plan, reload).
  await p.goto(U); await p.evaluate(() => { localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); });
  await p.goto(U + '&elegant=1&guests=kit', { waitUntil: 'networkidle' }).catch(() => {}); for (let i = 0; i < 20; i++) { if (await p.evaluate((id) => JSON.parse(localStorage.getItem('ngw-events') || '[]').some((e) => e.id === id), ID)) break; await p.waitForTimeout(1000); }
  await p.evaluate((id) => localStorage.setItem('ngw-hostv2-last-event', id), ID); await p.reload({ waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(3500);
  if ((await p.evaluate(() => localStorage.getItem('ngw-hostv2-last-event'))) !== ID) { console.log('NOT ON TEST PLAN — stopping'); await b.close(); process.exit(2); }
  await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click(); await p.waitForTimeout(500); await p.locator('[data-door]', { hasText: /Guest/ }).first().click(); await p.waitForTimeout(1500);
  try {
    if (PHASE === 'walk') {
      await snap('start');
      for (const re of [/list names/i, /^Not this time$/i, /^Adults only$/i, /Our sugg|December/i, /^Plan for/i]) { const s = await p.evaluate(() => (document.querySelector('.gk .gk-q') || {}).innerText || null); if (!s) break; if (!(await click(re))) { const t = await click(/^Plan for|list names|Not this time|Adults only|Our sugg/i); if (!t) break; } }
      await snap('after-questions');
      const named = await p.evaluate(() => /\d+ named/.test((document.querySelector('.gk [data-step="names"]') || {}).innerText || '')); if (!named) {
      if (!(await p.locator('#addname').count())) { const sw = await click(/Switch to a list of names/); await snap('switched-to-names', { switched: sw }); }
      if (!(await p.locator('#addname').isVisible().catch(() => false))) await click(/^Add names$/); await p.locator('#addname').fill(NAMES.join('\n')); await p.waitForTimeout(300); await p.locator('.gk-sheet button:visible, .gk button:visible').filter({ hasText: /^Add (\d+|names|them)/ }).last().click().catch(() => {}); await p.waitForTimeout(1200);
      await p.locator('.gk-sheet').last().getByRole('button', { name: /^Done$/ }).click().catch(() => {}); await p.waitForTimeout(800); await snap('after-names');
      for (let i = 0; i < NAMES.length; i++) { const grp = p.locator('.gk button[data-group]', { hasText: /No reply/ }); if (await grp.count() && !(await p.locator('[data-guest]').filter({ hasText: NAMES[i] }).first().isVisible().catch(() => false))) { await grp.first().click(); await p.waitForTimeout(400); }
        await p.locator('[data-guest]').filter({ hasText: NAMES[i] }).first().click(); await p.waitForTimeout(900); const em = p.locator('.gk-sheet input[type=email], .gk-sheet input[aria-label="Email"], [data-detail] input[type=email]').first(); await em.fill(GA[i]); await em.press('Tab'); await p.waitForTimeout(900);
        await p.locator('.gk-sheet').last().getByRole('button', { name: /^Done$/ }).click().catch(() => {}); await p.waitForTimeout(700); }
      await snap('after-emails'); }
      // Before any real send: the server copy of the plan must hold only alias emails and no phones.
      const srv = await p.evaluate((id) => { const e = JSON.parse(localStorage.getItem('ngw-events') || '[]').find((x) => x.id === id); return e ? e.guests.map((g) => ({ e: (g.email || '').toLowerCase(), ph: !!g.phone })) : null; }, ID);
      const safe = srv && srv.length === NAMES.length && srv.every((g) => GA.includes(g.e) && !g.ph); console.log('alias-only guests before send:', safe); if (!safe) throw new Error('guest list not alias-only; refusing to send');
      await click(/^Review your invite$/);
      // The invite holds back while the street address is missing: set a made-up one on this test plan (a write to TESTID only).
      if (/The street address Missing/.test((await p.locator('.gk').last().innerText()).replace(/\s+/g, ' '))) { await click(/^Set where it is$/); const home = p.getByRole('button', { name: /private home/ }); if (await home.count()) { await home.first().click(); await p.waitForTimeout(500); }
        await p.locator('[data-venue-field]').first().fill('123 Example St, Springfield, VA 22150'); await p.locator('[data-venue-field]').first().locator('xpath=following::button[normalize-space()="Save"][1]').click(); await p.waitForTimeout(2500);
        await p.getByRole('button', { name: /^Done$/ }).last().click().catch(() => {}); await p.waitForTimeout(1200); await snap('address-set', { missing: /The street address Missing/.test((await p.locator('.gk').last().innerText()).replace(/\s+/g, ' ')) }); }
      console.log('invite page:', mask((await p.locator('.gk').innerText()).replace(/\s+/g, ' ')).slice(0, 200)); const send = p.locator('[data-open-send]'); if (await send.count()) { await send.first().click(); await p.waitForTimeout(1500); }
      const sheet = (await p.locator('.gk-sheet').last().innerText().catch(() => '')).replace(/\s+/g, ' '); console.log('send sheet:', mask(sheet).slice(0, 220));
      const sent = await click(/^Send to \d+ by email$/, '.gk-sheet button:visible'); await p.waitForTimeout(2500); const result = (await p.locator('[data-send-result]').first().innerText().catch(() => '')).trim();
      await p.locator('.gk-sheet').last().getByRole('button', { name: /^Done$/ }).click().catch(() => {}); await p.waitForTimeout(700); const bk = p.locator('.gk').getByRole('button', { name: /Back to Guests/ }); if (await bk.count()) { await bk.first().click(); await p.waitForTimeout(900); }
      await snap('after-send', { pressed: sent, result });
    } else if (PHASE === 'nudge') { await snap('before-nudge'); const n = await click(/^Nudge the/); const btn = await click(/^Email the nudge/, '.gk-sheet button:visible'); await p.waitForTimeout(2000); await p.locator('.gk-sheet').last().getByRole('button', { name: /^Done$/ }).click().catch(() => {}); await p.waitForTimeout(700); await snap('after-nudge', { opened: n, pressed: btn });
    } else if (PHASE === 'lock') { await snap('day-after-reply-by'); const l = await click(/^Lock the count$/); const s = await click(/^(Set it at|Lock)/, '.gk-sheet button:visible'); await p.locator('.gk-sheet').last().getByRole('button', { name: /^Done$/ }).click().catch(() => {}); await p.waitForTimeout(800); await snap('after-lock', { opened: l, pressed: s });
    } else if (PHASE === 'post') { await click(/^Updates and questions/); const box = p.locator('.gk textarea').first(); await box.fill(process.env.POST_TEXT || 'E2E_TEST_ update: street parking only.'); await p.waitForTimeout(400); const pst = await click(/^Post the update/); await p.waitForTimeout(2000); await snap('after-post', { pressed: pst, text: (await p.locator('.gk').innerText()).replace(/\s+/g, ' ').match(/Posted[^.]*\./) });
    }
  } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 160); console.log('ERROR', r.error); }
  console.log('PEOPLE', mask(JSON.stringify(r.people))); console.log('BLOCKED', JSON.stringify([...new Set(r.net.filter((x) => /^BLOCK/.test(x) && !/sentry/.test(x)))])); console.log('errs', r.errs.length);
  fs.writeFileSync(path.join(OUTD, 'e2e-' + PHASE + '.json'), mask(JSON.stringify(r, null, 1))); await b.close(); })();
