// #472 (invite-looks, v2026.12.04.11) live check, read-only on hostv2: every non-GET aborted and counted, analytics
// answered here, share / clipboard / window.open stubbed. Plan: an E2E_TEST_ December Thanksgiving, local only; "Use"
// and the Layout / Colors picks write only this plan in the test browser's local storage. At 390 and 1194:
//  1 Design opens on the looks deck: the invite card itself, on her look ("Match my event"), "… is on your invite.",
//    nothing lit, Previous off
//  2 › tries the next look on the card (frame data-pal) with nothing saved; one lit "Use <look>"; Use saves it
//  3 swipe (real touch, 390) steps one look either way, a short drag springs back, nothing saved, no sideways scroll
//  4 keyboard (1194): → → ← steps, Enter uses the one shown
//  5 "See them all": dialog "All looks", 3 columns, 12 tiles, her look marked, nothing lit; a tap moves the deck there,
//    nothing saved
//  6 Layout (Classic / At a glance) and Colors are menus under the card; a Layout pick saves and the card shows it
//  E 0 console / page errors; 0 sends (non-GET to any backend)
// Usage: node livecheck/b472.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs');
const OUT = process.argv[2] || 'out-b472';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const EVENT = (over = {}) => ({ id: 'e2e-test-looks', rsvpCode: 'e2etestlookscode00001', name: 'E2E_TEST_ Thanksgiving at ours', type: 'Thanksgiving',
  date: dateIn(20), startTime: '18:00', startTimeSource: 'host', venue: 'Example Hall', venueCity: 'Springfield', venueState: 'VA',
  hostName: 'Dana Test', guestEstimate: 12, guestMode: 'count', guests: [], vendors: [], budget: [], timeline: [], inviteStyle: 'auto', ...over });
const rows = []; let bad = 0;
const rec = (k, ok, info) => { rows.push({ k, ok, ...info }); if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + k + ' ' + JSON.stringify(info)); };
const allErrs = []; let sends = 0;

async function open(b, [w, h], over) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, colorScheme: 'dark', timezoneId: 'America/New_York', hasTouch: w < 600 }); const p = await ctx.newPage();
  p.on('pageerror', (e) => allErrs.push(`${w} pageerror: ` + String(e.message).slice(0, 160)));
  p.on('console', (m) => { if (m.type() === 'error' && !/ERR_FAILED|net::|Failed to load resource/.test(m.text())) allErrs.push(`${w} console: ` + m.text().slice(0, 160)); });
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (u.host === 'ngw-events-api.onrender.com' && u.pathname.startsWith('/api/public/invite/')) { const e = EVENT(over); return r.fulfill({ status: 200, json: { ok: true, event: { id: e.id, name: e.name, type: e.type, date: e.date, rsvpCode: e.rsvpCode, goingCount: 0 } } }); }
    if (!['GET', 'HEAD', 'OPTIONS'].includes(q.method())) { if (!/sentry/.test(u.host)) sends++; return r.abort(); }
    return r.continue(); });
  await p.addInitScript((e) => {
    navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    try { if (window.top !== window || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); } catch { return; }
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-analytics-notice-seen', '1'); localStorage.setItem('ngw-theme', 'dark');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, EVENT(over));
  await p.goto(BASE + '?noanalytics=1&open=invite', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {});
  await p.locator('[data-guests-kit="invite"]').waitFor({ timeout: 15000 }).catch(() => {});
  const door = p.locator('[data-guests-kit="invite"] [data-invite-row="design"], [data-guests-kit="invite"] [data-open-design]').first();
  await door.click({ timeout: 10000 }).catch(() => {});
  await p.locator('[data-looks-deck] [data-invite-preview]').waitFor({ timeout: 12000 }).catch(() => {});
  await p.waitForTimeout(800);
  return { ctx, p };
}
const T = async (l) => ((await l.first().innerText().catch(() => null)) || '').replace(/\s+/g, ' ').trim() || null;
const stored = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0]);
const lit = (p) => p.locator('[data-guests-kit] .primary:visible:not([disabled])');
const pal = (p) => p.frameLocator('[data-looks-deck] [data-invite-preview]').locator('.inv2-sheet');
const palOf = async (p) => { for (let i = 0; i < 20; i++) { const v = await pal(p).first().getAttribute('data-pal').catch(() => null); if (v) return v; await p.waitForTimeout(250); } return null; };
const palIs = async (p, want) => { for (let i = 0; i < 40; i++) { if ((await palOf(p)) === want) return true; await p.waitForTimeout(250); } return false; };

