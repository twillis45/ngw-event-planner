// #477 (invite-looks-2b: paper cards with Foil / Finish; message styles as a swipe card, v2026.12.04.14) live check,
// read-only on hostv2: every non-GET aborted (Sentry / Turnstile listed, not counted), analytics answered here, share /
// clipboard / window.open stubbed. Plan: an E2E_TEST_ dinner, local only; Use / menu picks / a style step write only this
// plan in the test browser's local storage. At 390 and 1194:
//  M1 Message opens on its style card: "As written · 1 of 5", 5 dots / 1 lit, Previous off, Tighter peeks
//  M2 › steps to "Tighter · 2 of 5", "Style: Tighter", the words change, saved voice tighter, "Tighter it is. Nothing was sent."
//  M3 swipe (390, real touch) steps a style; her own words: a step asks "Replace your edits?" with Keep my words, and Keep
//     keeps them
//  P1 a paper card (Plum suede): Foil menu "Foil: Gold", no Colors menu, Foil ≥44px; Off is tried on (frame data-foil off)
//     with nothing saved; one lit "Use Plum suede" saves "plum-suede:flat"; a Finish menu sits under the card
//  P2 a palette card (Cloud & Clay) has no Foil menu
//  E 0 console / page errors; 0 app sends
// Usage: node livecheck/b477.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b477';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const MINE = 'E2E_TEST_ Supper at six. Bring a chair if you have one.';
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const EVENT = (over = {}) => ({ id: 'e2e-test-paper', rsvpCode: 'e2etestpapercode00001', name: 'E2E_TEST_ Spring Dinner', type: 'Dinner',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venue: 'Example Hall', venueCity: 'Springfield', venueState: 'VA',
  hostName: 'Dana Test', guestEstimate: 2, guestMode: 'list', guestCountSource: 'host', vendors: [], budget: [], timeline: [], inviteStyle: 'auto',
  guests: [{ id: 'g1', name: 'Maya Test', email: 'maya.test@example.com', phone: '(555) 010-0101' }], ...over });
const rows = []; let bad = 0; const allErrs = []; let sends = 0; const writes = {};
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
const T = async (l) => ((await l.first().innerText().catch(() => null)) || '').replace(/\s+/g, ' ').trim() || null;
const stored = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);

