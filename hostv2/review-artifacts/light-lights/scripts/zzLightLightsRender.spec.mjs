// ─── LIGHT LIGHTS, RENDERED SIDE BY SIDE (evidence only; asserts nothing) ─────────────────────────────────────────────────────────
// Serves two builds from disk on one local port: LIVE (origin/neu-preview 0f7849681, a copy of its dist) and YOURS (this worktree's dist),
// opens the same seeded trip in each, light and dark, and writes left | right composites to review-artifacts/light-lights/compare/.
// Reference copy: review-artifacts/light-lights/scripts/. Runs from hostv2/e2e/ through pwlock.sh. Never clicks a purchase / send / delete control.
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { test as base } from '@playwright/test';
import { settled, dateIn } from './fixtures.mjs';
import { PNG } from './a11yKit.mjs';

const test = base;
const LIVE = process.env.LL_LIVE_DIST, YOURS = new URL('../dist/', import.meta.url).pathname;
const OUT = new URL('../review-artifacts/light-lights/compare/', import.meta.url).pathname; fs.mkdirSync(OUT, { recursive: true });
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.woff': 'font/woff', '.webmanifest': 'application/manifest+json' };
let server, port;
test.beforeAll(async () => {
  server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x'); const m = /^\/(live|yours)\/(.*)$/.exec(u.pathname);
    if (!m) { res.writeHead(404); return res.end(); }
    const root = m[1] === 'live' ? LIVE : YOURS; let f = path.join(root, m[2] || 'index.html'); if (m[2] === '' || m[2].endsWith('/')) f = path.join(root, m[2], 'index.html');
    if (!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(root, 'index.html');
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r)); port = server.address().port;
});
test.afterAll(() => server && server.close());

const g = (n, rsvp) => ({ id: 'g' + n, name: 'Guest Number' + n, rsvp, email: 'g' + n + '@example.com' });
const TRIP = { id: 'c-ll', name: 'Anniversary in Cancún', type: 'Couples Trip', date: dateIn(40), endDate: dateIn(45),
  createdAt: new Date(Date.now() - 30 * 864e5).toISOString(), venueCity: 'Cancún', venueState: '', venueCountry: 'MX',
  isDestination: true, passRequired: true, passReasons: ['destination'], guestMode: 'list', guestEstimate: 6, guestCountSource: 'host', guests: Array.from({ length: 6 }, (_, i) => g(i, i < 3 ? 'Yes' : 'Pending')), vendors: [],
  budget: [{ id: 'food', category: 'Food', budgeted: 600, actual: 150 }, { id: 'stay', category: 'Lodging', budgeted: 900, actual: 300 }], timeline: [],
  flights: { from: 'BWI', airports: [{ code: 'CUN', name: 'Cancún Intl' }], options: [
    { airline: 'Delta', total: 683, source: 'duffel', searchedAt: '2026-12-13T20:42:00Z', offerId: 'k-de', expiresAt: '2099-01-01T00:00:00Z', departAt: dateIn(40) + 'T07:05:00', arriveAt: dateIn(40) + 'T09:20:00', stops: 0, durationMin: 195 }] } };

const freeze = (page) => page.evaluate(() => { try { const sh = new CSSStyleSheet(); sh.replaceSync('*,*::before,*::after{animation:none !important;transition:none !important;caret-color:transparent !important}'); document.adoptedStyleSheets = [...document.adoptedStyleSheets, sh]; } catch (e) { /* */ } document.getAnimations().forEach((a) => { try { a.cancel(); } catch (e) { /* */ } }); });
const tab = async (page, id, wide) => { await (wide ? page.locator(`[data-shell-place="${id}"]`) : page.locator(`[data-shell-tab="${id}"]`)).first().click(); await page.waitForTimeout(700); };

// side by side: left | 12px gap | right, the shorter one padded with the page color
const side = (a, b) => { const A = PNG.sync.read(a), B = PNG.sync.read(b); const H = Math.max(A.height, B.height), gap = 24; const o = new PNG({ width: A.width + gap + B.width, height: H }); o.data.fill(255);
  PNG.bitblt(A, o, 0, 0, A.width, A.height, 0, 0); PNG.bitblt(B, o, 0, 0, B.width, B.height, A.width + gap, 0); return PNG.sync.write(o); };
