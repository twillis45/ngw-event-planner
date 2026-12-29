// ─── TURNING THE IPAD KEEPS HER PLACE (iPad walk, 12/28/2026) ───
// Upright, the main key lives in the pane's top bar; sideways it sits under its question. A turn therefore removes the focused
// button and builds a new one, and focus fell to the page body. The scroll place was saved only on a turn from tall to wide, so a
// host who started sideways lost it. Made-up plans.
import fs from 'node:fs';
import { test, expect, settled } from './fixtures.mjs';

const PLANS = JSON.parse(fs.readFileSync(new URL('./heroTruthPlans.json', import.meta.url), 'utf8'));
const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return d.toISOString().slice(0, 10); };
const todayFor = (ev) => addDays(ev.date || PLANS.wedding.date, -4);   // each plan is looked at before its day
const EVENTS = {
  wedding: PLANS.wedding,                                     // "Plan with $…", the budget answer's key
  lateStep: { id: 'e2e-turn-late', name: 'Sunday Brunch',                  // a different question's key ("Not sure yet")
    venue: '42 Elm Ct, Springfield, VA 22150', venueAddress: '42 Elm Ct, Springfield, VA 22150', venueKind: 'home', venueConfirmed: true, type: 'Brunch', date: '2027-09-18', startTime: '11:00 AM', startTimeSource: 'host', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', totalBudget: 900, budget: [{ id: 'b1', category: 'Food', budgeted: 900, actual: 0 }], vendors: [], guests: [], createdAt: '2026-11-20', timeline: [{ id: 't1', task: 'Order the cake', leadDays: -30, done: false }] },
  noDay: { id: 'e2e-turn-noday', name: 'Saturday Brunch', type: 'Brunch', date: '', guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', budget: [], vendors: [], guests: [], timeline: [], createdAt: '2026-11-20' }, // "Pick the day"
};
const UP = { width: 820, height: 1180 }; const SIDE = { width: 1180, height: 820 };
const KEY = '[data-shell-cta] button, .board[data-shell-view="next"] .escreen.on button.cta';

test.use({ hasTouch: true });

const boot = async (page, ev, vp, look) => {
  await page.setViewportSize(vp);
  await page.clock.setFixedTime(new Date(todayFor(ev) + 'T10:00:00'));
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1'); localStorage.setItem('ngw-theme', 'dark');
  }, ev);
  await page.goto('?elegant=1' + look + '&theme=dark&noanalytics=1');
  await settled(page);
  await page.waitForTimeout(500);
};
// The app keeps her place two frames after a turn; on a busy machine two frames can outlast any fixed wait, so wait for frames too.
const frames = (page) => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
const turn = async (page, vp) => { await page.setViewportSize(vp); await frames(page); await page.waitForTimeout(900); };
const focused = (page) => page.evaluate(() => { const a = document.activeElement; return !a || a === document.body ? 'the page body' : a.textContent.trim(); });
const place = (page) => page.evaluate(() => Math.round(document.querySelector('.app').scrollTop));
const scrollTo = async (page, y) => { await page.evaluate((v) => { document.querySelector('.app').scrollTop = v; }, y); await page.waitForTimeout(300); return place(page); };

// The review's walk plan (12/28/2026): Brunch at home, 8 guests, $900. Its third step's key is "Go with baked egg dish".
const BRUNCH = { ...EVENTS.lateStep, id: 'e2e-turn-eggs', guestEstimate: 8, timeline: [] };
const mainKey = (page) => page.locator(KEY).filter({ visible: true }).first();
const walkTo = async (page, words) => {
  for (let n = 0; n < 6 && (await mainKey(page).textContent()).trim() !== words; n++) {
    const was = await question(page);
    await mainKey(page).click();
    await expect.poll(() => question(page)).not.toBe(was);
  }
  await expect(mainKey(page)).toHaveText(words);
};
const question = (page) => page.locator('.board[data-shell-view="next"] .escreen.on h2.ask').textContent();

