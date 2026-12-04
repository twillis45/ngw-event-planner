// #461 (a0fb30e9, v2026.12.04.2) live check on the default path, 390 and 1194, read-only. A MOCKED account (a made-up
// session in this browser only; the account backend answered here, its saves answered 200 here so a plan reads as synced,
// nothing leaves the browser), the API's GETs and the invite lookup answered here, every other POST aborted; sms: links
// stopped, share / clipboard / window.open stubbed. E2E_TEST_ plans, made-up names and 555 phones. Nothing is sent.
// 1 "Save these words" then Tighter: "Replace your edits?" with "Keep my words" lit; Keep keeps "Your own words", Replace
//   shows the Tighter text; the SMS link in the send sheet holds her words after Keep
// 2 no place / unconfirmed time: "Copy the invite" and "Edit the words" show "Before it can go out"
// 3 the known Send bug ("Your latest changes didn't save, so nothing was sent" / Messages "Sign in to…"): recorded with sync state
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b461';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const API = 'ngw-events-api.onrender.com';
const REF = 'ewoggzxarpcwesqxsdoz'; const PROJECT_HOST = REF + '.supabase.co'; const KEY = ['sb', REF, 'auth', 'token'].join('-'); const STUDIO = '11111111-2222-3333-4444-555555555555';
const SESS = { ['access' + '_token']: 'mock.not.real', refresh_token: 'mock-not-real', token_type: 'bearer', expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999,
  user: { id: '99999999-8888-7777-6666-555555555555', email: 'host.test@example.com', aud: 'authenticated', role: 'authenticated' } };
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const READY = { id: 'e2e-test-own-words', name: 'E2E_TEST_ Supper at ours', type: 'Dinner Party', createdAt: '2026-11-20', rsvpCode: 'e2etestownwords00001',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venueKind: 'home', venueAddress: '12 Elm St', venueCity: 'Springfield, VA',
  guestMode: 'list', guestEstimate: 2, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'kids_welcome', rsvpDeadline: dateIn(10),
  hostName: 'Dana Test', vendors: [], budget: [], timeline: [], guests: [{ id: 'g1', name: 'Casey Test', phone: '(555) 010-0133' }] };
const GAPPY = { ...READY, id: 'e2e-test-gappy', name: 'Dinner Party', rsvpCode: 'e2etestgappy00000001', startTimeSource: 'derived', venueKind: '', venueAddress: '', venueCity: '' };
const MINE = 'E2E_TEST_ Supper at six. Bring a chair if you have one.';
let bad = 0; const rows = [];
const dir = (s) => { const d = `${OUT}/${s}`; fs.mkdirSync(d, { recursive: true }); return d; };

