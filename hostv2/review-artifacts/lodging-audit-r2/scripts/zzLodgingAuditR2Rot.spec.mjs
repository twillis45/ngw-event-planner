// ROUND 2: rotation (iPad 1180x820 <-> 820x1180, touch) measured on EVERY lodging stage, for a rented house (group) and hotels (couple).
import { test, expect, settled } from './fixtures.mjs';
import fs from 'node:fs';
const ROOT = process.env.LA2_ROOT || '/private/tmp/claude-501/s/510490168880/scratchpad/r2/out';
fs.mkdirSync(`${ROOT}/data`, { recursive: true });
const SCEN = { group: { text: 'Girls trip to Nashville March 6-9 for 8', guests: ['Alex', 'Ben', 'Cal', 'Dan', 'Eli', 'Finn', 'Gus', 'Hal'], paste: 'https://www.airbnb.com/rooms/20421338' },
  couple: { text: 'Anniversary trip to Charleston June 10-14 for 2', guests: ['Sam', 'Jordan'], paste: null } };
const UNFURL = { ok: true, title: 'House in Nashville · ★4.86 · 4 bedrooms · 6 beds · 3 baths', price: 2180, image: 'https://a0.muscache.com/im/pictures/mock-e2e-fixture.jpg', facts: { beds: 6, bedrooms: 4 }, sleeps: 10, rating: 4.86, ratingCount: 214 };
const HOTELS = ['<div>https://www.google.com/travel/search?q=hotels</div>',
  '<a href="/aclk?adurl=x"><img src="https://lh3.googleusercontent.com/a"/><span>Inn of the Turquoise Bear</span><span>$212</span><span>4.9/5</span><span>(242)</span><span>4-star hotel</span></a>',
  '<a href="/aclk?adurl=y"><img src="https://lh3.googleusercontent.com/b"/><span>La Fonda on the Plaza</span><span>$257</span><span>4.5/5</span><span>(1,310)</span><span>4-star hotel</span></a>'].join('\n');
const measure = (page, label) => page.evaluate((label) => {
  const ae = document.activeElement; const sc = document.scrollingElement; const ih = innerHeight, iw = innerWidth;
  const vis = [...document.querySelectorAll('button,a[href],input,select,textarea')].filter((e) => e.getClientRects().length);
  const offRight = vis.filter((e) => e.getBoundingClientRect().right > iw + 1).map((e) => (e.getAttribute('aria-label') || e.innerText || e.placeholder || '').slice(0, 30));
  const last = vis.length ? Math.max(...vis.map((e) => e.getBoundingClientRect().bottom + scrollY)) : 0;
  // containers about as tall as the viewport that clip their content (the 100vh trap)
  const clipped = [...document.querySelectorAll('body *')].filter((e) => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect();
    return r.width > iw * 0.5 && Math.abs(r.height - ih) < 3 && /hidden|clip/.test(cs.overflowY) && e.scrollHeight > e.clientHeight + 2; }).map((e) => e.tagName + '.' + String(e.className).slice(0, 40) + ' sh=' + e.scrollHeight + ' ch=' + e.clientHeight);
  const fixed = [...document.querySelectorAll('body *')].filter((e) => getComputedStyle(e).position === 'fixed' && e.getClientRects().length).map((e) => { const r = e.getBoundingClientRect(); return { c: String(e.className).slice(0, 30), top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height) }; }).filter((f) => f.h > 20 && f.h < ih * 0.6);
  // the last control is covered by a fixed bar when scrolled to the end
  // TRUE reachability: scroll the last control (document order) into view; is it then fully inside the viewport and not under a fixed bar?
  let reachTest = null;
  if (vis.length) { const el = vis[vis.length - 1]; el.scrollIntoView({ block: 'end' }); const r = el.getBoundingClientRect();
    const mid = document.elementFromPoint(Math.min(Math.max(r.left + r.width / 2, 1), iw - 1), Math.min(Math.max(r.top + r.height / 2, 1), ih - 1));
    reachTest = { inView: r.top >= 0 && r.bottom <= ih + 1, covered: !!mid && !(el === mid || el.contains(mid) || mid.contains(el)), bottom: Math.round(r.bottom), by: mid ? mid.tagName + '.' + String(mid.className).slice(0, 30) : null }; }
  const inputs = [...document.querySelectorAll('input,textarea,select')].filter((e) => e.getClientRects().length).map((e) => (e.getAttribute('aria-label') || e.placeholder || e.name || e.tagName) + '=' + String(e.value).slice(0, 24));
  return { label, iw, ih, scrollW: sc.scrollWidth, scrollH: sc.scrollHeight, hOverflow: sc.scrollWidth > iw + 1, scrollY: Math.round(scrollY),
    focus: ae && ae !== document.body ? (ae.getAttribute('aria-label') || ae.placeholder || ae.innerText || ae.tagName).slice(0, 40) : null,
    focusInView: ae && ae !== document.body ? (ae.getBoundingClientRect().top >= 0 && ae.getBoundingClientRect().bottom <= ih) : null,
    offRight, lastControlBottom: Math.round(last), reachable: !!(reachTest && reachTest.inView && !reachTest.covered), reachTest, clipped, fixed: fixed.slice(0, 4), inputs: inputs.slice(0, 8), n: vis.length };
}, label);

