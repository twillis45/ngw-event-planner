// #459 (a1c4f66b, v2026.12.03.8) live check, hostv2, read-only. Every non-GET is aborted; analytics calls
// are answered here (nothing reaches PostHog); share / clipboard / window.open stubbed; sms:/mailto:/tel: stopped.
// Plans are E2E_TEST_ seeds in this browser only (signed out) or the app's own "Explore a sample". Nothing is sent.
// 1 nudge wait line (390 bottom bar, 1194 under the headline) + guest sheet "text opened on your phone"
// 2 W7: no dim behind the privacy notice (pixels), Search returns focus to its opener, booking pills hit-test 44,
//   "Show less" >= 4.5:1 hovered and at rest in dark, axe 0 serious/critical on the board, Guests kit and
//   Calls to make (?parts=new&shell=new)
// 3 invite preview: message vs picker >= 1.3 dark / 1.18 light, picker one row at 834/1194/1440 (+390 dark),
//   "Save this version" a separate 44px button
// 4 "Add the address" keeps ZIP, town and state (geocoder answered here)
// Usage: node livecheck/b459.cjs <outdir>   (needs axe-core and pngjs: NODE_PATH or DEPS=<dir with node_modules>)
const { chromium } = require('playwright');
const fs = require('fs'); const path = require('path');
const DEPS = process.env.DEPS ? path.join(process.env.DEPS, 'node_modules') : '';
const req = (m) => require(DEPS ? path.join(DEPS, m) : m);
const { PNG } = req('pngjs');
const AXE = fs.readFileSync(DEPS ? path.join(DEPS, 'axe-core/axe.min.js') : require.resolve('axe-core/axe.min.js'), 'utf8');
const OUT = process.argv[2] || 'out-b459';
const BASE = 'https://events.noguessworksystems.com/hostv2/';
const SEED = JSON.parse(fs.readFileSync(path.join(__dirname, 'b459-guestsAuditSeed.json'), 'utf8'));
let bad = 0; const rows = [];
const log = (k, r) => { r = { k, ...r }; if (!r.ok) bad++; rows.push(r); console.log((r.ok ? 'ok   ' : 'BAD  ') + JSON.stringify(r)); };
const dateIn = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };

