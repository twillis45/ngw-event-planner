// INDEPENDENT LODGING AUDIT DRIVER (2026-12-14). Read-only against product code.
// Drives a couples trip and a group trip through the BUILT app (?neu=1), recording every screen (png),
// its visible text and controls. A step that cannot be driven is RECORDED as a failure of the walk.
// Nothing here clicks a purchase, send or delete control. Seeds only: the typed budget and the guest names.
import { test, expect, settled, openSectionByName } from './fixtures.mjs';
import fs from 'node:fs';

const ROOT = process.env.LA_ROOT || '/private/tmp/claude-501/s/510490168880/scratchpad/lodging-audit/hostv2/review-artifacts/lodging-audit';
const SIZES = (process.env.LA_SIZES || '1440x900,1180x820,820x1180,390x844').split(',');
const ONLY = (process.env.LA_ONLY || 'couple,group,types,rotation').split(',');
const TOUCH = new Set(['1180x820', '820x1180', '390x844']);
const SCEN = {
  couple: { text: 'Anniversary trip to Charleston June 10-14 for 2', budget: 3000, door: 'Travel & where you are staying', hero: /where you are staying/i,
    guests: ['Sam', 'Jordan'], total: '1480' },
  group: { text: 'Girls trip to Nashville March 6-9 for 8', budget: 4800, door: 'Travel & where everyone stays', hero: /where everyone stays/i,
    guests: ['Alex', 'Ben', 'Cal', 'Dan', 'Eli', 'Finn', 'Gus', 'Hal'], total: '3200' },
};
const TYPES = {
  anniv: 'Anniversary trip to Charleston June 10-14 for 2', honey: 'Honeymoon in Maui June 10-17 for 2',
  bach: 'Bachelor weekend in Nashville March 6-9 for 8', bachelorette: 'Bachelorette weekend in Austin April 2-4 for 9',
  girls: 'Girls trip to Nashville March 6-9 for 8', reunion: 'Family reunion in Asheville Aug 3 to Aug 7 for 12',
  retreat: 'Team retreat in Austin May 4-6 for 10',
};
const UNFURL = { ok: true, title: 'House in Nashville · ★4.86 · 4 bedrooms · 6 beds · 3 baths', price: 2180, image: 'https://a0.muscache.com/im/pictures/mock-e2e-fixture.jpg', facts: { beds: 6, bedrooms: 4 }, sleeps: 10, rating: 4.86, ratingCount: 214 };
const HOTELS = ['<div>https://www.google.com/travel/search?q=hotels</div>',
  '<a href="/aclk?adurl=x"><img src="https://lh3.googleusercontent.com/a"/><span>Inn of the Turquoise Bear</span><span>$212</span><span>4.9/5</span><span>(242)</span><span>4-star hotel</span></a>',
  '<a href="/aclk?adurl=y"><img src="https://lh3.googleusercontent.com/b"/><span>La Fonda on the Plaza</span><span>$257</span><span>4.5/5</span><span>(1,310)</span><span>4-star hotel</span></a>'].join('\n');

const grab = (page) => page.evaluate(() => {
  const vis = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none'; };
  const controls = [...document.querySelectorAll('input,textarea,select,button,a[href]')].filter(vis).slice(0, 140).map((e) => ({
    t: e.tagName.toLowerCase() + (e.type && e.tagName === 'INPUT' ? ':' + e.type : ''),
    l: (e.getAttribute('aria-label') || e.placeholder || e.innerText || e.value || '').replace(/\s+/g, ' ').trim().slice(0, 70),
    dis: !!e.disabled || undefined }));
  const main = document.querySelector('.lc-main, [data-vp], main, .view, .sheet') || document.body;
  return { url: location.search, h: document.documentElement.scrollHeight, w: document.documentElement.scrollWidth, iw: innerWidth, ih: innerHeight,
    text: main.innerText.replace(/\n{2,}/g, '\n').slice(0, 3500), controls };
});