(async () => {
  const b = await chromium.launch(); fs.mkdirSync(OUT, { recursive: true });
  for (const vp of [[390, 844], [1194, 834]]) {
    const at = '@' + vp[0];
    // 1 + 2: opens on her look; › tries on; Use saves
    { const { ctx, p } = await open(b, vp);
      const deck = await p.locator('[data-looks-deck]').count(); const card = await p.locator('[data-looks-deck] [data-invite-preview]').count();
      const nm = await T(p.locator('[data-look-name]')); const inUse = await T(p.locator('[data-look-in-use]'));
      const lit0 = await lit(p).count(); const prevOff = await p.getByRole('button', { name: 'Previous look' }).isDisabled().catch(() => null);
      await p.screenshot({ path: `${OUT}/deck-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      rec(`1 opens on her look ${at}`, deck === 1 && card === 1 && nm === 'Match my event' && /Match my event is on your invite\./.test(inUse || '') && lit0 === 0 && prevOff === true,
        { deck, card, name: nm, inUse, lit: lit0, previousDisabled: prevOff });
      await p.getByRole('button', { name: 'Next look' }).click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(500);
      const nm2 = await T(p.locator('[data-look-name]')); const onCard = await palIs(p, 'cloud-clay'); const s1 = (await stored(p)).inviteStyle;
      const litT = (await lit(p).allInnerTexts().catch(() => [])).map((x) => x.trim()); const lb = await lit(p).first().boundingBox().catch(() => null);
      await p.screenshot({ path: `${OUT}/tried-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      await lit(p).first().click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(900);
      const s2 = (await stored(p)).inviteStyle; const done = await T(p.locator('[data-guests-kit] [data-done]')); const inUse2 = await T(p.locator('[data-look-in-use]'));
      rec(`2 › tries on, Use saves ${at}`, nm2 === 'Cloud & Clay' && onCard && s1 === 'auto' && litT.length === 1 && litT[0] === 'Use Cloud & Clay' && lb && lb.height >= 44 && s2 === 'cloud-clay' && /Cloud & Clay is on your invite/.test(inUse2 || ''),
        { name: nm2, cardPal: onCard, savedBeforeUse: s1, lit: litT, litH: lb && Math.round(lb.height), savedAfterUse: s2, done, inUse: inUse2 });
      await ctx.close(); }
    // 3 swipe (390) / 4 keyboard (1194)
    { const { ctx, p } = await open(b, vp);
      if (vp[0] < 600) {
        const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
        const swipe = async (from, to) => { const bx = await p.locator('[data-looks-deck] .lk-grip').boundingBox(); const y = bx.y + bx.height / 2;
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: bx.x + bx.width * from, y }] });
          for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: bx.x + bx.width * (from + ((to - from) * i) / 8), y }] });
          await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await p.waitForTimeout(600); };
        let a = null, c = null, d = null, err = null;
        try { await swipe(0.8, 0.2); a = await T(p.locator('[data-look-name]')); await swipe(0.5, 0.44); c = await T(p.locator('[data-look-name]')); await swipe(0.2, 0.8); d = await T(p.locator('[data-look-name]')); } catch (e) { err = String(e.message).split('\n')[0].slice(0, 120); }
        const s = (await stored(p)).inviteStyle; const side = await p.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
        rec(`3 swipe ${at}`, a === 'Cloud & Clay' && c === 'Cloud & Clay' && d === 'Match my event' && s === 'auto' && !side, { afterLeft: a, afterShort: c, afterRight: d, saved: s, sideways: side, err });
      } else {
        await p.locator('h1.lt').last().click().catch(() => {});
        await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300); await p.keyboard.press('ArrowRight'); await p.waitForTimeout(300); const a = await T(p.locator('[data-look-name]'));
        await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(300); const c = await T(p.locator('[data-look-name]')); const s0 = (await stored(p)).inviteStyle;
        await p.keyboard.press('Enter'); await p.waitForTimeout(900); const s1 = (await stored(p)).inviteStyle;
        rec(`4 keyboard → ← Enter ${at}`, a === 'Forest & Oxblood' && c === 'Cloud & Clay' && s0 === 'auto' && s1 === 'cloud-clay', { afterRightRight: a, afterLeft: c, savedBeforeEnter: s0, savedAfterEnter: s1 });
      }
      await ctx.close(); }
    // 5 See them all
    { const { ctx, p } = await open(b, vp, { inviteStyle: 'sage-mauve' });
      await p.locator('[data-see-all]').click({ timeout: 8000 }).catch(() => {}); const sheet = p.getByRole('dialog', { name: 'All looks' }); await sheet.waitFor({ timeout: 8000 }).catch(() => {});
      const vis = await sheet.isVisible().catch(() => false);
      const cols = await sheet.locator('[data-looks-grid]').evaluate((g) => getComputedStyle(g).gridTemplateColumns.split(' ').length).catch(() => null);
      const tiles = await sheet.locator('[data-look-tile]').count(); const cur = await sheet.locator('[aria-current="true"]').first().getAttribute('aria-label').catch(() => null);
      const curName = cur || (await T(sheet.locator('[aria-current="true"]'))); const litIn = await sheet.locator('.primary:visible').count();
      await p.screenshot({ path: `${OUT}/all-looks-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      await sheet.getByRole('button', { name: 'Teal & Burnt Orange' }).click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(700);
      const closed = (await sheet.count()) === 0; const nm = await T(p.locator('[data-look-name]')); const litT = await T(lit(p)); const s = (await stored(p)).inviteStyle;
      rec(`5 See them all ${at}`, vis && cols === 3 && tiles === 12 && litIn === 0 && closed && nm === 'Teal & Burnt Orange' && litT === 'Use Teal & Burnt Orange' && s === 'sage-mauve',
        { dialog: vis, columns: cols, tiles, current: curName, litInSheet: litIn, closedOnTap: closed, deckNow: nm, lit: litT, saved: s });
      await ctx.close(); }
    // 6 Layout and Colors menus
    { const { ctx, p } = await open(b, vp);
      const btn = p.locator('[data-layout-menu]'); const l0 = await T(btn); await btn.click({ timeout: 5000 }).catch(() => {});
      const menu = p.getByRole('menu', { name: 'Layout' }); const items = (await menu.getByRole('menuitemradio').allInnerTexts().catch(() => [])).map((x) => x.replace(/\s+/g, ' ').trim());
      await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); await p.waitForTimeout(800);
      const l1 = await T(btn); const lay = (await stored(p)).inviteLayout; const onCard = await pal(p).first().getAttribute('data-invite-layout').catch(() => null);
      await p.locator('[data-see-all]').click({ timeout: 5000 }).catch(() => {}); await p.getByRole('dialog', { name: 'All looks' }).getByRole('button', { name: 'Forest & Oxblood' }).click({ timeout: 5000 }).catch(() => {}); await p.waitForTimeout(600);
      const colors = await T(p.locator('[data-colors-menu]'));
      const under = await p.evaluate(() => { const c = document.querySelector('[data-looks-deck] [data-invite-preview]'); const m = document.querySelector('[data-layout-menu]'); if (!c || !m) return null; return m.getBoundingClientRect().top >= c.getBoundingClientRect().bottom - 1; });
      await p.screenshot({ path: `${OUT}/menus-${vp[0]}.jpg`, type: 'jpeg', quality: 70 });
      rec(`6 Layout + Colors menus ${at}`, /^Layout: Classic/.test(l0 || '') && items.length === 2 && /^Layout: At a glance/.test(l1 || '') && lay === 'glance' && /^Colors: /.test(colors || '') && under === true,
        { layoutBefore: l0, items, layoutAfter: l1, savedLayout: lay, cardLayout: onCard, colors, menusUnderCard: under });
      await ctx.close(); }
  }
  rec('E errors + sends', allErrs.length === 0 && sends === 0, { errs: allErrs.slice(0, 8), sends });
  await b.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1)); console.log(bad ? `BAD ${bad}` : 'PASS');
})();