const clipOf = (b, vp, pad) => { const x = Math.max(0, Math.floor(b.x) - pad), y = Math.max(0, Math.floor(b.y) - pad); return { x, y, width: Math.min(vp.width - x, Math.ceil(b.width) + 2 * pad), height: Math.min(vp.height - y, Math.ceil(b.height) + 2 * pad) }; };

const VPS = [['1440', { width: 1440, height: 900 }, true, 1], ['390', { width: 390, height: 844 }, false, 1], ['820', { width: 820, height: 1180 }, true, 1], ['1180', { width: 1180, height: 820 }, true, 1]];
for (const [tag, vp, wide] of VPS) for (const theme of ['light', 'dark']) {
  test(`render ${theme} ${tag}`, async ({ browser }, ti) => {
    test.skip(ti.project.name !== (tag === '390' ? 'mobile' : 'desktop'), 'one project per size');
    test.setTimeout(240_000);
    const shots = {};
    for (const build of ['live', 'yours']) {
      const ctx = await browser.newContext({ viewport: vp, deviceScaleFactor: 4, hasTouch: tag === '820' || tag === '1180', isMobile: false });
      const page = await ctx.newPage(); page.setDefaultTimeout(10_000);
      await page.route('https://e2e-mock.invalid/**', (r) => r.fulfill({ status: 200, json: { ok: true } }));
      await page.addInitScript((ev) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
        localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev])); localStorage.setItem('ngw-hostv2-last-event', ev.id);
        localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); }, TRIP);
      await page.goto(`http://127.0.0.1:${port}/${build}/?neu=1&noanalytics=1&theme=${theme}`); await settled(page);
      if (await page.locator('[data-neu-calm]').count()) { await page.keyboard.press('Escape'); await page.waitForTimeout(400); }
      await page.mouse.move(0, 0); await freeze(page); await page.waitForTimeout(300);
      const take = async (name, loc, pad = 8) => { const el = loc.first(); if (!(await el.count())) return; await el.scrollIntoViewIfNeeded().catch(() => {}); const b = await el.boundingBox(); if (!b) return; (shots[name] ||= {})[build] = await page.screenshot({ clip: clipOf(b, vp, pad) }); };
      await take('nextCta', page.locator('.cta.decopt-go, [data-shell-cta] button'), 14);
      await take('decisionCard', page.locator('.decopt.pick'), 14);
      // the amber dot beside the blue key: the card head that carries the dot, and the key
      const dot = page.locator('.card .card-top .of, .pill-note, .ef-row').first(), cta = page.locator('.cta.decopt-go, [data-shell-cta] button').first();
      if ((await dot.count()) && (await cta.count())) { const a = await dot.boundingBox(), c = await cta.boundingBox(); if (a && c) { const u = { x: Math.min(a.x, c.x), y: Math.min(a.y, c.y), width: Math.max(a.x + a.width, c.x + c.width) - Math.min(a.x, c.x), height: Math.max(a.y + a.height, c.y + c.height) - Math.min(a.y, c.y) };
        if (u.height <= 420) (shots.amberBeside ||= {})[build] = await page.screenshot({ clip: clipOf(u, vp, 10) }); else { await take('amberDot', dot, 22); } } }
      if (wide && tag !== '820') await take('rail', page.locator('.srail').first(), 0);
      if (!wide || tag === '820' || tag === '1180') { /* the rail is hidden at some widths; nothing to take */ }
      // Money and Your plan, whole screen at 1x (a clip of the viewport)
      const full = async (name) => { (shots[name] ||= {})[build] = await page.screenshot({ scale: 'css' }); };
      try { await tab(page, 'plan', wide); await freeze(page); await full('plan');
        await page.locator('.yp-row').filter({ hasText: /money|budget/i }).first().evaluate((e) => e.click()); await page.waitForTimeout(800); await freeze(page); await full('money'); } catch (e) { console.log('LR skip', build, theme, tag, String(e.message).split('\n')[0]); }
      await ctx.close();
    }
    for (const [name, pair] of Object.entries(shots)) if (pair.live && pair.yours) { fs.writeFileSync(OUT + `${theme}_${tag}_${name}.png`, side(pair.live, pair.yours)); console.log('LR wrote', theme, tag, name); }
  });
}