const mk = (page, rec, pre) => {
  let n = 0;
  const snap = async (name, extra) => {
    n += 1; const id = `${pre}-${String(n).padStart(2, '0')}-${name}`;
    try { await page.screenshot({ path: `${ROOT}/${id}.png` }); } catch (e) { rec.fails.push(`shot ${id}: ${e.message.slice(0, 80)}`); }
    try { rec.steps.push({ id, ...(await grab(page)), ...(extra || {}) }); } catch (e) { rec.fails.push(`grab ${id}: ${e.message.slice(0, 80)}`); }
  };
  const step = async (name, fn, ms = 30000) => {
    try { await Promise.race([fn(), new Promise((_, rj) => setTimeout(() => rj(new Error('step timeout ' + ms)), ms))]); }
    catch (e) { rec.fails.push(`${name}: ${String(e.message).split('\n')[0].slice(0, 160)}`); try { await snap('FAIL-' + name.replace(/\W+/g, '_').slice(0, 30)); } catch {} }
  };
  return { snap, step };
};
const create = async (page, text) => {
  await page.goto('./?elegant=1&neu=1');
  await page.getByRole('button', { name: 'Start my event' }).first().click();
  await expect(page.getByText(/what are we planning/i)).toBeVisible({ timeout: 20000 });
  await page.getByPlaceholder(/crab feast/i).first().fill(text);
  await page.getByRole('button', { name: /^Put my plan together$/ }).click();
  await expect(page.getByRole('button', { name: /^Open your plan$/ })).toBeVisible({ timeout: 25000 });
};
const lastEv = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]').at(-1));
const enter = async (page, snap) => {           // the calm entry (Next step) -> the plan
  await page.goto('./?elegant=1&neu=1'); await settled(page);
  if (snap) await snap('next-step');
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click().catch(() => {});
  await page.waitForTimeout(500);
};
const useTown = async (page) => { const b = page.getByRole('button', { name: /Use this town/i }); if (await b.count()) { await b.first().click(); await page.waitForTimeout(1500); } };
const viaYourPlan = async (page, name) => { await enter(page); const yp = page.getByText('Your plan', { exact: true }).filter({ visible: true }).first(); await yp.click({ timeout: 6000 }); await page.waitForTimeout(700);
  await page.getByText(name).filter({ visible: true }).first().click({ timeout: 6000 }); await page.waitForTimeout(900); };
const openAny = async (page, name) => { await enter(page); try { await openSectionByName(page, name, { timeout: 4000 }); } catch { await viaYourPlan(page, name); } await settled(page); };
const railText = (page) => page.evaluate(() => [...document.querySelectorAll('.srail-row, [data-yp-section]')].map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean));

test.describe.configure({ mode: 'parallel' });

if (ONLY.includes('types')) for (const [k, text] of Object.entries(TYPES)) {
  test(`type ${k}`, async ({ page }) => {
    test.setTimeout(120000);
    await page.setViewportSize({ width: 1440, height: 900 });
    const rec = { kind: 'type-' + k, text, steps: [], fails: [] }; const { snap, step } = mk(page, rec, 'type-' + k);
    await page.clock.setFixedTime(new Date('2026-12-14T12:00:00'));
    await step('create', async () => { await create(page, text); rec.created = await lastEv(page); });
    await step('hero', async () => { await enter(page, snap); });
    await step('rail', async () => { rec.rail = await railText(page); await snap('plan'); });
    await step('lodging-url', async () => {
      await page.goto('./?demo=lodging&neu=1'); await page.waitForTimeout(1500); await snap('lodging-by-url');
    });
    fs.writeFileSync(`${ROOT}/data/walk-type-${k}.json`, JSON.stringify(rec, null, 1));
  });
}

