// #460 (aa7f9e28, v2026.12.03.9) live check, hostv2, read-only. Every non-GET is aborted; the invite lookup for
// a made-up code is answered in this browser; analytics answered here; share / clipboard / window.open stubbed.
// Plans are E2E_TEST_ seeds in this browser only (signed out). Nothing is sent.
// 1 pescatarian fish main (and the meatless main only when vegetarians are there too), 390 + 1194
// 2 RSVP footer overlaps nothing at 390 / 834 / 1194 / 1440, light + dark
// 3 the co-host wording on the RSVP page (contact line, reply note, ask card, footer), no "anyone hosting with them"
// 5 axe serious/critical on the RSVP page at 390 and 1440
// Usage: DEPS=<dir with node_modules/axe-core> node livecheck/b460.cjs <outdir>
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const DEPS = process.env.DEPS ? path.join(process.env.DEPS, 'node_modules') : '';
const AXE = fs.readFileSync(DEPS ? path.join(DEPS, 'axe-core/axe.min.js') : require.resolve('axe-core/axe.min.js'), 'utf8');
const OUT = process.argv[2] || 'out-b460';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const API_HOST = 'ngw-events-api.onrender.com';
let bad = 0; const rows = [];
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const dir = (s) => { const d = `${OUT}/${s}`; fs.mkdirSync(d, { recursive: true }); return d; };