async function boot(b, [w, h], over) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York', hasTouch: w < 600 }); const p = await ctx.newPage();
  p.on('pageerror', (e) => allErrs.push(`${w} pageerror: ` + String(e.message).slice(0, 160)));
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|net::|Failed to load resource/.test(m.text())) allErrs.push(`${w} console: ` + m.text().slice(0, 160)); });
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (u.host === 'ngw-events-api.onrender.com' && u.pathname.startsWith('/api/public/invite/')) { const e = EVENT(over); return r.fulfill({ status: 200, json: { ok: true, event: { id: e.id, name: e.name, type: e.type, date: e.date, rsvpCode: e.rsvpCode, goingCount: 0 } } }); }
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { const k = q.method() + ' ' + u.host; writes[k] = (writes[k] || 0) + 1; if (!/sentry|challenges\.cloudflare\.com/.test(u.host)) sends++; return r.abort(); }
    return r.continue(); });
  await p.addInitScript((e) => { navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, EVENT(over));
  await p.goto(BASE + '?noanalytics=1&elegant=1&open=invite', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.locator('[data-guests-kit="invite"]').waitFor({ timeout: 15000 }).catch(() => {}); await p.waitForTimeout(600);
  return { ctx, p };
}
const toMessage = async (p) => { await p.locator('[data-guests-kit="invite"] [data-invite-row="message"]').click({ timeout: 10000 }).catch(() => {}); const msg = p.locator('[data-guests-kit="invite-message"]'); await msg.locator('[data-message-styles]').waitFor({ timeout: 12000 }).catch(() => {}); await p.waitForTimeout(500); return msg; };
const toDesign = async (p) => { await p.locator('[data-guests-kit="invite"] [data-invite-row="design"]').click({ timeout: 10000 }).catch(() => {}); await p.locator('[data-looks-deck] [data-invite-preview]').waitFor({ timeout: 12000 }).catch(() => {}); await p.waitForTimeout(600); };
const pick = async (p, v) => { await p.locator('[data-see-all]').click({ timeout: 6000 }); await p.locator(`[data-look-tile="${v}"]`).click({ timeout: 6000 }); await p.waitForTimeout(700); };
const frameAttr = async (p, a, want) => { for (let i = 0; i < 40; i++) { const v = await p.frameLocator('[data-looks-deck] [data-invite-preview]').locator('.inv2-sheet').first().getAttribute(a).catch(() => null); if (!want || v === want) return v; await p.waitForTimeout(250); } return null; };

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[390, 844], [1194, 834]]) {
    const at = '@' + vp[0];
    // M1 + M2
    { const { ctx, p } = await boot(b, vp); const msg = await toMessage(p);
      const card = await msg.locator('[data-message-styles]').count(); const nm = await T(msg.locator('[data-style-name]')); const dots = await msg.locator('[data-style-dots] .lk-dot').count(); const on = await msg.locator('[data-style-dots] .lk-dot.on').count();
      const prevOff = await msg.getByRole('button', { name: 'Previous style' }).isDisabled().catch(() => null); const peek = await msg.locator('[data-peek="tighter"]').count();
      await p.screenshot({ path: `${OUT}/message-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      rec(`M1 style card ${at}`, card === 1 && nm === 'As written · 1 of 5' && dots === 5 && on === 1 && prevOff === true && peek === 1, { card, name: nm, dots, lit: on, previousDisabled: prevOff, peekTighter: peek });
      const was = await T(msg.locator('[data-message]')); await msg.getByRole('button', { name: 'Next style' }).click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(900);
      const nm2 = await T(msg.locator('[data-style-name]')); const menu = await T(msg.locator('[data-style-menu]')); const now = await T(msg.locator('[data-message]'));
      const voice = ((await stored(p)).inviteMessageDraft || {}).voice; const done = await T(p.locator('[data-guests-kit] [data-done]'));
      rec(`M2 › steps to Tighter ${at}`, nm2 === 'Tighter · 2 of 5' && /Style: Tighter/.test(menu || '') && now !== was && voice === 'tighter' && /Tighter it is\. Nothing was sent\./.test(done || ''), { name: nm2, menu, changed: now !== was, savedVoice: voice, done });
      await ctx.close(); }
    // M3 swipe + own-words gate
    { const { ctx, p } = await boot(b, vp); const msg = await toMessage(p); let swiped = null;
      if (vp[0] < 600) { const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
        const bx = await msg.locator('[data-message]').boundingBox(); const y = bx.y + Math.min(bx.height / 2, 60);
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: bx.x + bx.width * 0.8, y }] });
        for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: bx.x + bx.width * (0.8 - 0.6 * i / 8), y }] });
        await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(900); swiped = await T(msg.locator('[data-style-name]')); }
      await msg.locator('[data-edit-words]').click({ timeout: 6000 }).catch(() => {}); const ed = p.getByRole('dialog', { name: 'Edit the words' });
      await ed.locator('[data-words]').fill(MINE + '\n\nReply here: [your reply link goes here]').catch(() => {}); await ed.locator('[data-save-words]').click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(700);
      const mine = /Supper at six/.test((await T(msg.locator('[data-message]'))) || ''); const before = await T(msg.locator('[data-style-name]'));
      await msg.getByRole('button', { name: 'Next style' }).click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(600);
      const askT = p.getByText('Replace your edits?', { exact: true }).last(); const asked = await askT.isVisible().catch(() => false);
      const ask = p.locator('.sheet, [role="dialog"], [role="alertdialog"]').filter({ has: askT }).last();
      const keep = ask.getByRole('button', { name: /Keep my words/ }); const keepLit = /\bprimary\b|\bcta\b/.test((await keep.getAttribute('class').catch(() => '')) || '');
      await p.screenshot({ path: `${OUT}/replace-ask-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      await keep.click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(800);
      const after = await T(msg.locator('[data-style-name]')); const still = /Supper at six/.test((await T(msg.locator('[data-message]'))) || '');
      rec(`M3 swipe + own-words gate ${at}`, (vp[0] >= 600 || swiped === 'Tighter · 2 of 5') && mine && asked && still && after === before,
        { swipedTo: swiped, ownWordsShown: mine, styleBefore: before, asked, keepHighlighted: keepLit, styleAfterKeep: after, wordsKept: still });
      await ctx.close(); }
    // P1 paper card + P2 palette card
    { const { ctx, p } = await boot(b, vp); await toDesign(p);
      let err = null; try { await pick(p, 'plum-suede'); } catch (e) { err = String(e.message).split('\n')[0].slice(0, 120); }
      const nm = await T(p.locator('[data-look-name]')); const foilOn = await frameAttr(p, 'data-foil', 'on'); const foil = p.locator('[data-foil-menu]'); const f0 = await T(foil);
      const colors = await p.locator('[data-colors-menu]').count(); const fb = await foil.boundingBox().catch(() => null);
      const finish = await p.locator('[data-finish-menu]').count() || await p.getByRole('button', { name: /^Finish:/ }).count();
      await p.screenshot({ path: `${OUT}/paper-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      await foil.click({ timeout: 5000 }).catch(() => {}); await p.getByRole('menuitemradio', { name: /^Off/ }).click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(600);
      const f1 = await T(foil); const foilOff = await frameAttr(p, 'data-foil', 'off'); const s0 = (await stored(p)).inviteStyle;
      const litT = await T(p.locator('[data-guests-kit] .primary:visible:not([disabled])')); await p.locator('[data-guests-kit] .primary:visible:not([disabled])').first().click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(900);
      const s1 = (await stored(p)).inviteStyle;
      rec(`P1 paper card Foil ${at}`, nm === 'Plum suede' && foilOn === 'on' && /Foil: Gold/.test(f0 || '') && colors === 0 && fb && fb.height >= 44 && finish > 0 && /Foil: Off/.test(f1 || '') && foilOff === 'off' && s0 === 'auto' && litT === 'Use Plum suede' && s1 === 'plum-suede:flat',
        { err, name: nm, frameFoil: foilOn, foilMenu: f0, colorsMenus: colors, foilH: fb && Math.round(fb.height), finishMenus: finish, foilAfter: f1, frameFoilAfter: foilOff, savedBeforeUse: s0, lit: litT, savedAfterUse: s1 });
      if (await p.getByRole('dialog', { name: 'All looks' }).count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(400); }
      await pick(p, 'cloud-clay').catch(() => {}); const nm2 = await T(p.locator('[data-look-name]')); const f2 = await p.locator('[data-foil-menu]').count();
      rec(`P2 palette card has no Foil ${at}`, nm2 === 'Cloud & Clay' && f2 === 0, { name: nm2, foilMenus: f2 });
      await ctx.close(); }
  }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 8), sends, abortedWrites: writes });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