for (const kind of ONLY.filter((k) => SCEN[k])) for (const tag of SIZES) {
  const [w, h] = tag.split('x').map(Number);
  test.describe(`${kind} ${tag}`, () => {
    test.use({ viewport: { width: w, height: h }, hasTouch: TOUCH.has(tag), isMobile: tag === '390x844', deviceScaleFactor: tag === '390x844' ? 2 : 1 });
    test(`walk ${kind} ${tag}`, async ({ page }) => {
      test.setTimeout(420000);
      const S = SCEN[kind]; const rec = { kind, tag, text: S.text, steps: [], fails: [] };
      const pre = `${kind}-${tag}`; const { snap, step } = mk(page, rec, pre);
      await page.route('**/api/lodging/unfurl**', (r) => r.fulfill({ json: UNFURL }));
      await page.route('**/api/lodging/results**', (r) => r.fulfill({ json: { ok: true, links: [] } }));
      await page.clock.setFixedTime(new Date('2026-12-14T12:00:00'));
      const save = () => fs.writeFileSync(`${ROOT}/data/walk-${pre}.json`, JSON.stringify(rec, null, 1));

      await step('create', async () => { await create(page, S.text); await snap('created'); rec.created = await lastEv(page); });
      await step('budget', async () => {   // the host types the plan's budget
        await page.evaluate((b) => { const k = 'ngw-hostv2-custom-events'; const a = JSON.parse(localStorage.getItem(k)); a[a.length - 1].totalBudget = b; localStorage.setItem(k, JSON.stringify(a)); }, S.budget);
      });
      await step('next-step-hero', async () => { await enter(page, snap); rec.rail = await railText(page); await snap('plan-after-calm'); });
      // 1. does the Next step hero send the host to lodging? click its "then, in order" row for the stay.
      await step('hero-to-lodging', async () => {
        await page.goto('./?elegant=1&neu=1'); await settled(page);
        const row = page.getByText(S.hero).filter({ visible: true }).first(); rec.heroRowSeen = await row.count();
        await row.scrollIntoViewIfNeeded().catch(() => {}); await row.click({ timeout: 8000 }); await page.waitForTimeout(2000); await snap('after-hero-stay-click');
        rec.heroLandedUrl = await page.evaluate(() => location.search);
      });
      await step('checklist', async () => { await enter(page); await openSectionByName(page, 'Your checklist'); await settled(page); await snap('checklist'); });
      await step('calls', async () => { await enter(page); await openSectionByName(page, 'Calls to make'); await settled(page); await snap('calls'); });
      await step('whos-going-before', async () => { await enter(page); await openSectionByName(page, 'Who’s going'); await settled(page); await snap('whos-going-before'); });
      await step('money-before', async () => { await enter(page); await openSectionByName(page, 'Your money'); await settled(page); await snap('money-before'); });
      await step('costshare', async () => { await openAny(page, 'Who pays for what'); await snap('who-pays'); });
      await step('your-plan-index', async () => { await enter(page); const yp = page.getByText('Your plan', { exact: true }).filter({ visible: true }).first(); await yp.click({ timeout: 6000 }); await page.waitForTimeout(800); await snap('your-plan-index');
        rec.travelRowOnYourPlan = await page.getByText(/Travel & where/).filter({ visible: true }).count(); });
      await step('door', async () => { await enter(page);
        try { await openSectionByName(page, S.door, { timeout: 6000 }); rec.doorVia = 'section door'; }
        catch (e) { rec.doorVia = 'hero row (the section door was not reachable: ' + String(e.message).split('\n')[0].slice(0, 80) + ')'; await page.goto('./?elegant=1&neu=1'); await settled(page); await page.getByText(S.hero).filter({ visible: true }).first().click({ timeout: 8000 }); }
        await page.waitForTimeout(2000); await snap('lodging-door-landing'); });
      await step('use-town', async () => { await useTown(page); await snap('lodging-looking'); });
      // ── inside the cockpit (a page of its own) ──
      await step('paste-listing', async () => {
        if (!/demo=lodging/.test(page.url())) { await page.goto('./?demo=lodging&neu=1'); await page.waitForTimeout(1200); await useTown(page); }
        await snap('lodging-start');
        const ta = page.locator('textarea').first();
        await ta.fill(kind === 'group' ? 'https://www.airbnb.com/rooms/20421338' : HOTELS);
        await snap('lodging-pasted');
        await page.getByRole('button', { name: /Read what I pasted/i }).click();
        await page.waitForTimeout(1800); await snap('lodging-after-read');
        const add = page.getByRole('button', { name: /Add .*shortlist/i }).first();
        if (await add.count()) { await add.click(); await page.waitForTimeout(1200); }
        await snap('lodging-shortlist');
      });
      await step('pick', async () => {
        await page.getByRole('button', { name: /^Pick /i }).first().click(); await page.waitForTimeout(1200); await snap('lodging-picked');
      });
      await step('book-record', async () => {
        await page.getByLabel('Booking code').fill('CONF-12345');
        const d = page.getByLabel(/Last day to book at the group rate/); if (await d.count()) await d.fill('2027-01-20');
        await snap('lodging-picked-filled');
        await page.getByRole('button', { name: /Save the stay details/i }).first().click(); await page.waitForTimeout(1500);
        await snap('lodging-booked');
      });
      await step('stay-details', async () => {
        await page.getByLabel('Total cost of the stay').fill(S.total);
        await page.getByRole('button', { name: /Save the stay details/i }).first().click(); await page.waitForTimeout(1200);
        const md = page.getByLabel('Refund window closes'); if (await md.count()) await md.fill('2027-02-01');
        const ni = page.getByLabel('Next payment due'); if (await ni.count()) await ni.fill('2027-01-15');
        await snap('lodging-details-money-dates');
      });
      await step('count-mode-room-plan', async () => {
        const rp = page.locator('[data-room-plan]'); rec.roomPlanCountMode = (await rp.count()) ? (await rp.first().innerText()).slice(0, 400) : 'no room-plan block on screen';
        const wb = page.getByText(/still need a room|Everyone says|Add the guest list/i).first();
        rec.whosBookedCountMode = (await wb.count()) ? (await wb.innerText()).slice(0, 200) : 'no who-booked line';
      });
      await step('names-in', async () => {
        await page.evaluate((names) => { const k = 'ngw-hostv2-custom-events'; const a = JSON.parse(localStorage.getItem(k)); const e = a[a.length - 1];
          e.guestMode = 'list'; e.guests = names.map((n, i) => ({ id: 'g' + (i + 1), name: n, rsvp: 'yes' })); localStorage.setItem(k, JSON.stringify(a)); }, S.guests);
        await page.reload(); await page.waitForTimeout(1800); await snap('lodging-with-names');
        const rp = page.locator('[data-room-plan]'); if (await rp.count()) await rp.first().scrollIntoViewIfNeeded();
        await snap('lodging-room-plan');
        const dl = page.getByRole('button', { name: 'Draw lots' }); if (await dl.count()) { await dl.click(); await page.waitForTimeout(500); await snap('lodging-room-plan-drawn'); }
        rec.eventAfterLodging = await lastEv(page);
      });
      await step('back', async () => {
        const b = page.locator('[data-lodging-done]'); if (await b.count()) { await b.first().click(); await settled(page); await page.waitForTimeout(500); }
        await enter(page, snap);
      });
      await step('money-after', async () => { await openSectionByName(page, 'Your money'); await settled(page); await snap('money-after'); });
      await step('whos-going-after', async () => { await enter(page); await openSectionByName(page, 'Who’s going'); await settled(page); await snap('whos-going-after'); });
      await step('calendar', async () => { await enter(page); await openSectionByName(page, 'Calendar'); await settled(page); await snap('calendar-after'); });
      await step('checklist-after', async () => { await enter(page); await openSectionByName(page, 'Your checklist'); await settled(page); await snap('checklist-after'); });
      await step('days', async () => { await enter(page); await openSectionByName(page, 'Your days'); await settled(page); await snap('days-after'); });
      await step('share', async () => { await openAny(page, 'Share with family'); await snap('share-family'); });
      save();
    });
  });
}