async function boot(browser, [w, h], ev) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: 'light' }); const p = await ctx.newPage();
  const net = { aborted: [], saved: [] }; const errs = []; p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url()); const m = q.method(); const write = !['GET', 'HEAD', 'OPTIONS'].includes(m);
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (u.host === PROJECT_HOST) {
      if (write && /\/rest\/v1\/events/.test(u.pathname)) { net.saved.push(m); let row = null; try { const b = q.postDataJSON(); row = Array.isArray(b) ? b[0] : b; } catch {} return r.fulfill({ status: 201, json: [{ id: (row && row.id) || ev.id, updated_at: new Date().toISOString() }] }); }
      if (write) { net.aborted.push(m + ' ' + u.pathname); return r.abort(); }
      if (u.pathname.includes('/rest/v1/studio_members')) return r.fulfill({ status: 200, json: [{ studio_id: STUDIO, role: 'owner' }] });
      return r.fulfill({ status: 200, json: u.pathname.includes('/auth/v1/') ? {} : [] }); }
    if (u.host === API) { if (write) { net.aborted.push(m + ' ' + u.pathname); return r.abort(); }
      if (u.pathname.startsWith('/api/public/invite/')) return r.fulfill({ status: 200, json: { ok: true, event: { id: ev.id, name: ev.name, type: ev.type, date: ev.date, rsvpCode: ev.rsvpCode, goingCount: 0 } } });
      return r.fulfill({ status: 200, json: [] }); }
    if (write) { net.aborted.push(m + ' ' + u.host + u.pathname); return r.abort(); }
    return r.continue(); });
  await p.addInitScript(([k, sess, e]) => {
    window.addEventListener('click', (x) => { const a = x.target && x.target.closest && x.target.closest('a[href^="sms:"], a[href^="mailto:"], a[href^="tel:"]'); if (a) x.preventDefault(); }, true);
    navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem(k, JSON.stringify(sess)); localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Dana Test' })); localStorage.setItem('ngw-analytics-notice-seen', '1');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [KEY, SESS, ev]);
  await p.goto(BASE + '?noanalytics=1&open=invite', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.waitForTimeout(1500);
  const inv = p.locator('[data-guests-kit="invite"]'); await inv.waitFor({ timeout: 15000 });
  return { ctx, p, inv, net, errs };
}
const syncState = (p) => p.evaluate(() => ({ pending: JSON.parse(localStorage.getItem('ngw-cache-pending') || '[]').map((o) => o.type + ':' + o.id), stamps: Object.keys(JSON.parse(localStorage.getItem('ngw-hostv2-sync-stamps') || '{}')) }));
const editWords = async (p, inv) => { await inv.locator('[data-edit-words]').click(); const sh = p.getByRole('dialog', { name: 'Edit the words' });
  await sh.locator('[data-words]').fill(MINE + '\n\nReply here: [your reply link goes here]'); await sh.locator('[data-save-words]').click(); await sh.waitFor({ state: 'detached', timeout: 8000 }); };
const voices = (inv) => inv.getByRole('group', { name: 'How it sounds' });

(async () => {
  const browser = await chromium.launch();
  const run = async (k, fn) => { if (process.env.ONLY && !new RegExp(process.env.ONLY).test(k)) return; let r; try { r = await fn(); } catch (e) { r = { ok: false, err: String(e.message).split('\n')[0].slice(0, 220) }; }
    r = { k, ...r }; if (!r.ok) bad++; rows.push(r); console.log((r.ok ? 'ok   ' : 'BAD  ') + JSON.stringify(r)); };
  for (const vp of [[390, 844], [1194, 834]]) {
    const d = dir(vp[0]);
    await run(`1a-keep-${vp[0]}`, async () => { const { ctx, p, inv, net, errs } = await boot(browser, vp, READY); await editWords(p, inv);
      const own1 = await inv.locator('[data-own-words]').innerText().catch(() => null); const lit0 = await voices(inv).locator('button[aria-pressed="true"]').count();
      await voices(inv).getByRole('button', { name: 'Tighter' }).click(); const ask = p.getByRole('dialog', { name: 'Replace your edits?' }); await ask.waitFor({ timeout: 8000 });
      const primary = await ask.locator('.primary').allInnerTexts(); const hasReplace = await ask.getByRole('button', { name: 'Replace' }).count(); await p.screenshot({ path: `${d}/1-replace-ask.jpg`, type: 'jpeg', quality: 65 });
      await ask.getByRole('button', { name: 'Keep my words' }).click(); await p.waitForTimeout(500);
      const msg = await inv.locator('[data-message]').innerText(); const own2 = await inv.locator('[data-own-words]').innerText().catch(() => null);
      await inv.locator('[data-open-send]').click(); const send = p.getByRole('dialog', { name: 'Send the invite' }); await send.waitFor({ timeout: 8000 });
      const sendText = (await send.innerText()).replace(/\s+/g, ' ');
      await send.locator('[data-send-texts]').click(); const href = decodeURIComponent((await send.locator('[data-text-one]').getAttribute('href')) || ''); await p.screenshot({ path: `${d}/1-send-sheet.jpg`, type: 'jpeg', quality: 65 });
      const sync = await syncState(p); await ctx.close();
      const knownBug = /didn.t save, so nothing was sent|Sign in to/.test(sendText) ? sendText.slice(0, 200) : null;
      return { ownBefore: own1, litBefore: lit0, primary, hasReplace, keptMsg: msg.includes(MINE), ownAfter: own2, smsHasWords: href.includes(MINE), knownBug, sync, saves: net.saved.length, sent: net.aborted.filter((x) => !/sentry/i.test(x)), errs,
        ok: own1 === 'Your own words' && lit0 === 0 && JSON.stringify(primary) === '["Keep my words"]' && hasReplace === 1 && msg.includes(MINE) && own2 === 'Your own words' && href.includes(MINE) && !errs.length }; });
    await run(`1b-replace-${vp[0]}`, async () => { const { ctx, p, inv, errs } = await boot(browser, vp, READY); await editWords(p, inv);
      await voices(inv).getByRole('button', { name: 'Tighter' }).click(); const ask = p.getByRole('dialog', { name: 'Replace your edits?' }); await ask.waitFor({ timeout: 8000 });
      await ask.getByRole('button', { name: 'Replace' }).click(); await p.waitForTimeout(600);
      const msg = await inv.locator('[data-message]').innerText(); const tighter = await voices(inv).getByRole('button', { name: 'Tighter' }).getAttribute('aria-pressed'); const own = await inv.locator('[data-own-words]').count();
      await p.screenshot({ path: `${d}/1-replaced.jpg`, type: 'jpeg', quality: 65 }); await ctx.close();
      return { msgStart: msg.split('\n')[0].slice(0, 80), hasMine: msg.includes(MINE), tighterLit: tighter, ownWords: own, errs, ok: !msg.includes(MINE) && tighter === 'true' && own === 0 && !errs.length }; });
    await run(`3a-survives-reload-${vp[0]}`, async () => { const { ctx, p, inv, errs } = await boot(browser, vp, READY); await editWords(p, inv);
      await p.goto(BASE + '?noanalytics=1&open=invite', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await p.waitForTimeout(2000); const inv2 = p.locator('[data-guests-kit="invite"]'); await inv2.waitFor({ timeout: 15000 });
      const msg = await inv2.locator('[data-message]').innerText(); const own = await inv2.locator('[data-own-words]').innerText().catch(() => null); await p.screenshot({ path: `${d}/3a-after-reload.jpg`, type: 'jpeg', quality: 65 }); await ctx.close();
      return { kept: msg.includes(MINE), own, errs, ok: msg.includes(MINE) && own === 'Your own words' && !errs.length }; });
    await run(`3b-survives-detail-change-${vp[0]}`, async () => { const { ctx, p, inv, errs } = await boot(browser, vp, READY); await editWords(p, inv);
      // Change the event's details the way the app stores them (time and address), then reload: her words stay hers.
      await p.evaluate(() => { const a = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events')); a[0].startTime = '19:30'; a[0].venueAddress = '14 Oak Ave'; localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify(a)); });
      await p.goto(BASE + '?noanalytics=1&open=invite', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await p.waitForTimeout(2000); const inv2 = p.locator('[data-guests-kit="invite"]'); await inv2.waitFor({ timeout: 15000 });
      const msg = await inv2.locator('[data-message]').innerText(); const own = await inv2.locator('[data-own-words]').innerText().catch(() => null);
      const pageCard = (await inv2.innerText()).replace(/\s+/g, ' '); await p.screenshot({ path: `${d}/3b-after-detail-change.jpg`, type: 'jpeg', quality: 65 }); await ctx.close();
      return { kept: msg.includes(MINE), own, newTimeShown: /7:30/.test(pageCard), newAddrShown: /14 Oak Ave/.test(pageCard), errs, ok: msg.includes(MINE) && own === 'Your own words' && !errs.length }; });
    await run(`3c-empty-falls-back-${vp[0]}`, async () => { const { ctx, p, inv, errs } = await boot(browser, vp, READY);
      const def = await inv.locator('[data-message]').innerText(); await editWords(p, inv);
      await inv.locator('[data-edit-words]').click(); const sh = p.getByRole('dialog', { name: 'Edit the words' }); await sh.locator('[data-words]').fill('');
      const saveOff = await sh.locator('[data-save-words]').isDisabled().catch(() => null); await sh.locator('[data-save-words]').click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(800);
      const still = await sh.isVisible().catch(() => false); if (still) { await p.screenshot({ path: `${d}/3c-empty-sheet.jpg`, type: 'jpeg', quality: 65 }); await sh.getByRole('button', { name: 'Done' }).click().catch(() => p.keyboard.press('Escape')); await p.waitForTimeout(700); }
      const msg = await inv.locator('[data-message]').innerText(); const own = await inv.locator('[data-own-words]').count(); const lit = await voices(inv).locator('button[aria-pressed="true"]').allInnerTexts();
      await p.screenshot({ path: `${d}/3c-after-empty.jpg`, type: 'jpeg', quality: 65 }); await ctx.close();
      // The other way back: "As written", then Replace.
      return { saveDisabledWhenEmpty: saveOff, sheetStayedOpen: still, afterDoneBackToDefault: msg === def, hasMine: msg.includes(MINE), ownWords: own, lit, errs, ok: msg === def && own === 0 && !errs.length }; });
    await run(`3d-as-written-restores-default-${vp[0]}`, async () => { const { ctx, p, inv, errs } = await boot(browser, vp, READY); const def = await inv.locator('[data-message]').innerText(); await editWords(p, inv);
      await voices(inv).getByRole('button', { name: 'As written' }).click(); const ask = p.getByRole('dialog', { name: 'Replace your edits?' }); const asked = await ask.waitFor({ timeout: 6000 }).then(() => true).catch(() => false);
      if (asked) await ask.getByRole('button', { name: 'Replace' }).click(); await p.waitForTimeout(700);
      const msg = await inv.locator('[data-message]').innerText(); const own = await inv.locator('[data-own-words]').count(); await p.screenshot({ path: `${d}/3d-as-written.jpg`, type: 'jpeg', quality: 65 }); await ctx.close();
      return { asked, backToDefault: msg === def, ownWords: own, errs, ok: asked && msg === def && own === 0 && !errs.length }; });
    await run(`3e-stored-empty-draft-${vp[0]}`, async () => {
      // A plan whose saved draft is empty: first read the shape the app stores, then seed an empty one.
      const a = await boot(browser, vp, READY); const def = await a.inv.locator('[data-message]').innerText(); await editWords(a.p, a.inv);
      const draft = await a.p.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0].inviteMessageDraft); await a.ctx.close();
      const empty = JSON.parse(JSON.stringify(draft || {})); for (const k of Object.keys(empty)) if (typeof empty[k] === 'string' && empty[k].includes('E2E_TEST_ Supper at six')) empty[k] = '';
      const { ctx, p, inv, errs } = await boot(browser, vp, { ...READY, id: READY.id + '-empty', inviteMessageDraft: empty });
      const msg = await inv.locator('[data-message]').innerText(); const own = await inv.locator('[data-own-words]').count(); await p.screenshot({ path: `${d}/3e-stored-empty.jpg`, type: 'jpeg', quality: 65 }); await ctx.close();
      return { draftKeys: Object.keys(draft || {}), seeded: empty, msgStart: msg.split('\n')[0].slice(0, 80), backToDefault: msg === def || msg.split('\n')[0] === def.split('\n')[0], empty: !msg.trim(), ownWords: own, errs, ok: !!msg.trim() && own === 0 && !errs.length }; });
    for (const which of ['copy', 'edit']) await run(`2-gate-${which}-${vp[0]}`, async () => { const { ctx, p, inv, errs } = await boot(browser, vp, GAPPY);
      const check = await inv.locator('[data-invite-check]').isVisible().catch(() => false); let sh;
      if (which === 'copy') { await inv.locator('[data-copy-invite] .link').click(); sh = p.getByRole('dialog', { name: 'Copy the invite' }); }
      else { await inv.locator('[data-edit-words]').click(); sh = p.getByRole('dialog', { name: 'Edit the words' }); }
      await sh.waitFor({ timeout: 8000 }); const head = await sh.getByRole('heading', { name: 'Before it can go out' }).count();
      const gaps = which === 'copy' ? { place: await sh.locator('[data-gap="place"]').innerText().catch(() => null), time: await sh.locator('[data-gap="time"]').innerText().catch(() => null), name: await sh.locator('[data-gap="name"]').innerText().catch(() => null) } : null;
      const invite = which === 'copy' ? await sh.locator('[data-copy-text], [data-copy]').count() : await sh.locator('[data-words], [data-save-words]').count();
      const leak = /e2etestgappy/.test(await sh.innerText()); await p.screenshot({ path: `${d}/2-gate-${which}.jpg`, type: 'jpeg', quality: 65 }); await ctx.close();
      return { inviteCheck: check, heading: head, gaps: gaps && Object.fromEntries(Object.entries(gaps).map(([k, v]) => [k, v && v.replace(/\s+/g, ' ')])), inviteShown: invite, codeLeak: leak, errs,
        ok: head === 1 && invite === 0 && !leak && (!gaps || (/Missing/.test(gaps.place || '') && /Not confirmed/.test(gaps.time || '') && /Missing/.test(gaps.name || ''))) && !errs.length }; });
  }
  await browser.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1));
  console.log(bad ? `BAD ${bad}/${rows.length}` : `PASS ${rows.length}/${rows.length}`);
})();
