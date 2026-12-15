// ROUND 2 WALKS (2026-12-14). Couple and group lodging walk with: the real "Yes, I'll list names" route, the guest
// invite as a guest sees it, diagnosis of the two round-1 timeouts, light theme, the plain look, and a rotation on
// every lodging stage. Read-only against product code. Never clicks a purchase, send, charge or delete control.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import fs from 'node:fs';

const ROOT = process.env.LA2_ROOT || '/private/tmp/claude-501/s/510490168880/scratchpad/r2/out';
const ONLY = (process.env.LA2_ONLY || 'walk').split(',');
const SIZES = (process.env.LA2_SIZES || '1440x900,390x844').split(',');
const LOOKS = (process.env.LA2_LOOKS || 'neu-dark,neu-light,plain-dark').split(',');
const KINDS = (process.env.LA2_KINDS || 'couple,group').split(',');
const TOUCH = new Set(['1180x820', '820x1180', '390x844']);
fs.mkdirSync(`${ROOT}/data`, { recursive: true });
const SCEN = {
  couple: { text: 'Anniversary trip to Charleston June 10-14 for 2', budget: 3000, door: 'Travel & where you are staying', hero: /where you are staying/i, guests: ['Sam', 'Jordan'], total: '1480' },
  group: { text: 'Girls trip to Nashville March 6-9 for 8', budget: 4800, door: 'Travel & where everyone stays', hero: /where everyone stays/i,
    guests: ['Alex', 'Ben', 'Cal', 'Dan', 'Eli', 'Finn', 'Gus', 'Hal'], total: '3200' },
};
const UNFURL = { ok: true, title: 'House in Nashville · ★4.86 · 4 bedrooms · 6 beds · 3 baths', price: 2180, image: 'https://a0.muscache.com/im/pictures/mock-e2e-fixture.jpg', facts: { beds: 6, bedrooms: 4 }, sleeps: 10, rating: 4.86, ratingCount: 214 };
const HOTELS = ['<div>https://www.google.com/travel/search?q=hotels</div>',
  '<a href="/aclk?adurl=x"><img src="https://lh3.googleusercontent.com/a"/><span>Inn of the Turquoise Bear</span><span>$212</span><span>4.9/5</span><span>(242)</span><span>4-star hotel</span></a>',
  '<a href="/aclk?adurl=y"><img src="https://lh3.googleusercontent.com/b"/><span>La Fonda on the Plaza</span><span>$257</span><span>4.5/5</span><span>(1,310)</span><span>4-star hotel</span></a>'].join('\n');
