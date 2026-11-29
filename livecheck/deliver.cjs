// Real-delivery check (owner, 11/29 "Yes real delivery"). Signed in with a saved session (path argument, never committed).
//   MODE=dry|real ACT=invite|nudge|update GUEST_ALIASES=<a,b> TESTID=<plan id> node livecheck/deliver.cjs <statefile> <outdir>
// dry: every person-reaching request is blocked and its path + recipients are recorded. real: it goes through only if it is
// about TESTID, every email in it is in GUEST_ALIASES or the host's own, it has no phone number and is not an SMS path.
// Screenshots are not taken (they would show the account address); recorded bodies have addresses masked.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const [STATE, OUTD] = process.argv.slice(2); const MODE = process.env.MODE || 'dry'; const ACT = process.env.ACT || 'invite'; const ID = process.env.TESTID;
const GA = (process.env.GUEST_ALIASES || '').toLowerCase().split(',').filter(Boolean); if (!ID || !GA.length) throw new Error('TESTID and GUEST_ALIASES required');
const U = (process.env.BASE || 'https://twillis45.github.io/ngw-event-planner/') + 'hostv2/?noanalytics=1';
const PEOPLE = /communication|\/invite|nudge|\/sms|\/email|\/send|broadcast|\/text|announcement|\/updates?\b|\/post\b|notify|message/i;
const mask = (t) => String(t).replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, (e) => (GA.includes(e.toLowerCase()) ? '<guest-alias-' + (GA.indexOf(e.toLowerCase()) + 1) + '>' : e.toLowerCase() === HOST ? '<host>' : '<OTHER-EMAIL>'));
let HOST = ''; fs.mkdirSync(OUTD, { recursive: true });
(async () => { const st = JSON.parse(fs.readFileSync(STATE, 'utf8')); try { HOST = JSON.parse(st.origins[0].localStorage[0].value).user.email.toLowerCase(); } catch {}
  const r = { mode: MODE, act: ACT, net: [], people: [], steps: [], errs: [] };
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, timezoneId: 'America/New_York', storageState: STATE });
  await ctx.route('**/*', (rt) => { const q = rt.request(); const m = q.method(); const u = new URL(q.url()); if (['GET', 'HEAD', 'OPTIONS'].includes(m)) return rt.continue();
    const body = q.postData() || ''; const tag = m + ' ' + u.host + u.pathname; const mine = body.includes(ID) || u.pathname.includes(ID) || decodeURIComponent(u.search).includes(ID);
    let ok = false, why = '';
    if (/sentry\.io/.test(u.host)) why = 'telemetry';
    else if (/studio_settings/.test(u.pathname)) why = 'studio settings never';
    else if (PEOPLE.test(u.pathname) || /@/.test(body)) { const ems = (body.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi) || []).map((e) => e.toLowerCase()); const phones = body.match(/\(?\d{3}\)?[ .-]?\d{3}[ .-]\d{4}/g) || [];
      const fine = mine && !/\/sms|\/text/i.test(u.pathname) && !phones.length && ems.every((e) => GA.includes(e) || e === HOST);
      r.people.push({ tag, mine, emails: ems.map(mask), phones: phones.length, wouldPass: fine, body: mask(body).slice(0, 400) }); ok = MODE === 'real' && fine; why = ok ? 'REAL to test aliases' : MODE === 'real' ? 'failed alias guard' : 'dry run'; }
    else if (/supabase\.co$/.test(u.host) && /^\/auth\/v1\//.test(u.pathname)) ok = true;
    else if (mine && (/supabase\.co$/.test(u.host) || /onrender\.com$/.test(u.host))) ok = true; else why = 'not the test plan';
    r.net.push((ok ? 'ALLOW ' : 'BLOCK ') + tag + (why ? ' [' + why + ']' : '')); return ok ? rt.continue() : rt.abort(); });
  await ctx.addInitScript(() => { window.__out = { share: [], clip: [], open: [] }; try { Object.defineProperty(navigator, 'share', { value: async (d) => { window.__out.share.push(d); }, configurable: true }); Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (t) => { window.__out.clip.push(t); } }, configurable: true }); } catch {} window.open = (u) => { window.__out.open.push(String(u)); return null; }; });
  const p = await ctx.newPage(); p.setDefaultTimeout(10000); p.on('pageerror', (e) => r.errs.push(String(e.message).slice(0, 140)));
  const step = async (n, fn) => { try { const v = await fn(); r.steps.push({ n, ok: true, v }); console.log('ok  ', n, mask(JSON.stringify(v || '')).slice(0, 300)); } catch (e) { r.steps.push({ n, ok: false, e: String(e.message).split('\n')[0].slice(0, 160) }); console.log('FAIL', n, String(e.message).split('\n')[0].slice(0, 160)); } };
  await p.goto(U); await p.evaluate((id) => { localStorage.setItem('ngw-hostv2-last-event', id); localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, ID);
  await p.goto(U + '&elegant=1&guests=kit', { waitUntil: 'networkidle' }).catch(() => {});
  // On a first load the app falls back to a sample before the account's plans arrive; wait for them, pick the test plan, reload.
  for (let i = 0; i < 20; i++) { if (await p.evaluate((id) => JSON.parse(localStorage.getItem('ngw-events') || '[]').some((e) => e.id === id), ID)) break; await p.waitForTimeout(1000); }
  await p.evaluate((id) => localStorage.setItem('ngw-hostv2-last-event', id), ID); await p.reload({ waitUntil: 'networkidle' }).catch(() => {}); await p.waitForTimeout(4000);
  await step('on-test-plan', async () => { const id = await p.evaluate(() => localStorage.getItem('ngw-hostv2-last-event')); const t = (await p.locator('body').innerText()).slice(0, 400); if (id !== ID || !/E2E_TEST_/.test(t)) throw new Error('not on the test plan: ' + id); return { id }; });
  if (!r.steps[0].ok) { fs.writeFileSync(path.join(OUTD, 'deliver-' + ACT + '-' + MODE + '.json'), JSON.stringify(r, null, 1)); await b.close(); return; }
  await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click(); await p.waitForTimeout(500); await p.locator('[data-door]', { hasText: /Guest/ }).first().click(); await p.waitForTimeout(1500);
  const sheetText = async () => (await p.locator('.gk-sheet, [role=dialog]').last().innerText()).replace(/\s+/g, ' ').slice(0, 300);
  const press = async (re) => { const d = p.locator('.gk-sheet').last(); const btn = (await d.count()) ? d.getByRole('button', { name: re }) : p.getByRole('button', { name: re }); await btn.first().click(); await p.waitForTimeout(2500); };
  if (ACT === 'invite') {
    await step('open-invite', async () => { await p.locator('[data-guests-kit] [data-step="invite"]').first().click(); await p.waitForTimeout(1200); return (await p.locator('[data-guests-kit="invite"]').innerText()).replace(/\s+/g, ' ').slice(0, 300); });
    await step('open-send', async () => { await p.locator('[data-open-send]').first().click(); await p.waitForTimeout(1500); return await sheetText(); });
    await step('list-send-buttons', async () => p.locator('.gk-sheet, [role=dialog]').last().getByRole('button').evaluateAll((bs) => bs.map((x) => (x.getAttribute('aria-label') || x.innerText).trim().replace(/\s+/g, ' ').slice(0, 40) + (x.disabled ? ' (off)' : ''))));
    await step('press-send', async () => { await press(/^(Send|Email) (it|the invite|invites?|\d+)|^Send$|^Send to|^Email \d+/i); return await sheetText().catch(() => (p.locator('body').innerText())); });
  } else if (ACT === 'nudge') {
    await step('open-nudge', async () => { await p.locator('button').filter({ hasText: /^Nudge the \d+|^Nudge the one/ }).first().click(); await p.waitForTimeout(1500); return await sheetText(); });
    await step('list-buttons', async () => p.locator('.gk-sheet').last().getByRole('button').evaluateAll((bs) => bs.map((x) => (x.getAttribute('aria-label') || x.innerText).trim().replace(/\s+/g, ' ').slice(0, 40) + (x.disabled ? ' (off)' : ''))));
    await step('press-nudge', async () => { await press(/^(Send|Email|Nudge) /i); return await sheetText().catch(() => ''); });
  } else if (ACT === 'post') {
    await step('open-updates', async () => { await p.locator('.gk button').filter({ hasText: /^Updates and questions/ }).first().click(); await p.waitForTimeout(1500); return 'ok'; });
    await step('write-and-post', async () => { const box = p.locator('.gk textarea').first(); await box.fill(process.env.POST_TEXT || 'E2E_TEST_ update: street parking only.'); await p.waitForTimeout(400);
      await p.locator('.gk').getByRole('button', { name: /^Post the update/ }).first().click(); await p.waitForTimeout(3000); return (await p.locator('.gk').innerText()).replace(/\s+/g, ' ').slice(0, 400); });
  } else if (ACT === 'view') {
    await step('host-view', async () => { await p.waitForTimeout(3000); const t = (await p.locator('.gk').innerText()).replace(/\s+/g, ' '); const rows = await p.locator('[data-guest]').evaluateAll((es) => es.map((e) => e.innerText.replace(/\s+/g, ' ').trim())); return { head: t.slice(0, 260), rows }; });
    await step('saved-after-view', async () => p.evaluate((id) => { const e = JSON.parse(localStorage.getItem('ngw-events') || '[]').find((x) => x.id === id); return e && e.guests.map((g) => g.name + ':' + g.rsvp + (g.meal ? '/' + g.meal : '')); }, ID));
  } else if (ACT === 'update') {
    await step('open-updates', async () => { await p.locator('.gk button').filter({ hasText: /^Updates and questions/ }).first().click(); await p.waitForTimeout(1500); return (await p.locator('.gk').innerText()).replace(/\s+/g, ' ').slice(0, 300); });
    await step('list-buttons', async () => p.locator('.gk').getByRole('button').evaluateAll((bs) => bs.map((x) => (x.getAttribute('aria-label') || x.innerText).trim().replace(/\s+/g, ' ').slice(0, 40) + (x.disabled ? ' (off)' : ''))));
  }
  await p.waitForTimeout(2000); r.out = await p.evaluate(() => window.__out).catch(() => null); r.after = mask((await p.locator('body').innerText()).replace(/\s+/g, ' ').slice(0, 500));
  fs.writeFileSync(path.join(OUTD, 'deliver-' + ACT + '-' + MODE + '.json'), JSON.stringify(r, null, 1));
  console.log('PEOPLE', JSON.stringify(r.people.map((x) => ({ tag: x.tag, mine: x.mine, emails: x.emails, phones: x.phones, wouldPass: x.wouldPass })))); console.log('NET', r.net.filter((x) => !/sentry/.test(x)).join('\n    ')); console.log('errs', r.errs.length);
  await b.close(); })();