// ── THE ROTATION ITSELF on the lodging screen (iPad 1180x820 <-> 820x1180, touch) ──
if (ONLY.includes('rotation')) test.describe('rotation', () => {
  test.use({ viewport: { width: 1180, height: 820 }, hasTouch: true });
  test('lodging keeps its state, focus and reach across a turn', async ({ page }) => {
    test.setTimeout(300000);
    const rec = { kind: 'rotation', steps: [], fails: [], rot: [] }; const { snap, step } = mk(page, rec, 'rotation');
    await page.route('**/api/lodging/unfurl**', (r) => r.fulfill({ json: UNFURL }));
    await page.clock.setFixedTime(new Date('2026-12-14T12:00:00'));
    const measure = (label) => page.evaluate((label) => {
      const ae = document.activeElement; const m = document.querySelector('.lc-main') || document.body;
      const btns = [...document.querySelectorAll('button,a[href],input,select,textarea')].filter((e) => e.getClientRects().length);
      const offRight = btns.filter((e) => e.getBoundingClientRect().right > innerWidth + 1).map((e) => (e.getAttribute('aria-label') || e.innerText || '').slice(0, 30));
      const last = btns.length ? btns[btns.length - 1].getBoundingClientRect().bottom + scrollY : 0;
      const sc = document.scrollingElement; 
      return { label, iw: innerWidth, ih: innerHeight, scrollW: sc.scrollWidth, scrollH: sc.scrollHeight, scrollY: Math.round(scrollY),
        focus: ae && ae !== document.body ? ((ae.getAttribute('aria-label') || ae.placeholder || ae.tagName)) : null,
        focusValue: ae && 'value' in ae ? ae.value : null, focusVisible: ae ? (ae.getBoundingClientRect().top >= 0 && ae.getBoundingClientRect().bottom <= innerHeight) : null,
        offRight, lastControlBottom: Math.round(last), hOverflowHidden: getComputedStyle(document.documentElement).overflowY + '/' + getComputedStyle(document.body).overflowY };
    }, label);
    await step('create', async () => { await create(page, SCEN.group.text); await enter(page); });
    await step('door-by-url', async () => { await page.goto('./?demo=lodging&neu=1'); await page.waitForTimeout(1500); await useTown(page); });
    await step('looking-rotation', async () => {
      const ta = page.locator('textarea').first(); await ta.fill('https://www.airbnb.com/rooms/20421338 typed but not read yet'); await ta.focus();
      rec.rot.push(await measure('looking land 1180x820')); await snap('rot-looking-land');
      await page.setViewportSize({ width: 820, height: 1180 }); await page.waitForTimeout(700);
      rec.rot.push({ ...(await measure('looking port 820x1180')), textareaValue: await ta.inputValue() }); await snap('rot-looking-port');
      await page.setViewportSize({ width: 1180, height: 820 }); await page.waitForTimeout(700);
      rec.rot.push({ ...(await measure('looking back land')), textareaValue: await ta.inputValue() });
    });
    await step('to-booked', async () => {
      await page.locator('textarea').first().fill('https://www.airbnb.com/rooms/20421338');
      await page.getByRole('button', { name: /Read what I pasted/i }).click(); await page.waitForTimeout(1800);
      const add = page.getByRole('button', { name: /Add .*shortlist/i }).first(); if (await add.count()) { await add.click(); await page.waitForTimeout(1000); }
      await page.getByRole('button', { name: /^Pick /i }).first().click(); await page.waitForTimeout(1000);
      await page.getByLabel('Booking code').fill('CONF-12345'); await page.getByRole('button', { name: /Save the stay details/i }).first().click(); await page.waitForTimeout(1500);
    });
    await step('booked-rotation', async () => {
      const f = page.getByLabel('Total cost of the stay'); await f.scrollIntoViewIfNeeded(); await f.fill('3200'); await f.focus();
      rec.rot.push(await measure('booked land (typed 3200, unsaved)')); await snap('rot-booked-land');
      await page.setViewportSize({ width: 820, height: 1180 }); await page.waitForTimeout(700);
      rec.rot.push({ ...(await measure('booked port')), fieldValue: await f.inputValue() }); await snap('rot-booked-port');
      await page.setViewportSize({ width: 1180, height: 820 }); await page.waitForTimeout(700);
      rec.rot.push({ ...(await measure('booked back land')), fieldValue: await f.inputValue() }); await snap('rot-booked-land-again');
    });
    fs.writeFileSync(`${ROOT}/data/walk-rotation.json`, JSON.stringify(rec, null, 1));
  });
});