for (const kind of ['group', 'couple']) test.describe(`rotation ${kind}`, () => {
  test.use({ viewport: { width: 1180, height: 820 }, hasTouch: true });
  test(`every stage ${kind}`, async ({ page }) => {
    test.setTimeout(420000);
    const S = SCEN[kind]; const rec = { kind, stages: [], fails: [] };
    await page.route('**/api/lodging/unfurl**', (r) => r.fulfill({ json: UNFURL }));
    await page.route('**/api/lodging/results**', (r) => r.fulfill({ json: { ok: true, links: [] } }));
    await page.clock.setFixedTime(new Date('2026-12-14T12:00:00'));
    const stage = async (name, focusSel) => {
      try {
        await page.waitForTimeout(500);
        if (focusSel) { const f = page.locator(focusSel).first(); if (await f.count()) { await f.scrollIntoViewIfNeeded().catch(() => {}); await f.focus().catch(() => {}); } }
        const a = await measure(page, name + ' land'); await page.screenshot({ path: `${ROOT}/rot-${kind}-${name}-1-land.png` });
        await page.setViewportSize({ width: 820, height: 1180 }); await page.waitForTimeout(700);
        const b = await measure(page, name + ' port'); await page.screenshot({ path: `${ROOT}/rot-${kind}-${name}-2-port.png` });
        await page.setViewportSize({ width: 1180, height: 820 }); await page.waitForTimeout(700);
        const c = await measure(page, name + ' back');
        rec.stages.push({ name, a, b, c, textKept: JSON.stringify(a.inputs) === JSON.stringify(b.inputs) && JSON.stringify(a.inputs) === JSON.stringify(c.inputs), focusKept: a.focus === b.focus && a.focus === c.focus });
      } catch (e) { rec.fails.push(name + ': ' + String(e.message).split('\n')[0].slice(0, 120)); }
      fs.writeFileSync(`${ROOT}/data/rot-${kind}.json`, JSON.stringify(rec, null, 1));
    };
    const run = async (name, fn) => { try { await fn(); } catch (e) { rec.fails.push('step ' + name + ': ' + String(e.message).split('\n')[0].slice(0, 140)); } };
    await run('create', async () => {
      await page.goto('./?elegant=1&neu=1'); await page.getByRole('button', { name: 'Start my event' }).first().click();
      await page.getByPlaceholder(/crab feast/i).first().fill(S.text); await page.getByRole('button', { name: /^Put my plan together$/ }).click();
      await expect(page.getByRole('button', { name: /^Open your plan$/ })).toBeVisible({ timeout: 25000 });
      await page.goto('./?demo=lodging&neu=1'); await page.waitForTimeout(1800);
    });
    await stage('1-town');
    await run('town', async () => { await page.getByRole('button', { name: /Use this town/i }).first().click(); await page.waitForTimeout(1500); });
    await stage('2-looking-empty', 'textarea');
    await run('paste', async () => { const ta = page.locator('textarea').first(); await ta.fill((S.paste || HOTELS) + '\n(typed, not read yet)'); await ta.focus(); });
    await stage('3-looking-typed', 'textarea');
    await run('read', async () => { await page.locator('textarea').first().fill(S.paste || HOTELS); await page.getByRole('button', { name: /Read what I pasted/i }).click(); await page.waitForTimeout(1800); });
    await stage('4-after-read');
    await run('add', async () => { const add = page.getByRole('button', { name: /Add .*shortlist/i }).first(); if (await add.count()) { await add.click(); await page.waitForTimeout(1200); } });
    await stage('5-shortlist');
    await run('pick', async () => { await page.getByRole('button', { name: /^Pick /i }).first().click(); await page.waitForTimeout(1200); });
    await stage('6-picked', 'input');
    await run('code', async () => { await page.getByLabel('Booking code').fill('CONF-12345'); await page.getByRole('button', { name: /Save the stay details/i }).first().click(); await page.waitForTimeout(1500); });
    await stage('7-booked');
    await run('total', async () => { const f = page.getByLabel('Total cost of the stay'); await f.scrollIntoViewIfNeeded(); await f.fill('3200'); await f.focus(); });
    await stage('8-booked-typing-total', 'input[aria-label="Total cost of the stay"], input[name*="total" i]');
    await run('names', async () => { await page.evaluate((names) => { const k = 'ngw-hostv2-custom-events'; const a = JSON.parse(localStorage.getItem(k)); const e = a[a.length - 1]; e.guestMode = 'list'; e.guests = names.map((n, i) => ({ id: 'g' + (i + 1), name: n, rsvp: 'yes' })); localStorage.setItem(k, JSON.stringify(a)); }, S.guests); await page.reload(); await page.waitForTimeout(1800);
      const rp = page.locator('[data-room-plan]'); if (await rp.count()) await rp.first().scrollIntoViewIfNeeded(); });
    await stage('9-room-plan');
    await run('draw', async () => { const dl = page.getByRole('button', { name: 'Draw lots' }); if (await dl.count()) { await dl.click(); await page.waitForTimeout(600); } });
    await stage('10-room-plan-drawn');
    fs.writeFileSync(`${ROOT}/data/rot-${kind}.json`, JSON.stringify(rec, null, 1));
  });
});