for (const [look, q] of [['depth', '&neu=1'], ['flat', '']]) {
  for (const [from, a, b] of [['upright', UP, SIDE], ['sideways', SIDE, UP]]) {
    test(`${look}, starting ${from}: "Go with baked egg dish" keeps focus through a turn and back`, async ({ page }) => {
      await boot(page, BRUNCH, a, q);
      await walkTo(page, 'Go with baked egg dish');
      await mainKey(page).focus();
      await turn(page, b);
      expect(await focused(page), 'after the turn').toBe('Go with baked egg dish');
      await turn(page, a);
      expect(await focused(page), 'after turning back').toBe('Go with baked egg dish');
    });

    // Both questions' keys read "Not sure yet": the answered one is gone, and the next one's is not hers.
    test(`${look}, starting ${from}: a turn after answering does not focus the next question's key`, async ({ page }) => {
      await boot(page, BRUNCH, a, q);
      await expect(mainKey(page)).toHaveText('Not sure yet');
      const was = await question(page);
      await mainKey(page).focus();
      await page.keyboard.press('Enter');
      await expect.poll(() => question(page)).not.toBe(was);
      await expect(mainKey(page)).toHaveText('Not sure yet');
      await expect.poll(() => focused(page)).toBe('the page body');
      await turn(page, b);
      expect(await focused(page), 'after the turn').toBe('the page body');
      await turn(page, a);
      expect(await focused(page), 'after turning back').toBe('the page body');
    });
  }

  for (const [from, a, b] of [['upright', UP, SIDE], ['sideways', SIDE, UP]]) {
    // The flat look's date step is a field in the page, not a key, so "Pick the day" is a depth-look key only.
    for (const k of Object.keys(EVENTS).filter((n) => look === 'depth' || n !== 'noDay')) {
      test(`${look}, starting ${from}, ${k}: the main key keeps focus through a turn and back`, async ({ page }) => {
        await boot(page, EVENTS[k], a, q);
        const key = page.locator(KEY).filter({ visible: true }).first();
        await key.focus();
        const words = await focused(page);
        expect(words, 'the key holds focus before the turn').not.toBe('the page body');
        await turn(page, b);
        expect(await focused(page), 'after the turn').toBe(words);
        await turn(page, a);
        expect(await focused(page), 'after turning back').toBe(words);
      });
    }
  }

  test(`${look}: focus she moved off the key is not taken back by a turn`, async ({ page }) => {
    await boot(page, EVENTS.wedding, UP, q);
    await page.locator(KEY).filter({ visible: true }).first().focus();
    await page.evaluate(() => document.activeElement.blur());
    await turn(page, SIDE);
    expect(await focused(page)).toBe('the page body');
  });

  // The flat look upright does not scroll at 820x1180 (the page ends where the screen does): there is no place to lose there.
  for (const [from, a, b] of [['upright', UP, SIDE], ['sideways', SIDE, UP]].filter(([f]) => look === 'depth' || f === 'sideways')) {
    test(`${look}, starting ${from}: the scroll place comes back`, async ({ page }) => {
      await boot(page, EVENTS.wedding, a, q);
      const start = await scrollTo(page, 60);
      expect(start, 'the screen scrolls').toBeGreaterThan(20);
      await turn(page, b);
      await turn(page, a);
      expect(Math.abs(await place(page) - start), 'back where she was: start ' + start + ' end ' + await place(page)).toBeLessThanOrEqual(16);
    });

    // A scroll in between needs a page that scrolls after the turn; the flat look upright does not.
    if (look === 'depth') test(`${look}, starting ${from}: a scroll in between wins`, async ({ page }) => {
      await boot(page, EVENTS.wedding, a, q);
      const start = await scrollTo(page, 60);
      await turn(page, b);
      const moved = await scrollTo(page, (await place(page)) > 0 ? 0 : 10);
      await turn(page, a);
      expect(Math.abs(await place(page) - start), 'the old place is not forced on her').toBeGreaterThan(16);
      expect(await place(page)).toBeLessThanOrEqual(Math.max(moved, start - 17));
    });
  }

  // Turned and turned back before the app had a frame to settle: the place is still hers.
  test(`${look}, starting sideways: a turn and back inside two frames keeps the place`, async ({ page }) => {
    await boot(page, EVENTS.wedding, SIDE, q);
    const start = await scrollTo(page, 60);
    expect(start, 'the screen scrolls').toBeGreaterThan(20);
    await page.evaluate(() => { window.__held = []; window.__raf = window.requestAnimationFrame; window.requestAnimationFrame = (f) => window.__held.push(f); window.cancelAnimationFrame = (i) => { window.__held[i - 1] = null; }; });
    await page.setViewportSize(UP); await page.waitForTimeout(600);
    await page.setViewportSize(SIDE); await page.waitForTimeout(600);
    await page.evaluate(async () => { for (let n = 0; n < 4; n++) { const run = window.__held.splice(0, window.__held.length, ...window.__held.map(() => null)); run.forEach((f) => f && f(performance.now())); await new Promise((r) => window.__raf(r)); } });
    expect(Math.abs(await place(page) - start), 'back where she was').toBeLessThanOrEqual(16);
  });

}