async function page(browser, [w, h], { theme, seed, clock, analytics, extra, fresh } = {}) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, colorScheme: theme || 'dark', bypassCSP: true });
  const p = await ctx.newPage(); const net = { aborted: [] }; const errs = [];
  p.on('pageerror', (e) => errs.push(String(e.message).slice(0, 160)));
  if (clock) await p.clock.setFixedTime(new Date(clock));
  await p.route('**/*', (r) => { const q = r.request(); const u = new URL(q.url());
    if (/posthog/.test(u.host)) return r.fulfill({ status: 200, body: '{}' });
    if (extra) { const x = extra(q, u); if (x) return r.fulfill(x); }
    if (q.method() !== 'GET') { net.aborted.push(q.method() + ' ' + u.host + u.pathname); return r.abort(); }
    return r.continue(); });
  await p.addInitScript(([e, th, an, fr]) => {
    window.addEventListener('click', (x) => { const a = x.target && x.target.closest && x.target.closest('a[href^="sms:"], a[href^="mailto:"], a[href^="tel:"]'); if (a) x.preventDefault(); }, true);
    navigator.share = async () => {}; try { navigator.clipboard.writeText = async () => {}; } catch {} window.open = () => null;
    if (fr || sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    if (e) { localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id); }
    if (!an) localStorage.setItem('ngw-analytics-notice-seen', '1');
    if (th) localStorage.setItem('ngw-theme', th);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [seed || null, theme || null, !!analytics, !!fresh]);
  return { ctx, p, net, errs };
}
const settle = async (p) => { await p.waitForFunction(() => { const s = document.querySelector('.splash'); if (!s) return true; const c = getComputedStyle(s); return c.display === 'none' || c.visibility === 'hidden' || parseFloat(c.opacity) <= 0.01; }, null, { timeout: 20000 }).catch(() => {}); await p.waitForTimeout(800); };
const openSection = async (p, name) => {
  await p.locator('.srail-row, [data-tt-bar], .ev-eyebrow, [data-shell-row], [data-shell-tabs]').first().waitFor({ state: 'attached', timeout: 20000 });
  if (await p.locator('.sheet').count()) { await p.keyboard.press('Escape'); await p.waitForTimeout(300); }
  const re = new RegExp('^\\s*' + name.replace(/[?]/g, '\\?'), 'i'); const t = 8000;
  for (const sel of ['[data-shell-row]:visible', '.srail-row:visible']) { const l = p.locator(sel).filter({ hasText: re }); if (await l.count()) { await l.first().click({ timeout: t }); await p.waitForTimeout(900); return; } }
  const tab = p.locator('[data-shell-tabs] [role=tab], [data-shell-tabs] button').filter({ hasText: /Your plan/ });
  if (await tab.count()) { await tab.first().click({ timeout: t }); await p.waitForTimeout(500); const x = p.locator('[data-yp-section]:visible, [data-yp-part]:visible').filter({ hasText: re }); if (await x.count()) { await x.first().click({ timeout: t }); await p.waitForTimeout(900); return; } }
  if (await p.locator('[data-tt-bar]').count()) { await p.evaluate(() => { const a = document.querySelector('.app'); if (a) a.scrollTop = Math.max(0, a.scrollTop - 80); }); await p.waitForTimeout(400);
    await p.locator('[data-tt-bar]').getByRole('button', { name: 'All sections' }).click({ timeout: t }); await p.waitForTimeout(400);
    await p.locator('.sheet').last().locator('.sl-row, [data-door]').filter({ hasText: re }).first().click({ timeout: t }); await p.waitForTimeout(900); return; }
  await p.locator('.ev-eyebrow').first().click({ timeout: t }); await p.locator('.sheet').last().getByText('Jump to a section').first().click({ timeout: t }); await p.waitForTimeout(400);
  await p.locator('.sheet').last().locator('.sl-row, [data-door]').filter({ hasText: re }).first().click({ timeout: t }); await p.waitForTimeout(900);
};
const shotTo = (p, f) => p.screenshot({ path: f, type: 'jpeg', quality: 70 });
const sample = async (p, theme, query = '') => { await p.goto(BASE + `?theme=${theme}${query}`, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await p.getByRole('button', { name: /explore a sample/i }).first().click({ timeout: 15000 }); await settle(p); await p.waitForTimeout(800); };
const axe = async (p) => { await p.evaluate(AXE); return p.evaluate(async () => { const r = await window.axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } });
  return r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').flatMap((v) => v.nodes.map((n) => `${v.impact} ${v.id}: ${n.target.join(' ')}`)); }); };
const png = async (p, clip) => PNG.sync.read(await p.screenshot({ clip, animations: 'disabled' }));
const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const paintedRatio = async (p, loc) => { const b = await loc.boundingBox(); const clip = { x: Math.floor(b.x), y: Math.floor(b.y), width: Math.ceil(b.width), height: Math.ceil(b.height) };
  const a = await png(p, clip); await loc.evaluate((e) => { e.style.setProperty('transition', 'none', 'important'); e.style.setProperty('color', 'transparent', 'important'); });
  const n = await png(p, clip); await loc.evaluate((e) => { e.style.removeProperty('color'); e.style.removeProperty('transition'); });
  const rs = []; for (let k = 0; k < a.data.length; k += 4) { const x = [a.data[k], a.data[k + 1], a.data[k + 2]], y = [n.data[k], n.data[k + 1], n.data[k + 2]];
    if (Math.abs(x[0] - y[0]) + Math.abs(x[1] - y[1]) + Math.abs(x[2] - y[2]) < 6) continue; rs.push(ratio(x, y)); }
  rs.sort((m, n2) => m - n2); return { ratio: rs.length ? +rs[Math.floor(rs.length * 0.95)].toFixed(2) : null, glyphs: rs.length }; };

const sent = '2026-11-25T15:00:00.000Z', tue = '2026-12-01T15:00:00.000Z';
const g = (id, name, extra) => ({ id, name, email: id + '.test@example.com', invitedAt: sent, invitedVia: 'email', ...extra });
const WAIT = { id: 'e2e-test-nudge-wait', name: 'E2E_TEST_ Supper', type: 'Dinner Party', date: '2026-12-19', startTime: '19:00', venue: 'The Willow Room',
  guestMode: 'list', guestEstimate: 12, plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', rsvpDeadline: '2026-12-12', invitesSentAt: sent, invitesSentVia: 'email',
  budget: [], vendors: [], timeline: [], guests: [g('g1', 'Ada Test', { rsvp: 'Yes' }), ...['Bo Test', 'Cy Test', 'Di Test', 'Ed Test'].map((n, i) => g('g' + (i + 2), n, { nudgedAt: tue, nudgedVia: 'email' }))] };
const ROW = { ...WAIT, id: 'e2e-test-nudge-row', guests: [g('g1', 'Ada Test', { rsvp: 'Yes' }), { id: 'g2', name: 'Fay Test', phone: '5550100123', invitedAt: sent, invitedVia: 'text', nudgedAt: sent, nudgedVia: 'text' }] };
const LINE = 'Nudged 4 on Tue. You can nudge again Fri.';
const CLOCK = '2026-12-03T17:00:00Z';

(async () => {
  const browser = await chromium.launch();
  const run = async (k, fn) => { if (process.env.ONLY && !new RegExp(process.env.ONLY).test(k)) return; let r; try { r = await fn(); } catch (e) { r = { ok: false, err: String(e.message).split('\n')[0].slice(0, 220) }; } log(k, r); };
  const dir = (s) => { const d = `${OUT}/${s}`; fs.mkdirSync(d, { recursive: true }); return d; };

  // ── 1 ──
  for (const vp of [[390, 844], [1194, 834]]) {
    await run(`1-wait-${vp[0]}`, async () => { const { ctx, p, errs } = await page(browser, vp, { seed: WAIT, clock: CLOCK });
      await p.goto(BASE + '?noanalytics=1&elegant=1&parts=new', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await settle(p); await openSection(p, 'Guests');
      const kit = p.locator('[data-guests-kit]'); await kit.locator('[data-path]').waitFor({ timeout: 10000 });
      const wait = kit.locator('[data-nudge-wait]'); const text = (await wait.first().innerText().catch(() => null));
      const inAction = await kit.locator('.action [data-nudge-wait]').count(); const inButton = await wait.locator('xpath=ancestor-or-self::button').count(); const primary = await kit.locator('.action .primary').count();
      let below = null; if (vp[0] > 500) { const hb = await kit.locator('[data-section-headline]').boundingBox(); const wb = await wait.first().boundingBox(); below = !!(hb && wb) && wb.y >= hb.y + hb.height - 1; }
      if (vp[0] < 500) await wait.first().scrollIntoViewIfNeeded().catch(() => {}); await shotTo(p, `${dir(vp[0])}/1-nudge-wait.jpg`); await ctx.close();
      const ok = text === LINE && !inButton && !primary && (vp[0] < 500 ? inAction === 1 : inAction === 0 && below);
      return { text, inAction, inButton, primary, below, errs, ok: ok && !errs.length }; });
    await run(`1-guest-row-${vp[0]}`, async () => { const { ctx, p, errs } = await page(browser, vp, { seed: ROW, clock: CLOCK });
      await p.goto(BASE + '?noanalytics=1&elegant=1&parts=new', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await settle(p); await openSection(p, 'Guests');
      const kit = p.locator('[data-guests-kit]'); await kit.locator('[data-group="pending"]').click({ timeout: 10000 }); await kit.locator('[data-guest="g2"]').click({ timeout: 8000 });
      const one = p.locator('[data-nudge-one]:visible').first(); const row = (await one.innerText({ timeout: 8000 }).catch(() => '')).replace(/\s+/g, ' ');
      await one.scrollIntoViewIfNeeded().catch(() => {}); await shotTo(p, `${dir(vp[0])}/1-guest-row.jpg`); await ctx.close();
      return { row, errs, ok: /Nudged Nov 25 · text opened on your phone/.test(row) && !/texted by you/.test(row) && !errs.length }; });
  }

  // ── 2 W7 ──
  for (const theme of ['light', 'dark']) for (const vp of [[390, 844], [1440, 900]]) {
    await run(`2a-no-dim-${theme}-${vp[0]}`, async () => { const { ctx, p, errs } = await page(browser, vp, { theme, analytics: true });
      await p.goto(BASE + `?elegant=1&theme=${theme}`, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await settle(p);
      const notice = p.locator('.toast', { hasText: 'We count which parts of the app' }); const up = await notice.isVisible().catch(() => false) || await notice.waitFor({ timeout: 8000 }).then(() => true).catch(() => false);
      await p.waitForTimeout(900); const dims = await p.locator('[data-toast-dim]').count(); const title = await notice.locator('[data-toast-title]').innerText().catch(() => null);
      await shotTo(p, `${dir(vp[0])}/2a-notice-${theme}.jpg`);
      let worst = null; if (up) { const clip = { x: 0, y: 0, width: vp[0], height: vp[1] }; const t = await notice.boundingBox(); const pad = 48;
        const a = await png(p, clip); await notice.evaluate((e) => e.style.setProperty('display', 'none', 'important')); await p.evaluate(() => document.querySelectorAll('[data-toast-dim]').forEach((d) => d.remove())); await p.waitForTimeout(200);
        const b = await png(p, clip); worst = 0; for (let y = 0; y < a.height; y++) for (let x = 0; x < a.width; x++) { if (x >= t.x - pad && x <= t.x + t.width + pad && y >= t.y - pad && y <= t.y + t.height + pad) continue;
          const k = (y * a.width + x) * 4; const d = Math.abs(a.data[k] - b.data[k]) + Math.abs(a.data[k + 1] - b.data[k + 1]) + Math.abs(a.data[k + 2] - b.data[k + 2]); if (d > worst) worst = d; } }
      await ctx.close(); return { up, title, dims, worstPixelDiff: worst, errs, ok: up && dims === 0 && worst !== null && worst < 24 && !errs.length }; });
  }
  for (const [label, vp, q] of [['default', [390, 844], ''], ['default', [1440, 900], ''], ['newshell', [1440, 900], '&parts=new&shell=new']]) for (const how of ['Escape', 'Done']) {
    await run(`2b-search-focus-${label}-${vp[0]}-${how}`, async () => { const { ctx, p, errs } = await page(browser, vp, { theme: 'light', fresh: true }); await sample(p, 'light', '&noanalytics=1' + q);
      const opener = p.getByRole('button', { name: /^(Search|Search your plan|Find anything in your plan)$/ }).filter({ visible: true }).first();
      await opener.focus(); const mark = await opener.evaluate((e) => { e.dataset.w7Opener = '1'; return e.getAttribute('aria-label') || e.textContent.trim(); });
      await p.keyboard.press('Enter'); const dlg = p.getByRole('dialog', { name: 'Search' }); await dlg.waitFor({ timeout: 8000 });
      const inputFocused = await dlg.locator('input').evaluate((i) => i === document.activeElement).catch(() => false);
      if (how === 'Escape') await p.keyboard.press('Escape'); else await dlg.getByRole('button', { name: 'Done' }).click();
      await p.waitForTimeout(500); const closed = (await dlg.count()) === 0;
      const at = await p.evaluate(() => { const a = document.activeElement; return a && a.dataset.w7Opener ? 'opener' : (a ? a.tagName.toLowerCase() : 'none'); });
      await p.keyboard.press('Tab'); const afterTab = await p.evaluate(() => document.activeElement && document.activeElement.tagName.toLowerCase()); await ctx.close();
      return { opener: mark, inputFocused, closed, focus: at, afterTab, errs, ok: inputFocused && closed && at === 'opener' && afterTab !== 'body' && !errs.length }; });
  }
  await run('2c-booking-pills-390', async () => { const { ctx, p, errs } = await page(browser, [390, 844], { theme: 'light', fresh: true }); await sample(p, 'light', '&noanalytics=1');
    await openSection(p, 'People you’re hiring'); const pills = p.locator('button.vc-pill[data-vaction="booking"]'); await pills.first().waitFor({ timeout: 10000 }); const n = await pills.count(); const tall = [];
    for (let i = 0; i < n; i++) { const pill = pills.nth(i); await pill.scrollIntoViewIfNeeded(); tall.push(await pill.evaluate((el) => { const r = el.getBoundingClientRect(); const x = r.left + r.width / 2;
      const hits = (y) => { const t = document.elementFromPoint(x, y); return t === el || el.contains(t); }; let up = 0; while (up < 40 && hits(r.top + r.height / 2 - up - 1)) up++; let dn = 0; while (dn < 40 && hits(r.top + r.height / 2 + dn + 1)) dn++;
      return { tall: up + dn + 1, box: Math.round(r.height) }; })); }
    await pills.first().scrollIntoViewIfNeeded(); await shotTo(p, `${dir(390)}/2c-booking-pills.jpg`); await ctx.close();
    return { n, tall, errs, ok: n > 0 && tall.every((t) => t.tall >= 44) && !errs.length }; });
  for (const vp of [[390, 844], [1440, 900]]) {
    await run(`2d-show-less-dark-${vp[0]}`, async () => { const { ctx, p, errs } = await page(browser, vp, { theme: 'dark', fresh: true }); await sample(p, 'dark', '&noanalytics=1');
      await p.goto(BASE + '?noanalytics=1&theme=dark&open=invite', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await settle(p);
      const btn = p.locator('.ivd-full'); await btn.waitFor({ timeout: 15000 }); await btn.click(); await p.waitForTimeout(300); const label = await btn.innerText();
      const hovered = await paintedRatio(p, btn); await shotTo(p, `${dir(vp[0])}/2d-show-less-hovered.jpg`);
      await p.mouse.move(0, 0); await btn.blur(); await p.waitForTimeout(300); const rest = await paintedRatio(p, btn); await ctx.close();
      return { label, hovered, rest, errs, ok: label === 'Show less' && hovered.ratio >= 4.5 && rest.ratio >= 4.5 && hovered.glyphs > 8 && !errs.length }; });
  }
  for (const theme of ['light', 'dark']) for (const vp of [[390, 844], [1440, 900]]) {
    await run(`2e-axe-calls-newshell-${theme}-${vp[0]}`, async () => { const { ctx, p, errs } = await page(browser, vp, { theme, fresh: true }); await sample(p, theme, '&noanalytics=1&parts=new&shell=new');
      await openSection(p, 'Calls to make'); await p.locator('[data-engine-pick] .row.choice.pick').first().waitFor({ timeout: 15000 }).catch(() => {}); await p.waitForTimeout(800);
      const v = await axe(p); await shotTo(p, `${dir(vp[0])}/2e-calls-${theme}.jpg`); await ctx.close(); return { violations: v, errs, ok: !v.length && !errs.length }; });
    await run(`2e-axe-board-newshell-${theme}-${vp[0]}`, async () => { const { ctx, p, errs } = await page(browser, vp, { theme, fresh: true }); await sample(p, theme, '&noanalytics=1&parts=new&shell=new');
      await p.waitForTimeout(1200); const v = await axe(p); await shotTo(p, `${dir(vp[0])}/2e-board-newshell-${theme}.jpg`); await ctx.close(); return { violations: v, errs, ok: !v.length && !errs.length }; });
  }
  await run('2e-axe-board-default-light-390', async () => { const { ctx, p, errs } = await page(browser, [390, 844], { theme: 'light', fresh: true }); await sample(p, 'light', '&noanalytics=1');
    await p.reload({ waitUntil: 'networkidle' }).catch(() => {}); await settle(p); await p.waitForTimeout(1200); const v = await axe(p); await shotTo(p, `${dir(390)}/2e-board-default-light.jpg`); await ctx.close();
    return { violations: v, errs, ok: !v.length && !errs.length }; });
  for (const vp of [[390, 844], [1440, 900]]) await run(`2e-axe-guests-kit-light-${vp[0]}`, async () => { const { ctx, p, errs } = await page(browser, vp, { theme: 'light', fresh: true }); await sample(p, 'light', '&noanalytics=1');
    await openSection(p, 'Guests & invite'); await p.waitForTimeout(1500); const v = await axe(p); await ctx.close(); return { violations: v, errs, ok: !v.length && !errs.length }; });

  // ── 3 invite preview ──
  const FLOOR = { dark: 1.3, light: 1.18 };
  const cases = [];
  for (const theme of ['dark', 'light']) for (const vp of [[834, 1194], [1194, 834], [1440, 900]]) cases.push([theme, vp]);
  cases.push(['dark', [390, 844]]);
  for (const [theme, vp] of cases) {
    await run(`3-invite-preview-${theme}-${vp[0]}`, async () => { const { ctx, p, errs } = await page(browser, vp, { theme, seed: { ...SEED.plan, name: 'E2E_TEST_ ' + SEED.plan.name } });
      await p.goto(BASE + '?noanalytics=1&elegant=1&parts=new', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await settle(p); await openSection(p, 'Guests');
      await p.locator('[data-guests-kit]').getByText('Your invite', { exact: true }).first().click({ timeout: 10000 });
      await p.locator('[data-guests-kit] [data-message]').waitFor({ timeout: 10000 }); await p.locator('[data-guests-kit] [data-message]').scrollIntoViewIfNeeded(); await p.waitForTimeout(400);
      const r = await p.evaluate(() => { const kit = document.querySelector('[data-guests-kit]'); const msg = kit.querySelector('[data-message]'); const seg = kit.querySelector('.seg.voices'); const cv = document.createElement('canvas').getContext('2d');
        const rgb = (c) => { const m = c.match(/^color\(srgb ([\d.e-]+) ([\d.e-]+) ([\d.e-]+)(?: \/ ([\d.]+))?\)/); if (m) return { r: +m[1] * 255, g: +m[2] * 255, b: +m[3] * 255, a: m[4] === undefined ? 1 : +m[4] };
          cv.fillStyle = '#000'; cv.fillStyle = c; const s = cv.fillStyle; if (s.startsWith('#')) return { r: parseInt(s.slice(1, 3), 16), g: parseInt(s.slice(3, 5), 16), b: parseInt(s.slice(5, 7), 16), a: 1 };
          const x = s.match(/[\d.]+/g).map(Number); return { r: x[0], g: x[1], b: x[2], a: x.length > 3 ? x[3] : 1 }; };
        const shown = (el) => { const chain = []; for (let e = el; e; e = e.parentElement) chain.unshift(e); let c = { r: 255, g: 255, b: 255 };
          for (const e of chain) { const bg = getComputedStyle(e).backgroundColor; if (!bg || bg === 'transparent') continue; const x = rgb(bg); c = { r: x.r * x.a + c.r * (1 - x.a), g: x.g * x.a + c.g * (1 - x.a), b: x.b * x.a + c.b * (1 - x.a) }; } return c; };
        const lum = ({ r, g, b }) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
        const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
        const sr = seg.getBoundingClientRect(); const mr = msg.getBoundingClientRect(); const btns = [...seg.querySelectorAll('button')];
        const save = [...kit.querySelectorAll('button')].find((b) => /^Save this version$/.test(b.textContent.trim())); const line = save && save.closest('p');
        let sentence = null; if (line && line.firstChild && line.firstChild.nodeType === 3) { const rg = document.createRange(); rg.selectNodeContents(line.firstChild); sentence = rg.getBoundingClientRect(); }
        const br = save && save.getBoundingClientRect(); const bs = save && getComputedStyle(save);
        return { messageVsPicker: +ratio(shown(msg), shown(seg)).toFixed(3), edge: parseFloat(getComputedStyle(msg).borderTopWidth), gap: Math.round(mr.top - sr.bottom), labels: btns.map((b) => b.textContent.trim()),
          rows: new Set(btns.map((b) => Math.round(b.getBoundingClientRect().top))).size,
          clipped: btns.filter((b) => b.scrollWidth > b.clientWidth + 1 || b.getBoundingClientRect().right > sr.right + 1 || b.getBoundingClientRect().left < sr.left - 1).map((b) => b.textContent.trim()),
          save: save ? { h: Math.round(br.height), edge: parseFloat(bs.borderTopWidth), sameLine: !!sentence && Math.abs((sentence.top + sentence.height / 2) - (br.top + br.height / 2)) < 8, gapX: sentence ? Math.round(br.left - sentence.right) : null } : null }; });
      await shotTo(p, `${dir(vp[0])}/3-invite-preview-${theme}.jpg`); await ctx.close();
      const ok = r.messageVsPicker >= FLOOR[theme] && r.edge >= 1 && r.gap >= 16 && r.rows === 1 && !r.clipped.length && r.save && r.save.h >= 44 && r.save.edge >= 1 && (!r.save.sameLine || r.save.gapX >= 16);
      return { ...r, errs, ok: ok && !errs.length }; });
  }

  // ── 4 Add the address ──
  const HIT = { lat: '38.9700', lon: '-76.4900', name: '', category: 'place', type: 'house', display_name: '100, Example Lane, Annapolis, Anne Arundel County, Maryland, 21401, United States',
    address: { house_number: '100', road: 'Example Lane', town: 'Annapolis', county: 'Anne Arundel County', state: 'Maryland', 'ISO3166-2-lvl4': 'US-MD', postcode: '21401', country: 'United States', country_code: 'us' } };
  for (const vp of [[390, 844], [1194, 834]]) {
    await run(`4-add-address-${vp[0]}`, async () => { const geo = [];
      const { ctx, p, errs, net } = await page(browser, vp, { seed: { name: 'E2E_TEST_ Game night', type: 'Game Night', date: dateIn(12), time: '19:00', recordKind: 'host_event', guestMode: 'count', guestEstimate: 8, guestCountSource: 'host',
        budget: [], vendors: [], guests: [], id: 'e2e-test-zip-add-address', venue: 'Lake House', venueKind: 'venue', venueCity: 'Annapolis', venueState: 'MD' },
        extra: (q, u) => /nominatim\.openstreetmap\.org/.test(u.host) ? (geo.push(u.pathname + u.search.slice(0, 60)), { status: 200, contentType: 'application/json', body: JSON.stringify([HIT]) }) : null });
      await p.goto(BASE + '?noanalytics=1&elegant=1', { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {}); await settle(p);
      const ask = p.getByText(/add the address for lake house/i).first(); await ask.waitFor({ timeout: 15000 }); await ask.scrollIntoViewIfNeeded();
      await ask.locator('xpath=..').getByRole('button', { name: 'Add it' }).click(); const box = p.getByRole('textbox', { name: 'Venue address' }); await box.click();
      await p.keyboard.type('100 Example Ln', { delay: 5 }); const sug = p.getByRole('button', { name: '100, Example Lane, Annapolis' }).first(); await sug.waitFor({ timeout: 10000 });
      await shotTo(p, `${dir(vp[0])}/4-address-suggestion.jpg`); await sug.click(); const val = await box.inputValue();
      await box.locator('xpath=../..').getByRole('button', { name: 'Save' }).click(); await p.waitForTimeout(800);
      const e = await p.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]')[0] || {}); await shotTo(p, `${dir(vp[0])}/4-address-saved.jpg`); await ctx.close();
      const got = { venue: e.venue, venueKind: e.venueKind, venueStreet: e.venueStreet, venueCity: e.venueCity, venueState: e.venueState, venueZip: e.venueZip, venueAddress: e.venueAddress };
      const ok = val === '100, Example Lane, Annapolis' && got.venueStreet === '100 Example Lane' && got.venueCity === 'Annapolis' && got.venueState === 'MD' && got.venueZip === '21401' && got.venueAddress === '100 Example Lane, Annapolis, MD 21401' && got.venue === 'Lake House';
      return { value: val, got, geocoderCalls: geo.length, aborted: net.aborted.filter((x) => !/sentry/i.test(x)), errs, ok: ok && geo.length > 0 && !errs.length }; });
  }
  await browser.close(); fs.writeFileSync(`${OUT}/results.json`, JSON.stringify(rows, null, 1));
  console.log(bad ? `BAD ${bad}/${rows.length}` : `PASS ${rows.length}/${rows.length}`);
})();