const grab = (page) => page.evaluate(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const controls = [...document.querySelectorAll('input,textarea,select,button,a[href]')].filter(vis).slice(0, 160).map((e) => ({
    t: e.tagName.toLowerCase() + (e.type && e.tagName === 'INPUT' ? ':' + e.type : ''),
    l: (e.getAttribute('aria-label') || e.placeholder || e.innerText || e.value || '').replace(/\s+/g, ' ').trim().slice(0, 80), dis: !!e.disabled || undefined }));
  const main = document.querySelector('.lc-main, [data-vp], main, .view, .sheet') || document.body;
  return { url: location.search, h: document.documentElement.scrollHeight, w: document.documentElement.scrollWidth, iw: innerWidth, ih: innerHeight,
    text: main.innerText.replace(/\n{2,}/g, '\n').slice(0, 4500), controls };
});
const mk = (page, rec, pre) => {
  let n = 0;
  const snap = async (name, extra) => {
    n += 1; const id = `${pre}-${String(n).padStart(2, '0')}-${name}`;
    try { await page.screenshot({ path: `${ROOT}/${id}.png` }); } catch (e) { rec.fails.push(`shot ${id}: ${e.message.slice(0, 80)}`); }
    try { rec.steps.push({ id, ...(await grab(page)), ...(extra || {}) }); } catch (e) { rec.fails.push(`grab ${id}: ${e.message.slice(0, 80)}`); }
  };
  const step = async (name, fn, ms = 30000) => {
    const t0 = Date.now(); let timer;
    try { await Promise.race([fn(), new Promise((_, rj) => { timer = setTimeout(() => rj(new Error('step timeout ' + ms)), ms); })]); }
    catch (e) { rec.fails.push(`${name}: ${String(e.message).split('\n')[0].slice(0, 220)} (after ${Date.now() - t0}ms)`); try { await snap('FAIL-' + name.replace(/\W+/g, '_').slice(0, 30)); } catch {} }
    finally { clearTimeout(timer); }
  };
  return { snap, step };
};
const lastEv = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1));
const patchEv = (page, obj) => page.evaluate((o) => { const k = 'ngw-hostv2-custom-events'; const a = JSON.parse(localStorage.getItem(k)); Object.assign(a[a.length - 1], o); localStorage.setItem(k, JSON.stringify(a)); }, obj);
const railText = (page) => page.evaluate(() => [...document.querySelectorAll('.srail-row, [data-yp-section]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean));
const useTown = async (page) => { const b = page.getByRole('button', { name: /Use this town/i }); if (await b.count()) { await b.first().click(); await page.waitForTimeout(1500); } };
const money = (t) => [...String(t).matchAll(/\$\s?([\d,]+(?:\.\d\d)?)/g)].map((m) => Number(m[1].replace(/,/g, '')));

test.describe.configure({ mode: 'parallel' });

if (ONLY.includes('walk')) for (const kind of KINDS) for (const tag of SIZES) for (const look of LOOKS) {
  const [w, h] = tag.split('x').map(Number);
  const neu = look.startsWith('neu'); const light = look.endsWith('light');
  const Q = (neu ? '?elegant=1&neu=1' : '?elegant=1') + (light ? '&theme=light' : '');
  const D = (neu ? '?demo=lodging&neu=1' : '?demo=lodging') + (light ? '&theme=light' : '');
  test.describe(`${kind} ${tag} ${look}`, () => {
    test.use({ viewport: { width: w, height: h }, hasTouch: TOUCH.has(tag), isMobile: tag === '390x844', deviceScaleFactor: tag === '390x844' ? 2 : 1, colorScheme: light ? 'light' : 'dark' });
    test(`walk ${kind} ${tag} ${look}`, async ({ page, context }) => {
      test.setTimeout(480000);
      const S = SCEN[kind]; const rec = { kind, tag, look, text: S.text, steps: [], fails: [], diag: {} };
      const pre = `${kind}-${tag}-${look}`; const { snap, step } = mk(page, rec, pre);
      const enter = async () => { await page.goto('./' + Q); await settled(page); const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {}); await page.waitForTimeout(500); };
      const create = async () => {
        await page.goto('./' + Q);
        await page.getByRole('button', { name: 'Start my event' }).first().click();
        await expect(page.getByText(/what are we planning/i)).toBeVisible({ timeout: 20000 });
        await page.getByPlaceholder(/crab feast/i).first().fill(S.text);
        await page.getByRole('button', { name: /^Put my plan together$/ }).click();
        await expect(page.getByRole('button', { name: /^Open your plan$/ })).toBeVisible({ timeout: 25000 });
      };
      await page.route('**/api/lodging/unfurl**', (r) => r.fulfill({ json: UNFURL }));
      await page.route('**/api/lodging/results**', (r) => r.fulfill({ json: { ok: true, links: [] } }));
      await page.clock.setFixedTime(new Date('2026-12-14T12:00:00'));
      const save = () => fs.writeFileSync(`${ROOT}/data/walk-${pre}.json`, JSON.stringify(rec, null, 1));

      await step('create', async () => { await create(); await snap('created'); rec.created = await lastEv(page); });
      await step('budget', async () => { await patchEv(page, { totalBudget: S.budget }); });
      await step('next-step', async () => { await enter(); rec.rail = await railText(page); await snap('next-step'); });
      // (5a) the hero row click into lodging, measured: is the row there, where, what covers it, why would a click not land
      await step('hero-diag', async () => {
        await page.goto('./' + Q); await settled(page);
        const row = page.getByText(S.hero).filter({ visible: true }).first();
        rec.diag.heroRowCount = await row.count();
        if (rec.diag.heroRowCount) {
          await row.scrollIntoViewIfNeeded().catch(() => {});
          rec.diag.heroRowBox = await row.boundingBox();
          rec.diag.heroRowCover = await row.evaluate((el) => { const r = el.getBoundingClientRect(); const x = r.left + r.width / 2, y = r.top + r.height / 2; const top = document.elementFromPoint(x, y);
            return { inView: r.top >= 0 && r.bottom <= innerHeight, viewportH: innerHeight, topIsRow: !!top && (el === top || el.contains(top) || top.contains(el)), topEl: top ? top.tagName + '.' + String(top.className).slice(0, 60) : null }; });
          const t0 = Date.now();
          try { await row.click({ timeout: 8000 }); rec.diag.heroClick = 'landed in ' + (Date.now() - t0) + 'ms'; } catch (e) { rec.diag.heroClick = 'FAILED after ' + (Date.now() - t0) + 'ms: ' + String(e.message).split('\n').slice(0, 4).join(' / ').slice(0, 400); }
          await page.waitForTimeout(1500); rec.diag.heroLanded = await page.evaluate(() => location.search + ' | ' + document.body.innerText.slice(0, 160).replace(/\n+/g, ' | ')); await snap('after-hero-click');
        }
      }, 45000);
      await step('door', async () => { await enter();
        try { await openSectionByName(page, S.door, { timeout: 6000 }); rec.doorVia = 'section door'; } catch (e) { rec.doorVia = 'section door FAILED: ' + String(e.message).split('\n')[0].slice(0, 90); await page.goto('./' + D); }
        await page.waitForTimeout(1800); await snap('lodging-door'); }, 40000);
      await step('use-town', async () => { await useTown(page); await snap('lodging-after-town'); });
      await step('paste', async () => {
        if (!/demo=lodging/.test(page.url())) { await page.goto('./' + D); await page.waitForTimeout(1200); await useTown(page); }
        const ta = page.locator('textarea').first(); await ta.fill(kind === 'group' ? 'https://www.airbnb.com/rooms/20421338' : HOTELS);
        await page.getByRole('button', { name: /Read what I pasted/i }).click(); await page.waitForTimeout(1800);
        const add = page.getByRole('button', { name: /Add .*shortlist/i }).first(); if (await add.count()) { await add.click(); await page.waitForTimeout(1200); }
        await snap('lodging-shortlist');
      });
      await step('pick', async () => { await page.getByRole('button', { name: /^Pick /i }).first().click(); await page.waitForTimeout(1200); await snap('lodging-picked'); });
      await step('book', async () => {
        await page.getByLabel('Booking code').fill('CONF-12345');
        const d = page.getByLabel(/Last day to book at the group rate/); if (await d.count()) await d.fill('2027-01-20');
        await page.getByRole('button', { name: /Save the stay details/i }).first().click(); await page.waitForTimeout(1500); await snap('lodging-booked');
      });
      await step('stay-details', async () => {
        await page.getByLabel('Total cost of the stay').fill(S.total);
        await page.getByRole('button', { name: /Save the stay details/i }).first().click(); await page.waitForTimeout(1200);
        const md = page.getByLabel('Refund window closes'); if (await md.count()) await md.fill('2027-02-01');
        const ni = page.getByLabel('Next payment due'); if (await ni.count()) await ni.fill('2027-01-15');
        await snap('lodging-details');
        const all = page.getByRole('button', { name: /Save the stay details/i }); if (await all.count()) { await all.last().click().catch(() => {}); await page.waitForTimeout(800); }
        rec.evLodging = await lastEv(page).then((e) => e && { lodging: e.lodging, moneyDates: e.moneyDates, stay: e.stayTotal, budget: e.budget, totalBudget: e.totalBudget });
      });
      await step('count-mode', async () => {
        const wb = page.getByText(/still need a room|Everyone says|Add the guest list|haven.t booked/i).first();
        rec.whosBookedCountMode = (await wb.count()) ? (await wb.innerText()).slice(0, 200) : 'none';
        rec.groupWords = await page.evaluate(() => (document.body.innerText.match(/group sales desk|group rate|headcount due|who.s booked a room|what the group gets told|block of rooms|room block|haven.t booked a room|The rate is \$\d+ a night|give them the code/gi) || []));
      });
      // (2) THE REAL ROUTE: Who's going -> "Yes, I'll list names" -> type the names in the app -> lodging room plan
      await step('names-real', async () => {
        await enter(); await openSectionByName(page, 'Who’s going'); await settled(page);
        rec.diag.namesBefore = (await grab(page)).controls.map((c) => c.l);
        await page.getByRole('button', { name: /Yes, I.ll list names/i }).first().click({ timeout: 8000 }); await page.waitForTimeout(1200); await snap('names-after-yes');
        rec.diag.namesAfterYes = (await grab(page)).controls.map((c) => c.l);
        const inp = page.locator('input[type=text], input:not([type]), textarea').filter({ visible: true });
        rec.diag.nameInputs = await inp.evaluateAll((els) => els.map((e) => (e.getAttribute('aria-label') || e.placeholder || e.name || e.tagName)));
      }, 45000);
      await step('names-type', async () => {
        const typed = [];
        for (const nm of S.guests) {
          const inp = page.locator('input[placeholder*="name" i], input[aria-label*="name" i], textarea[placeholder*="name" i]').filter({ visible: true }).first();
          if (!(await inp.count())) { rec.diag.nameTypeStop = 'no name input visible before ' + nm; break; }
          await inp.fill(nm); await inp.press('Enter'); await page.waitForTimeout(350); typed.push(nm);
        }
        rec.diag.typedNames = typed; await snap('names-typed');
        const ev = await lastEv(page); rec.diag.savedGuests = (ev.guests || []).map((g) => g.name); rec.diag.guestMode = ev.guestMode;
      }, 60000);
      await step('lodging-after-names', async () => { await page.goto('./' + D); await page.waitForTimeout(1800); const rp = page.locator('[data-room-plan]'); rec.diag.roomPlanOnScreen = await rp.count();
        if (rec.diag.roomPlanOnScreen) { await rp.first().scrollIntoViewIfNeeded(); rec.diag.roomPlanText = (await rp.first().innerText()).slice(0, 600); } await snap('lodging-room-plan');
        const dl = page.getByRole('button', { name: 'Draw lots' }); if (await dl.count()) { await dl.click(); await page.waitForTimeout(500); await snap('room-plan-drawn');
          rec.diag.afterDraw = await page.evaluate(() => (document.body.innerText.match(/[^\n]*(still need a room|haven.t booked)[^\n]*/gi) || []).slice(0, 3)); } }, 40000);
      // (4) what a guest sees: the invite page with this event's code, in a second page of the same context
      await step('guest-invite', async () => {
        const ev = await lastEv(page); const g = await context.newPage(); await g.setViewportSize({ width: 390, height: 844 });
        await g.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
        await g.route('https://e2e-mock.invalid/**', (r) => (r.request().method() === 'GET' ? r.fulfill({ status: 200, json: { ok: true } }) : r.abort()));
        await g.goto('./?rsvp=' + ev.rsvpCode); await g.waitForTimeout(3000);
        rec.diag.guestInvite = (await grab(g)).text; try { await g.screenshot({ path: `${ROOT}/${pre}-guest-invite.png`, fullPage: true }); } catch {}
        await g.close();
      }, 40000);
      await step('back-and-money', async () => { await enter(); await openSectionByName(page, 'Your money'); await settled(page); await snap('money'); rec.diag.moneyText = (await grab(page)).text; });
      await step('whos-going', async () => { await enter(); await openSectionByName(page, 'Who’s going'); await settled(page); await snap('whos-going'); rec.diag.whosGoingText = (await grab(page)).text; });
      await step('bookings', async () => { await enter(); await openSectionByName(page, 'Bookings'); await settled(page); await snap('bookings'); rec.diag.bookingsText = (await grab(page)).text; }, 20000);
      await step('calendar', async () => { await enter(); await openSectionByName(page, 'Calendar'); await settled(page); await snap('calendar'); rec.diag.calendarText = (await grab(page)).text; });
      await step('who-pays', async () => { await enter(); await openSectionByName(page, 'Who pays for what'); await settled(page); await snap('who-pays'); rec.diag.whoPaysText = (await grab(page)).text; }, 20000);
      // (5b) "Share with family": is the row there at all on a trip plan, and where is it
      await step('share-diag', async () => {
        await enter();
        rec.diag.shareRowOnPlanRail = (await railText(page)).filter((r) => /share with family|family/i.test(r));
        const yp = page.getByText('Your plan', { exact: true }).filter({ visible: true }).first(); if (await yp.count()) await yp.click({ timeout: 5000 }).catch(() => {});
        await page.waitForTimeout(700);
        rec.diag.shareRowOnYourPlan = await page.evaluate(() => [...document.querySelectorAll('[data-yp-section],button,a')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter((t) => /share with family|co-host/i.test(t)).slice(0, 6));
        const more = page.getByText(/^More$/).filter({ visible: true }).first(); rec.diag.moreRow = await more.count();
        try { await openSectionByName(page, 'Share with family', { timeout: 6000 }); rec.diag.shareOpened = true; await settled(page); await snap('share-family'); rec.diag.shareText = (await grab(page)).text; }
        catch (e) { rec.diag.shareOpened = 'FAILED: ' + String(e.message).split('\n')[0].slice(0, 120); }
      }, 40000);
      await step('cohosts', async () => {
        await enter(); try { await openSectionByName(page, 'Co-hosts', { timeout: 6000 }); await settled(page); await snap('cohosts'); rec.diag.cohostsText = (await grab(page)).text; } catch (e) { rec.diag.cohostsText = 'FAILED: ' + String(e.message).split('\n')[0].slice(0, 120); }
      }, 30000);
      rec.finalEvent = await lastEv(page).then((e) => e && { guests: (e.guests || []).length, lodging: e.lodging, moneyDates: e.moneyDates, totalBudget: e.totalBudget, budget: e.budget, costSplit: e.costSplit, lodgingOptions: (e.lodgingOptions || []).map((o) => ({ label: o.label || o.name, total: o.total, price: o.price })) });
      save();
    });
  });
}