async function page(browser, [w, h], { theme = 'light', seed, invite } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: theme, reducedMotion: 'reduce', bypassCSP: true });
  const p = await ctx.newPage(); const net = { aborted: [] }; const errs = [];
  p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (q.method() !== 'GET') { net.aborted.push(q.method() + ' ' + u.host + u.pathname); return r.abort(); }
    if (invite && u.host === API_HOST) return u.pathname.startsWith('/api/public/invite/') ? r.fulfill({ status: 200, json: { ok: true, event: invite } }) : r.fulfill({ status: 404, json: { detail: 'not found' } });
    return r.continue(); });
  await p.addInitScript(([e, th]) => {
    window.addEventListener('click', (x) => { const a = x.target && x.target.closest && x.target.closest('a[href^="sms:"], a[href^="mailto:"], a[href^="tel:"]'); if (a) x.preventDefault(); }, true);
    navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    localStorage.setItem('ngw-theme', th);
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    if (e) { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); }
    localStorage.setItem('ngw-analytics-notice-seen', '1');
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [seed || null, theme]);
  return { ctx, p, net, errs };
}
const settle = async (p) => { await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || c.visibility === 'hidden' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(800); };
const openSection = async (p, name) => {
  await p.locator('.srail-row, [data-tt-bar], .ev-eyebrow, [data-shell-row], [data-shell-tabs]').first().waitFor({ state: 'attached', timeout: 20000 });
  if (await p.locator('.sheet').count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
  const re = new RegExp('^\\s*' + name.replace(/[?()]/g, '\\$&'), 'i'); const t = 8000;
  for (const sel of ['[data-shell-row]:visible', '.srail-row:visible']) { const l = p.locator(sel).filter({ hasText: re }); if (await l.count()) { await l.first().click({ timeout: t }); await p.waitForTimeout(900); return; } }
  if (await p.locator('[data-tt-bar]').count()) { await p.evaluate(() => { const a = document.querySelector('.app'); if (a) a.scrollTop = Math.max(0, a.scrollTop - 80); }); await p.waitForTimeout(400);
    await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click({ timeout: t }); await p.waitForTimeout(400);
    await p.locator('.sheet').last().locator('.sl-row, [data-door]').filter({ hasText: re }).first().click({ timeout: t }); await p.waitForTimeout(900); return; }
  await p.locator('.ev-eyebrow').first().click({ timeout: t }); await p.locator('.sheet').last().getByText('Jump to a section').first().click({ timeout: t }); await p.waitForTimeout(400);
  await p.locator('.sheet').last().locator('.sl-row, [data-door]').filter({ hasText: re }).first().click({ timeout: t }); await p.waitForTimeout(900);
};
const shot = (p, f) => p.screenshot({ path: f, type: 'jpeg', quality: 70 });

const COOKOUT = (meals) => ({ id: 'e2e-test-pesc-cookout', name: 'E2E_TEST_ Block Cookout', type: 'Cookout', date: dateIn(30), startTime: '14:00', startTimeSource: 'host',
  venue: 'Elm Court Park', venueCity: 'Springfield, VA', guestMode: 'list', passRequired: false, passReasons: [], budget: [], vendors: [], timeline: [],
  guests: meals.map((m, i) => ({ id: 'g' + i, name: ['Avery Test', 'Riley Test', 'Morgan Test'][i], rsvp: 'Yes', meal: m })) });
const INVITE = { id: 'e2e-test-rsvp', name: 'E2E_TEST_ Supper', type: 'Dinner Party', date: '2027-03-06', startTime: '19:00', venue: 'The Willow Room', rsvpCode: 'e2etestfooter0001', goingCount: 3, hostNames: 'Vida Test' };

(async () => {
  const browser = await chromium.launch();
  const run = async (k, fn) => { if (process.env.ONLY && !new RegExp(process.env.ONLY).test(k)) return; let r; try { r = await fn(); } catch (e) { r = { ok: false, err: String(e.message).split('\n')[0].slice(0, 220) }; }
    r = { k, ...r }; if (!r.ok) bad++; rows.push(r); console.log((r.ok ? 'ok   ' : 'BAD  ') + JSON.stringify(r)); };

  // ── 1 ──
  const food = async (p) => { await openSection(p, 'Food, drinks & supplies'); await p.locator('#sheet-title').waitFor({ timeout: 8000 }); const sh = p.locator('.sheet').last();
    const ribs = sh.getByRole('button', { name: /^Open Ribs/ }).first(); if (!(await ribs.isVisible().catch(() => false))) await sh.getByRole('button', { name: /^Food.*of \d+ bought/ }).first().click({ timeout: 8000 }).catch(() => {});
    await ribs.waitFor({ timeout: 8000 }); return sh; };
  for (const vp of [[390, 844], [1194, 834]]) {
    await run(`1a-pescatarian-only-${vp[0]}`, async () => { const { ctx, p, errs, net } = await page(browser, vp, { seed: COOKOUT(['Pescatarian', 'Pescatarian', 'Standard']) });
      await p.goto(BASE + '?noanalytics=1&elegant=1&guests=old', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await settle(p); const sh = await food(p);
      const fish = sh.getByRole('button', { name: /^Open Fish fillets \(catfish or whiting\)/ }).first(); const veg = await sh.getByRole('button', { name: /^Open Grilled portobello burgers/ }).count();
      const has = await fish.count(); let rowText = null, label = null, note = null;
      if (has) { await fish.scrollIntoViewIfNeeded(); rowText = (await fish.innerText()).replace(/\s+/g, ' '); label = await fish.getAttribute('aria-label'); await shot(p, `${dir(vp[0])}/1a-fish-row.jpg`);
        await fish.click(); await p.waitForTimeout(600); note = await sh.locator('[data-food-open] [data-diet-note]').first().innerText().catch(() => null); await shot(p, `${dir(vp[0])}/1a-fish-open.jpg`); }
      const side = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth); await ctx.close();
      return { fishRow: rowText, label, note, meatless: veg, side, sent: net.aborted.filter((x) => !/sentry/i.test(x)), errs,
        ok: has === 1 && /\(for 2 guests\)/.test(rowText || '') && /\$\d/.test(rowText || '') && !veg && note === 'So your pescatarian guests have a real main, not just sides.' && !side && !errs.length }; });
    await run(`1b-with-vegetarian-${vp[0]}`, async () => { const { ctx, p, errs } = await page(browser, vp, { seed: COOKOUT(['Vegetarian', 'Pescatarian', 'Standard']) });
      await p.goto(BASE + '?noanalytics=1&elegant=1&guests=old', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await settle(p); const sh = await food(p);
      const fish = await sh.getByRole('button', { name: /^Open Fish fillets/ }).count(); const veg = sh.getByRole('button', { name: /^Open Grilled portobello burgers/ }).first();
      const vegN = await veg.count(); let vegText = null; if (vegN) { await veg.scrollIntoViewIfNeeded(); vegText = (await veg.innerText()).replace(/\s+/g, ' '); await shot(p, `${dir(vp[0])}/1b-meatless-row.jpg`); }
      await ctx.close(); return { fish, meatlessRow: vegText, errs, ok: fish === 0 && vegN === 1 && !errs.length }; });
  }

  // ── 2 / 3 / 5 ──
  const openRsvp = async (vp, theme, inv = INVITE) => { const o = await page(browser, vp, { theme, invite: inv }); await o.p.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
    await o.p.goto(BASE + '?noanalytics=1&rsvp=' + inv.rsvpCode, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
    await o.p.locator('[data-guest-ask]').waitFor({ timeout: 15000 }); await o.p.locator('.inv2-foot [data-opened-disclosure]').waitFor({ state: 'attached', timeout: 15000 }); await o.p.waitForTimeout(1500); return o; };
  for (const theme of ['light', 'dark']) for (const vp of [[390, 844], [834, 1194], [1194, 834], [1440, 900]]) {
    await run(`2-footer-${theme}-${vp[0]}`, async () => { const { ctx, p, errs } = await openRsvp(vp, theme);
      const r = await p.evaluate(() => { const foot = document.querySelector('.inv2-foot'); const box = (e) => { const q = e.getBoundingClientRect(); return [q.left + scrollX, q.top + scrollY, q.right + scrollX, q.bottom + scrollY].map(Math.round); };
        const f = box(foot); const hits = [];
        for (const e of document.querySelectorAll('input, textarea, select, button, label, [role="radio"], [role="button"], .card, .cta, .chip, .mini')) { if (foot.contains(e) || e.contains(foot)) continue;
          const q = e.getBoundingClientRect(); const cs = getComputedStyle(e); if (q.width < 1 || q.height < 1 || cs.visibility === 'hidden' || cs.display === 'none') continue;
          const b = box(e); if (b[0] < f[2] && f[0] < b[2] && b[1] < f[3] && f[1] < b[3]) hits.push(e.tagName.toLowerCase() + '.' + String(e.className).trim().split(/\s+/).join('.') + ' [' + b + ']'); }
        const card = Math.round(document.querySelector('[data-guest-ask]').getBoundingClientRect().bottom + scrollY); return { foot: f, cardBottom: card, hits, pos: getComputedStyle(foot).position }; });
      await p.locator('.inv2-foot').scrollIntoViewIfNeeded(); await p.evaluate(() => window.scrollBy(0, -260)); await p.waitForTimeout(300); await shot(p, `${dir(vp[0])}/2-footer-${theme}.jpg`); await ctx.close();
      return { ...r, errs, ok: !r.hits.length && r.foot[1] >= r.cardBottom && !errs.length }; });
  }
  for (const [k, inv] of [['3a-wording-host', INVITE], ['3b-wording-nohost', { ...INVITE, hostNames: undefined }]]) for (const vp of [[390, 844], [1440, 900]]) {
    await run(`${k}-${vp[0]}`, async () => { const { ctx, p, errs } = await openRsvp(vp, 'light', inv); const host = !!inv.hostNames;
      const t = async (sel) => ((await p.locator(sel).first().innerText().catch(() => null)) || '').replace(/\s+/g, ' ').trim() || null;
      const note = await t('.inv2-delivery'); const ask = await t('[data-guest-ask] p.grounding'); const foot = await t('.inv2-foot [data-opened-disclosure]');
      const yes = p.getByRole('radio', { name: /Yes, I.m in/i }).first(); await yes.click({ timeout: 8000 }); await p.waitForTimeout(800);
      const label = p.getByText('How to reach you — optional', { exact: true }); await label.scrollIntoViewIfNeeded(); const contact = ((await label.locator('xpath=following-sibling::p[1]').innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
      await shot(p, `${dir(vp[0])}/${k}-contact.jpg`); await p.locator('[data-guest-ask]').scrollIntoViewIfNeeded(); await shot(p, `${dir(vp[0])}/${k}-ask.jpg`);
      const body = await p.locator('body').innerText(); const old = /anyone hosting with them/i.test(body); await ctx.close();
      const want = host ? { contact: 'Optional. Vida will use this to send you updates and day-of details. Only Vida and any co-hosts can see it.', note: 'Your reply goes straight to your host’s plan — nothing to install, no account. Only Vida and any co-hosts see it; the guest list stays private.',
        ask: 'A question about the day — parking, timing, what to bring. Only Vida and any co-hosts can see it.', foot: 'Vida and any co-hosts can see when you last opened this invite.' }
        : { contact: 'Optional. Your host will use this to send you updates and day-of details. Only your hosts can see it.', note: 'Your reply goes straight to your host’s plan — nothing to install, no account. Only your hosts see it; the guest list stays private.',
          ask: 'A question about the day — parking, timing, what to bring. Only your hosts can see it.', foot: 'Your hosts can see when you last opened this invite.' };
      const got = { contact, note, ask, foot }; const miss = Object.keys(want).filter((x) => got[x] !== want[x]);
      return { got, miss, anyoneHosting: old, errs, ok: !miss.length && !old && !errs.length }; });
  }
  for (const theme of ['light', 'dark']) for (const vp of [[390, 844], [1440, 900]]) {
    await run(`5-axe-rsvp-${theme}-${vp[0]}`, async () => { const { ctx, p, errs } = await openRsvp(vp, theme); await p.evaluate(AXE);
      const v = await p.evaluate(async () => { const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } });
        return r.violations.filter((x) => x.impact === 'serious' || x.impact === 'critical').flatMap((x) => x.nodes.map((n) => `${x.impact} ${x.id}: ${n.target.join(' ')}`)); });
      await ctx.close(); return { violations: v, errs, ok: !v.length && !errs.length }; });
  }
  await browser.close(); fs.mkdirSync(OUT, { recursive: true }); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1));
  console.log(bad ? `BAD ${bad}/${rows.length}` : `PASS ${rows.length}/${rows.length}`);
})();
